import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chips } from '../data/chips';
import { FINGERTIP } from '../data/fingertip';
import { flight, glide, zoomPath, type View } from './zoomPath';

test('the dies are drawn at the size their papers give', () => {
  for (const f of FINGERTIP) {
    const chip = chips.find((c) => c.slug === f.slug);
    assert.ok(chip, f.slug);
    const printed = chip.dieSize?.match(/^([\d.]+) mm × [\d.]+ mm$/); // "core …" and "… with pads" are parts of the photo
    if (printed) assert.equal(f.mm, Number(printed[1]), f.slug);
  }
});

test('no two dies touch, labels included', () => {
  const box = (f: (typeof FINGERTIP)[number]) => {
    const { width, height } = chips.find((c) => c.slug === f.slug)!;
    return { l: f.x - f.mm / 2, r: f.x + f.mm / 2, t: f.y - (f.mm * height) / width / 2, b: f.y + (f.mm * height) / width / 2 + 0.7 };
  };
  FINGERTIP.forEach((f, i) =>
    FINGERTIP.slice(i + 1).forEach((g) => {
      const [p, q] = [box(f), box(g)];
      assert.ok(p.r < q.l || q.r < p.l || p.b < q.t || q.b < p.t, `${f.slug} and ${g.slug}`);
    }),
  );
});

test('a zoom starts and ends where it should, and shows both ends on the way out', () => {
  const [a, b] = [{ x: 0.5, y: 3.9, w: 0.2 }, { x: 0, y: -0.7, w: 21 }];
  const path = zoomPath(a, b);
  for (const [t, v] of [[0, a], [1, b]] as const) for (const k of ['x', 'y', 'w'] as const) assert.ok(Math.abs(path.at(t)[k] - v[k]) < 1e-6, `${k} at ${t}`);
  assert.ok(path.length > 0 && path.at(0.5).w > a.w && path.at(0.5).w < 40);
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
