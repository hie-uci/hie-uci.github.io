import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { HERO_DIE_DIR, HERO_DIES } from '../components/home/heroDies';
import { chips } from '../data/chips';
import { FINGERTIP, NAMES, type FingertipChip } from '../data/fingertip';
import records from '../data/paperRecords.json';
import { flight, glide, zoomPath, type View } from './zoomPath';

const chipOf = (slug: string) => chips.find((c) => c.slug === slug)!;
const heightOf = (f: FingertipChip) => f.mm * (f.ratio ?? chipOf(f.slug).height / chipOf(f.slug).width);
const numbers = (text = '') => (text.match(/[\d.]+/g) ?? []).map(Number);
/** The size as the paper prints it, where chips.ts gives that of another part of the die. */
const PRINTED: Record<string, string> = { '110-142-ghz-power-amplifier': records['jssc26-pa'].abstract.match(/core area of ([\d.]+× [\d.]+) mm/)![1] };
/** Copies of a circuit that lie side by side on its piece; the paper prints the size of one. */
const COPIES: Record<string, number> = { '76-82-ghz-vco': 2 };

test('every chip of the gallery lies on the fingertip, the largest first', () => {
  assert.deepEqual(FINGERTIP.map((f) => f.slug).sort(), chips.map((c) => c.slug).sort(), 'add a new chip to FINGERTIP with its real size');
  assert.equal(FINGERTIP.length, 14, 'the heading and two descriptions in Fingertip.tsx say fourteen: change them too');
  FINGERTIP.slice(1).forEach((f, i) => assert.ok(f.mm <= FINGERTIP[i].mm, f.slug));
});

test('the sizes on the page are those of the papers, and a chip without a paper has none', () => {
  for (const f of FINGERTIP) assert.deepEqual(numbers(f.size), numbers(PRINTED[f.slug] ?? chipOf(f.slug).dieSize), f.slug);
  for (const f of FINGERTIP) assert.equal(f.size === undefined, chipOf(f.slug).papers.length === 0, f.slug);
});

test('the dies are drawn at that size: at least as wide as printed, and as wide and high as the 3D model says', () => {
  for (const f of FINGERTIP.filter((g) => g.size)) {
    const width = numbers(f.size)[0] * (COPIES[f.slug] ?? 1);
    if (!f.size!.startsWith('core')) assert.ok(f.mm > 0.99 * width && f.mm < 1.09 * width, `${f.slug}: drawn ${f.mm} mm, printed ${width} mm`); // a photo may show some of what lies beside the die
    const { mm } = JSON.parse(readFileSync(`public/chips3d/${f.slug}.json`, 'utf8')) as { mm: [number, number] };
    const [left, top, right, bottom] = f.part ?? [0, 0, 1, 1];
    assert.ok(Math.abs(f.mm / (right - left) / mm[0] - 1) < 0.03, `${f.slug}: ${f.mm} mm here, ${mm[0]} mm in 3D`);
    assert.ok(Math.abs(heightOf(f) / (bottom - top) / mm[1] - 1) < 0.04, `${f.slug}: ${heightOf(f)} mm high here, ${mm[1]} mm in 3D`);
  }
});

test('the two oscillators are the halves of one die, cut without a gap or a strip shown twice', () => {
  const [upper, lower] = ['76-82-ghz-vco', 'class-d-vco'].map((slug) => FINGERTIP.find((f) => f.slug === slug)!);
  assert.ok(Math.abs(heightOf(upper) + heightOf(lower) - heightOf(upper) / upper.part![3]) < 0.01);
  assert.equal(upper.x, lower.x);
  assert.ok(upper.y < lower.y);
});

test('the lists and the hero of Home show the same half of that die as the fingertip', () => {
  const pixels = (image: string) => {
    const png = readFileSync(`public${image}`);
    return [png.readUInt32BE(16), png.readUInt32BE(20)];
  };
  for (const { image, width, height } of chips.flatMap((c) => (c.wholeDie ? [c, c.wholeDie] : [c]))) assert.deepEqual(pixels(image), [width, height], image);
  const shared = chips.filter((c) => c.wholeDie);
  assert.deepEqual(shared.map((c) => c.slug), ['76-82-ghz-vco']);
  for (const { slug, width, height, wholeDie } of shared) {
    const [left, top, right, bottom] = FINGERTIP.find((f) => f.slug === slug)!.part!;
    assert.ok(Math.abs(width - (right - left) * wholeDie!.width) < 1 && Math.abs(height - (bottom - top) * wholeDie!.height) < 1, slug);
  }
  for (const { file } of HERO_DIES) assert.ok(chips.some((c) => c.image === HERO_DIE_DIR + file), `${file} is not the photo that the lists show`);
});

