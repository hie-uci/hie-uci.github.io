import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chips } from '../data/chips';
import { FINGERTIP } from '../data/fingertip';
import { zoomPath } from './zoomPath';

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
