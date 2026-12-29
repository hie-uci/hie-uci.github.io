import type { ChipBlock } from '@/data/chips';
import { NAMES, type FingertipChip } from '@/data/fingertip';
import { flight, zoomPath, type Drift, type View } from '@/lib/zoomPath';
import { FingertipPainter, type Box, type Rgba, type Texture } from './fingertipPaint';

export interface FingertipDie extends FingertipChip {
  src: string;
  ratio: number;
  blocks: ChipBlock[];
}

interface Options {
  dies: FingertipDie[];
  print: string;
  still: boolean;
  /** The visitor chose a die in the picture, or -1 for none. */
  onChoose(index: number): void;
  /** The first picture stands. */
  onReady(): void;
}

interface Trip {
  at(elapsed: number): View;
  elapsed: number;
  ms: number;
}

const HOME: View = { x: 0, y: -0.7, w: 21 };
const START_SLUG = 'negative-inductance';
const WIDE = 900;
const SCALES = [10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01];
const [GOLD, WHITE]: Rgba[] = [[1, 0.824, 0, 1], [1, 1, 1, 1]];
/** A late frame moves a flight on by this much at most: a stall then looks like a pause and not like a jump. */
const LONGEST_STEP = 40;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const faded = ([r, g, b, a]: Rgba, share: number): Rgba => [r, g, b, a * share];
const mixed = (a: Rgba, b: Rgba, t: number): Rgba => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];

const lengthOf = (mm: number) => (mm >= 1 ? `${mm} mm` : `${Math.round(mm * 1000)} µm`);

/** A photo, or the part of it that is shown. */
async function decoded(src: string, part?: FingertipChip['part']): Promise<ImageBitmap> {
  const answer = await fetch(src);
  if (!answer.ok) throw new Error(`Fingertip: ${src} answered ${answer.status}.`);
  const picture = await createImageBitmap(await answer.blob());
  if (!part) return picture;
  const [left, top, right, bottom] = part.map((share, i) => Math.round(share * (i % 2 ? picture.height : picture.width)));
  const shown = await createImageBitmap(picture, left, top, right - left, bottom - top);
  picture.close();
  return shown;
}

/**
 * The fingertip: every die at one scale on a print whose ridges stand about half a millimetre apart. Every photo is decoded and
 * on the graphics chip before the opening starts; a frame is drawn only when something moves.
 */
export class FingertipScene {
  static on(canvas: HTMLCanvasElement, options: Options): FingertipScene | null {
    const painter = FingertipPainter.on(canvas);
    return painter && new FingertipScene(canvas, painter, options);
  }

  private photos: (Texture | undefined)[] = [];
  private print?: Texture;
  private size = { w: 0, h: 0 };
  private span = 1;
  private focus: readonly [number, number] = [0, 0];
  private view: View = { ...HOME };
  private drift: Drift = { x: 0, y: 0, zoom: 0 };
  private trip: Trip | null = null;
  private chosen = -1;
  private hovered = -1;
  private block = -1;
  /** How lit each die's edge is, and how far the frames of the chosen die's parts have appeared. */
  private readonly glow: number[];
  private parts = 0;
  private raf = 0;
  private last = 0;
  private seen = false;
  private opening: 'waiting' | 'ready' | 'played' = 'waiting';
  private gone = false;
  private readonly watchers: { disconnect(): void }[];

  private constructor(private readonly canvas: HTMLCanvasElement, private painter: FingertipPainter, private readonly o: Options) {
    this.glow = o.dies.map(() => 0);
    const start = o.dies.find((d) => d.slug === START_SLUG);
    if (start && !o.still) this.view = { x: start.x + 0.004, y: start.y - 0.03, w: 0.2 };
    const sizes = new ResizeObserver(this.resize);
    sizes.observe(canvas);
    const views = new IntersectionObserver(([entry]) => this.look(entry.isIntersecting, entry.intersectionRatio), { threshold: [0, 0.2, 0.46, 0.7] });
    views.observe(canvas);
    this.watchers = [sizes, views];
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerleave', this.onLeave);
    canvas.addEventListener('click', this.onClick);
    canvas.addEventListener('webglcontextlost', this.onLost);
    canvas.addEventListener('webglcontextrestored', this.onRestored);
    this.resize();
    void this.load();
  }

  choose(i: number) {
    [this.chosen, this.block, this.parts] = [i, -1, 0];
    this.opening = 'played';
    if (i < 0) return this.fly(HOME);
    const die = this.o.dies[i];
    const tall = (die.mm * die.ratio * this.span) / Math.min(this.size.h * 0.94, this.span);
    this.fly({ x: die.x, y: die.y, w: Math.max(die.mm, tall) * 1.13 });
  }

  /** Start inside the smallest coil and pull back until the whole fingertip is in view. */
  pullBack() {
    const start = this.o.dies.find((d) => d.slug === START_SLUG);
    [this.chosen, this.block, this.opening] = [-1, -1, 'played'];
    if (start && !this.o.still) this.view = { x: start.x + 0.004, y: start.y - 0.03, w: 0.2 };
    this.drift = { x: 0, y: 0, zoom: 0 };
    this.fly(HOME, 5600, 650);
  }