test('no two dies touch, their names included, on a large screen, a laptop and a phone', () => {
  const layouts = [['label', NAMES.long, NAMES.roomy], ['short', NAMES.short, 26], ['short', NAMES.phone, 19.5]] as const;
  for (const [name, px, scale] of layouts) {
    const box = (f: FingertipChip) => {
      const half = Math.max(f.mm, (f[name].length * px * 0.53) / scale) / 2; // a letter is about 0.53 of its size wide
      return { l: f.x - half, r: f.x + half, t: f.y - heightOf(f) / 2, b: f.y + heightOf(f) / 2 + (px + 9) / scale };
    };
    FINGERTIP.forEach((f, i) =>
      FINGERTIP.slice(i + 1).forEach((g) => {
        const [p, q] = [box(f), box(g)];
        assert.ok(p.r < q.l || q.r < p.l || p.b < q.t || q.b < p.t, `${f[name]} and ${g[name]} at ${scale} px per mm`);
      }),
    );
  }
});

test('a zoom starts and ends where it should, and shows both ends on the way out', () => {
  const [a, b] = [{ x: 0.5, y: 3.9, w: 0.2 }, { x: 0, y: -0.7, w: 21 }];
  const path = zoomPath(a, b);
  for (const [t, v] of [[0, a], [1, b]] as const) for (const k of ['x', 'y', 'w'] as const) assert.ok(Math.abs(path.at(t)[k] - v[k]) < 1e-6, `${k} at ${t}`);
  // Van Wijk's way: seen on the screen, the picture flows equally fast all along. A plain mix of both ends does not.
  const flow = (t: number) => {
    const [p, q] = [path.at(t), path.at(t + 1e-4)];
    return Math.hypot(Math.log(q.w / p.w) / Math.SQRT2, (Math.SQRT2 * Math.hypot(q.x - p.x, q.y - p.y)) / p.w);
  };
  for (const t of [0.1, 0.35, 0.6, 0.85]) assert.ok(Math.abs(flow(t) / flow(0.5) - 1) < 0.01, `flow at ${t}: ${flow(t) / flow(0.5)}`);
  assert.ok(Math.abs(zoomPath(a, { ...a, w: 2 }).at(1).w - 2) < 1e-9);
});

test('a glide starts and stops softly, never turns back and never rushes', () => {
  const speed = (t: number) => (glide(t + 1e-4) - glide(t - 1e-4)) / 2e-4;
  assert.deepEqual([glide(0), glide(1)], [0, 1]);
  assert.ok(Math.abs(glide(0.5) - 0.5) < 1e-12);
  assert.ok(speed(0.002) < 0.02 && speed(0.998) < 0.02);
  for (let t = 0.001; t < 1; t += 0.001) assert.ok(speed(t) > 0 && speed(t) < 1.65, `speed ${speed(t)} at ${t}`);
});

test('a flight that is interrupted keeps its speed, and still arrives', () => {
  const home = { x: 0, y: -0.7, w: 21 };
  const [first, second] = [{ x: 4, y: -2.9, w: 1.6 }, { x: -3.7, y: 0.7, w: 1.13 }];
  const going = flight(home, first, 1500);
  const drift = (at: (ms: number) => View, ms: number) => {
    const [a, b] = [at(ms), at(ms + 0.01)];
    return { x: (b.x - a.x) / 0.01, y: (b.y - a.y) / 0.01, zoom: Math.log(b.w / a.w) / 0.01 };
  };
  const before = drift(going, 700);
  assert.ok(Math.abs(before.zoom) > 1e-3, 'the first flight is under way');
  const turned = flight(going(700), second, 2000, before);
  const after = drift(turned, 0);
  for (const k of ['x', 'y', 'zoom'] as const) assert.ok(Math.abs(after[k] - before[k]) < 1e-3 * Math.max(1e-3, Math.abs(before[k])) + 1e-6, `${k}: ${before[k]} then ${after[k]}`);
  assert.deepEqual(turned(2000), second);
  assert.ok(Math.abs(turned(1999).w - second.w) < 1e-3 && Math.abs(turned(1999).x - second.x) < 1e-3);
});
