import type { ChipBlock } from '@/data/chips';
import type { FingertipChip } from '@/data/fingertip';
import { zoomPath, type View, type ZoomPath } from '@/lib/zoomPath';

export interface FingertipDie extends FingertipChip {
  src: string;
  blocks: ChipBlock[];
}

export interface FingertipHandle {
  choose(index: number): void;
  home(): void;
  /** Start inside the smallest coil and pull back until the whole fingertip is in view. */
  pullBack(): void;
  dispose(): void;
}

interface Options {
  dies: FingertipDie[];
  prints: { sharp: string; soft: string };
  still: boolean;
  /** The visitor chose a die in the picture, or -1 for none. */
  onChoose(index: number): void;
  /** Length of the scale bar in px, and what it stands for. */
  onScale(px: number, text: string): void;
}

const PRINT = { w: 18.5, h: 24 }; // mm covered by the print's picture
const HOME: View = { x: 0, y: -0.7, w: 21 };
const START_SLUG = 'negative-inductance';
const WIDE = 900;
const SCALES = [10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01];
const INK = '#4f9fd6';
const FONT = 'ui-sans-serif, system-ui, -apple-system, sans-serif';

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** The fingertip: every die at one scale on a print whose ridges stand about half a millimetre apart. */
export function createFingertip(canvas: HTMLCanvasElement, { dies, prints, still, onChoose, onScale }: Options): FingertipHandle {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Fingertip: this browser has no 2D canvas.');
  const ctx = context;
  let [W, H, dpr, span] = [0, 0, 1, 1];
  let focus = { x: 0, y: 0 };
  let view: View = { ...HOME };
  let trip: { path: ZoomPath; start: number; ms: number; to: View } | null = null;
  let [chosen, hovered, block] = [-1, -1, -1];
  let [dirty, seen, played, raf] = [true, false, false, 0];

  const load = (src: string, then?: (image: HTMLImageElement) => void) => {
    const image = new Image();
    image.onload = () => {
      then?.(image);
      dirty = true;
    };
    image.onerror = () => console.error(`Fingertip: could not load ${src}`);
    image.src = src;
    return image;
  };
  const photos = dies.map((d) => load(d.src));
  /** The print in blue: sharp for the whole finger, soft for close up, where single pixels would show. */
  const inked = (src: string) => {
    const ink = document.createElement('canvas');
    load(src, (image) => {
      ink.width = image.naturalWidth;
      ink.height = image.naturalHeight;
      const g = ink.getContext('2d');
      if (!g) return;
      g.drawImage(image, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = INK;
      g.fillRect(0, 0, ink.width, ink.height);
    });
    return ink;
  };
  const [sharp, soft] = [inked(prints.sharp), inked(prints.soft)];

  const wide = () => W > WIDE;
  const scale = () => span / view.w;
  const toScreen = (x: number, y: number) => [focus.x + (x - view.x) * scale(), focus.y + (y - view.y) * scale()] as const;
  const heightOf = (i: number) => (photos[i].naturalWidth ? (dies[i].mm * photos[i].naturalHeight) / photos[i].naturalWidth : dies[i].mm * 0.7);

  function resize() {
    const box = canvas.getBoundingClientRect();
    [W, H, dpr] = [box.width, box.height, Math.min(2, window.devicePixelRatio || 1)];
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    focus = { x: wide() ? W * 0.66 : W / 2, y: H / 2 };
    span = wide() ? Math.min(H * 0.97, W * 0.62) : Math.min(W * 1.12, H * 0.98);
    dirty = true;
  }

  function fly(to: View, ms?: number, wait = 0) {
    dirty = true;
    if (still) {
      view = { ...to };
      trip = null;
      return;
    }
    const path = zoomPath(view, to);
    trip = { path, start: performance.now() + wait, ms: ms ?? Math.min(2600, Math.max(700, 520 * path.length)), to };
  }

  function choose(i: number) {
    [chosen, block] = [i, -1];
    if (i < 0) return fly(HOME);
    const die = dies[i];
    fly({ x: die.x, y: die.y, w: Math.max(die.mm, (heightOf(i) * span) / Math.min(H * 0.94, span)) * 1.13 });
  }

  function dieAt(px: number, py: number) {
    const slack = 14 / scale();
    const [x, y] = [view.x + (px - focus.x) / scale(), view.y + (py - focus.y) / scale()];
    return dies.findIndex((d, i) => Math.abs(x - d.x) < d.mm / 2 + slack && Math.abs(y - d.y) < heightOf(i) / 2 + slack);
  }

  /** The smallest named block of the chosen die under the pointer. */
  function blockAt(px: number, py: number) {
    if (chosen < 0 || trip) return -1;
    const die = dies[chosen];
    const [left, top] = toScreen(die.x - die.mm / 2, die.y - heightOf(chosen) / 2);
    const [u, v] = [((px - left) / (die.mm * scale())) * 100, ((py - top) / (heightOf(chosen) * scale())) * 100];
    const hits = die.blocks.map((b, i) => ({ b, i })).filter(({ b }) => u >= b.x && u <= b.x + b.w && v >= b.y && v <= b.y + b.h);
    return hits.sort((p, q) => p.b.w * p.b.h - q.b.w * q.b.h)[0]?.i ?? -1;
  }

  const place = (e: PointerEvent | MouseEvent) => {
    const box = canvas.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top] as const;
  };
  const onMove = (e: PointerEvent) => {
    [hovered, block] = [dieAt(...place(e)), blockAt(...place(e))];
    canvas.style.cursor = hovered >= 0 || chosen >= 0 ? 'pointer' : 'default';
    dirty = true;
  };
  const onLeave = () => {
    [hovered, block, dirty] = [-1, -1, true];
  };
  const onClick = (e: MouseEvent) => {
    const i = dieAt(...place(e));
    if (chosen >= 0 && i === chosen) {
      block = blockAt(...place(e));
      dirty = true;
      if (block >= 0) return;
    }
    const next = i === chosen ? -1 : i;
    choose(next);
    onChoose(next);
  };

  function text(line: string, x: number, y: number, size: number, colour: string) {
    ctx.font = `600 ${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(6,10,18,.9)';
    ctx.strokeText(line, x, y);
    ctx.fillStyle = colour;
    ctx.fillText(line, x, y);
  }

  function drawFinger(s: number, near: number) {
    const [fx, fy] = toScreen(0, 0.2);
    ctx.save();
    ctx.translate(fx, fy);
    ctx.scale(s * 9.1, s * 12);
    const skin = ctx.createRadialGradient(-0.25, -0.3, 0.1, 0, 0, 1);
    skin.addColorStop(0, `rgba(38,92,140,${0.42 - 0.3 * near})`);
    skin.addColorStop(0.8, `rgba(16,44,78,${0.34 - 0.24 * near})`);
    skin.addColorStop(1, 'rgba(6,10,18,0)');
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();
    const [px, py] = toScreen(-PRINT.w / 2, -PRINT.h / 2);
    const blend = clamp01((s - 70) / 90);
    for (const [ink, share] of [[sharp, 1 - blend], [soft, blend]] as const) {
      if (!ink.width || share <= 0) continue;
      ctx.globalAlpha = (0.62 - 0.36 * near) * share;
      ctx.drawImage(ink, px, py, PRINT.w * s, PRINT.h * s);
    }
    ctx.globalAlpha = 1;
  }

  function drawBlocks(die: FingertipDie, x: number, y: number, w: number, h: number) {
    die.blocks.forEach((b, i) => {
      const on = i === block;
      ctx.strokeStyle = on ? '#ffd200' : 'rgba(255,255,255,.55)';
      ctx.lineWidth = on ? 2.5 : 1;
      ctx.setLineDash(on ? [] : [4, 4]);
      ctx.strokeRect(x + (b.x / 100) * w, y + (b.y / 100) * h, (b.w / 100) * w, (b.h / 100) * h);
    });
    ctx.setLineDash([]);
    const b = die.blocks[block];
    if (b) text(b.label, Math.min(W - 90, Math.max(90, x + ((b.x + b.w / 2) / 100) * w)), Math.max(8, y + (b.y / 100) * h - 24), 15, '#ffd200');
  }

  function draw() {
    const s = scale();
    const near = clamp01(Math.log(s / 60) / Math.log(12));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingQuality = 'high';
    drawFinger(s, near);
    const names = clamp01((90 - s) / 40) * clamp01((s - 12) / 6);
    dies.forEach((die, i) => {
      const photo = photos[i];
      if (!photo.naturalWidth) return;
      const [w, h] = [die.mm * s, heightOf(i) * s];
      const [x, y] = toScreen(die.x - die.mm / 2, die.y - heightOf(i) / 2);
      if (x > W || y > H || x + w < 0 || y + h < 0) return;
      const cut = (die.cut ?? 0) * photo.naturalWidth;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.75)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
      ctx.drawImage(photo, cut, 0, photo.naturalWidth - 2 * cut, photo.naturalHeight, x, y, w, h);
      ctx.restore();
      const hot = i === hovered && i !== chosen;
      ctx.strokeStyle = hot ? '#ffd200' : 'rgba(255,255,255,.5)';
      ctx.lineWidth = hot ? 2.5 : 0.8;
      ctx.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);
      if (names > 0.02) {
        ctx.globalAlpha = names;
        text(wide() ? die.label : die.short, x + w / 2, y + h + 5, wide() ? 13 : 11, hot ? '#ffd200' : '#ffffff');
        ctx.globalAlpha = 1;
      }
      if (i === chosen && !trip) drawBlocks(die, x, y, w, h);
    });
    const mm = SCALES.find((v) => v * s <= 150) ?? SCALES[SCALES.length - 1];
    onScale(mm * s, mm >= 1 ? `${mm} mm` : `${Math.round(mm * 1000)} µm`);
  }

  function pullBack() {
    const start = dies.find((d) => d.slug === START_SLUG);
    [chosen, block, dirty] = [-1, -1, true];
    if (still || !start) return fly(HOME);
    view = { x: start.x + 0.004, y: start.y - 0.03, w: 0.2 };
    fly(HOME, 6200, 900);
  }

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (!seen || !W) return;
    if (trip) {
      const t = clamp01((now - trip.start) / trip.ms);
      view = t < 1 ? trip.path.at(ease(t)) : { ...trip.to };
      if (t >= 1) trip = null;
      dirty = true;
    }
    if (!dirty) return;
    dirty = false;
    draw();
  };

  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('click', onClick);
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  const views = new IntersectionObserver(
    (entries) => {
      const last = entries[entries.length - 1];
      seen = last.isIntersecting;
      dirty = true;
      if (last.intersectionRatio > 0.45 && !played) {
        played = true;
        pullBack();
      }
    },
    { threshold: [0, 0.2, 0.46, 0.7] },
  );
  views.observe(canvas);
  resize();
  raf = requestAnimationFrame(frame);

  return {
    choose,
    home: () => choose(-1),
    pullBack,
    dispose() {
      cancelAnimationFrame(raf);
      sizes.disconnect();
      views.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('click', onClick);
    },
  };
}