  dispose() {
    this.gone = true;
    cancelAnimationFrame(this.raf);
    this.watchers.forEach((w) => w.disconnect());
    this.canvas.removeEventListener('pointermove', this.onMove);
    this.canvas.removeEventListener('pointerleave', this.onLeave);
    this.canvas.removeEventListener('click', this.onClick);
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    this.painter.dispose();
  }

  /** The coil comes first, so that there is something to look at; the opening waits for all. */
  private async load() {
    const { painter, o } = this;
    const put = (src: string, keep: (t: Texture) => void, part?: FingertipChip['part']) =>
      decoded(src, part).then((picture) => {
        if (!this.gone && painter === this.painter) keep(painter.picture(picture));
        picture.close();
        this.wake();
      }).catch((e: unknown) => console.error(e));
    const photo = (i: number) => put(o.dies[i].src, (t) => (this.photos[i] = t), o.dies[i].part);
    const first = o.dies.findIndex((d) => d.slug === START_SLUG);
    await Promise.all([put(o.print, (t) => (this.print = t)), photo(first)]);
    if (this.gone) return;
    o.onReady();
    await Promise.all(o.dies.map((_, i) => (i === first ? undefined : photo(i))));
    if (this.gone) return;
    o.dies.forEach((d) => painter.prepare(...this.nameOf(d)));
    SCALES.forEach((mm) => painter.prepare(lengthOf(mm), 14));
    if (this.opening !== 'waiting') return;
    this.opening = 'ready';
    if (this.seen) this.pullBack();
  }

  private look(seen: boolean, share: number) {
    this.seen = share > 0.45;
    if (this.seen && this.opening === 'ready') this.pullBack();
    if (seen) this.wake();
    else {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  private readonly resize = () => {
    const box = this.canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    [this.canvas.width, this.canvas.height] = [Math.round(box.width * dpr), Math.round(box.height * dpr)];
    this.size = { w: box.width, h: box.height };
    this.focus = [this.wide ? box.width * 0.66 : box.width / 2, box.height / 2];
    this.span = this.wide ? Math.min(box.height * 0.97, box.width * 0.62) : Math.min(box.width * 1.12, box.height * 0.98);
    this.painter.resize(box.width, box.height, dpr);
    this.draw();
  };

  /** A die's name and its size in px. */
  private nameOf(die: FingertipDie): [string, number] {
    if (!this.wide) return [die.short, NAMES.phone];
    return this.span / HOME.w >= NAMES.roomy ? [die.label, NAMES.long] : [die.short, NAMES.short];
  }

  private get wide() {
    return this.size.w > WIDE;
  }

  /** Pixels per millimetre. */
  private get scale() {
    return this.span / this.view.w;
  }

  private boxOf(i: number): Box {
    const { mm, x, y, ratio } = this.o.dies[i];
    const s = this.scale;
    return { x: this.focus[0] + (x - mm / 2 - this.view.x) * s, y: this.focus[1] + (y - (mm * ratio) / 2 - this.view.y) * s, w: mm * s, h: mm * ratio * s };
  }

  private fly(to: View, ms?: number, wait = 0) {
    if (this.o.still) {
      [this.view, this.trip] = [{ ...to }, null];
    } else {
      const time = ms ?? Math.min(3400, Math.max(1100, 640 * zoomPath(this.view, to).length));
      this.trip = { at: flight(this.view, to, time, this.drift), elapsed: -wait, ms: time };
    }
    this.wake();
  }

  private wake() {
    if (this.raf || this.gone) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this.frame);
  }

  private readonly frame = (now: number) => {
    const step = this.last ? now - this.last : 0;
    this.last = now;
    const moving = this.advance(Math.min(LONGEST_STEP, step));
    this.draw();
    this.raf = moving ? requestAnimationFrame(this.frame) : 0;
  };

  /** Moves the view and the fades on by `step` ms; false when all is at rest. */
  private advance(step: number): boolean {
    const { trip } = this;
    if (trip) {
      trip.elapsed += step;
      const v = trip.at(Math.max(0, trip.elapsed));
      if (step > 0) this.drift = { x: (v.x - this.view.x) / step, y: (v.y - this.view.y) / step, zoom: Math.log(v.w / this.view.w) / step };
      this.view = v;
      if (trip.elapsed >= trip.ms) [this.trip, this.drift] = [null, { x: 0, y: 0, zoom: 0 }];
    }
    let fading = false;
    const towards = (from: number, to: number) => {
      const next = Math.abs(to - from) < 0.01 ? to : from + (to - from) * (1 - Math.exp(-step / 70));
      fading ||= next !== to;
      return next;
    };
    this.glow.forEach((g, i) => (this.glow[i] = towards(g, i === this.hovered && i !== this.chosen ? 1 : 0)));
    this.parts = towards(this.parts, this.chosen >= 0 && !this.trip ? 1 : 0);
    return this.trip !== null || fading;
  }

  private draw() {
    const { painter, size, view, print } = this;
    if (!print || !size.w) return;
    const s = this.scale;
    painter.finger(print, this.focus, [view.x, view.y, 1 / s], clamp01(Math.log(s / 60) / Math.log(12)));
    const names = clamp01((90 - s) / 40) * clamp01((s - 12) / 6);
    this.o.dies.forEach((die, i) => {
      const [photo, box] = [this.photos[i], this.boxOf(i)];
      if (!photo || box.x > size.w || box.y > size.h || box.x + box.w < 0 || box.y + box.h < 0) return;
      const lit = this.glow[i];
      painter.die(photo, box, mixed(faded(WHITE, 0.5), GOLD, lit), 0.8 + 1.7 * lit);
      if (names > 0.02) {
        painter.word(...this.nameOf(die), box.x + box.w / 2, box.y + box.h + 5, faded(mixed(WHITE, GOLD, lit), names), !this.trip);
      }
    });
    if (this.chosen >= 0 && this.parts > 0) this.drawParts(this.o.dies[this.chosen], this.boxOf(this.chosen));
    this.drawScale(s);
  }

  /** The named parts of the chosen die, as on its own page. */
  private drawParts({ blocks }: FingertipDie, { x, y, w, h }: Box) {
    const { painter, parts, size } = this;
    const boxes = blocks.map((b) => ({ x: x + (b.x / 100) * w, y: y + (b.y / 100) * h, w: (b.w / 100) * w, h: (b.h / 100) * h }));
    boxes.forEach((b, i) => (i === this.block ? undefined : painter.frame(b, faded(WHITE, 0.55 * parts), 1, 4)));
    const on = boxes[this.block];
    if (!on) return;
    painter.frame(on, faded(GOLD, parts), 2.5);
    painter.word(blocks[this.block].label, 15, Math.min(size.w - 90, Math.max(90, on.x + on.w / 2)), Math.max(8, on.y - 24), faded(GOLD, parts), true);
  }

  private drawScale(s: number) {
    const { painter, size } = this;
    const mm = SCALES.find((v) => v * s <= 150) ?? SCALES[SCALES.length - 1];
    const [w, x, y] = [mm * s, size.w - 24 - mm * s, size.h - 24];
    for (const box of [{ x, y: y - 8, w: 1.5, h: 8 }, { x: x + w - 1.5, y: y - 8, w: 1.5, h: 8 }, { x, y: y - 1.5, w, h: 1.5 }]) painter.frame(box, WHITE, 0);
    painter.word(lengthOf(mm), 14, x + w / 2, y - 30, WHITE, !this.trip);
  }

  private place(e: MouseEvent) {
    const box = this.canvas.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top] as const;
  }

