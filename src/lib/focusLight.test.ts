import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { COLUMNS, DUSK, focusLight, LIT, WHOLE } from './focusLight';

const [WIDTH, DEPTH] = [10, 6];
const at = (map: Float32Array, x: number, z: number) => {
  const rows = map.length / COLUMNS;
  return map[Math.floor((z / DEPTH + 0.5) * rows) * COLUMNS + Math.floor((x / WIDTH + 0.5) * COLUMNS)];
};
const near = (a: number, b: number, slack: number) => assert.ok(Math.abs(a - b) <= slack, `${a} is not ${b}`);

test('a chosen part is in full light, its surroundings in dusk, and a chip without a chosen part is lit evenly', () => {
  assert.ok(focusLight([], WIDTH, DEPTH).every((v) => Math.abs(v - WHOLE) < 1e-6));
  const map = focusLight([{ x: 1, z: -2, w: 2, d: 1 }], WIDTH, DEPTH);
  near(at(map, 2, -1.5), LIT, 1e-6);
  near(at(map, -4.5, 2.5), DUSK, 0.001);
  near(at(map, 3.6, -1.5), DUSK + (LIT - DUSK) * 0.22 * Math.exp(-((0.56 / 1.1) ** 2)), 0.02); // what spills over, 0.6 beside it
});

test('every one of many areas is lit', () => {
  const areas = Array.from({ length: 40 }, (_, i) => ({ x: -4.8 + 1.2 * (i % 8), z: -2.8 + 1.2 * Math.floor(i / 8), w: 0.3, d: 0.3 }));
  const map = focusLight(areas, WIDTH, DEPTH);
  for (const { x, z } of areas) near(at(map, x + 0.15, z + 0.15), LIT, 1e-6);
});

test('the path-traced pictures use the same light', () => {
  assert.match(readFileSync('films/closeup.py', 'utf8'), new RegExp(`DUSK, LIT, WHOLE = ${DUSK}, ${LIT}, ${WHOLE}\\b`));
});