  private dieAt(px: number, py: number) {
    const near = 14;
    return this.o.dies.findIndex((_, i) => {
      const { x, y, w, h } = this.boxOf(i);
      return px > x - near && px < x + w + near && py > y - near && py < y + h + near;
    });
  }

  /** The smallest named part of the chosen die under the pointer. */
  private partAt(px: number, py: number) {
    if (this.chosen < 0 || this.trip) return -1;
    const { x, y, w, h } = this.boxOf(this.chosen);
    const [u, v] = [((px - x) / w) * 100, ((py - y) / h) * 100];
    const hits = this.o.dies[this.chosen].blocks.map((b, i) => ({ b, i })).filter(({ b }) => u >= b.x && u <= b.x + b.w && v >= b.y && v <= b.y + b.h);
    return hits.sort((p, q) => p.b.w * p.b.h - q.b.w * q.b.h)[0]?.i ?? -1;
  }

  private readonly onMove = (e: PointerEvent) => {
    const at = this.place(e);
    const [die, part] = [this.dieAt(...at), this.partAt(...at)];
    if (die === this.hovered && part === this.block) return;
    [this.hovered, this.block] = [die, part];
    this.canvas.style.cursor = die >= 0 || this.chosen >= 0 ? 'pointer' : 'default';
    this.wake();
  };

  private readonly onLeave = () => {
    [this.hovered, this.block] = [-1, -1];
    this.wake();
  };

  private readonly onClick = (e: MouseEvent) => {
    const at = this.place(e);
    const i = this.dieAt(...at);
    if (this.chosen >= 0 && i === this.chosen) {
      this.block = this.partAt(...at);
      this.wake();
      if (this.block >= 0) return;
    }
    const next = i === this.chosen ? -1 : i;
    this.choose(next);
    this.o.onChoose(next);
  };

  private readonly onLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.raf);
    [this.raf, this.photos, this.print] = [0, [], undefined];
  };

  private readonly onRestored = () => {
    const painter = FingertipPainter.on(this.canvas);
    if (!painter) return;
    this.painter = painter;
    this.resize();
    void this.load();
  };
}
