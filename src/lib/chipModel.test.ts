import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { chips } from '../data/chips';
import { outlines, ribbon, signedArea, toEdge, type ChipModel, type Part, type Vec } from './chipModel';

const DIR = 'public/chips3d';
const models = readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')) as ChipModel);
const near = (a: number, b: number, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} against ${b}`);

test('a straight line becomes a rectangle, and a corner keeps the line width', () => {
  near(Math.abs(signedArea(ribbon([[0, 0], [10, 0]], 2).outer)), 20);
  const { outer } = ribbon([[0, 0], [10, 0], [10, 10]], 2); // two 10-long arms that share a mitred corner
  near(Math.abs(signedArea(outer)), 40);
});

test('a closed square loop has a hole, and the ring between them the right area', () => {
  const { outer, hole } = ribbon([[0, 0], [10, 0], [10, 10], [0, 10]], 2, true);
  near(Math.abs(signedArea(outer)) - Math.abs(signedArea(hole!)), 80);
});

test('fingers fill their box and no more', () => {
  const part: Part = { name: 'f', mat: 'dark', z: 0, t: 1, kind: 'fingers', items: [[1, 2, 4, 3, 8, 'x']] };
  const xs = outlines(part).flatMap((o) => o.outer.map(([x]) => x));
  assert.equal(outlines(part).length, 8);
  assert.ok(Math.min(...xs) >= 1 && Math.max(...xs) <= 5);
});

test('a bond wire knows how far the edge is', () => {
  near(toEdge([1, 1, 1, 0], [3, 2]), 2);
  near(toEdge([1, 1, -3, -3], [3, 2]), Math.SQRT2);
});

test('every chip has a 3D model of sound shapes that stay on the die', () => {
  assert.deepEqual(models.map((m) => m.slug).sort(), chips.map((c) => c.slug).sort());
  for (const m of models) {
    const slack = 0.03 * Math.max(...m.mm);
    const inside = ([x, y]: Vec) => x >= -slack && y >= -slack && x <= m.mm[0] + slack && y <= m.mm[1] + slack;
    const shapes = m.parts.flatMap((p) => outlines(p).map((o) => ({ o, name: p.name })));
    assert.ok(shapes.length >= 40, `${m.slug} has only ${shapes.length} shapes`);
    for (const colour of [m.field, m.bare]) assert.match(colour, /^#[0-9a-f]{6}$/, m.slug);
    for (const { outer, holes = [] } of m.plates) assert.ok([outer, ...holes].every((ring) => ring.length >= 3 && ring.every(inside)), `${m.slug}: a plate leaves the die`);
    assert.ok((m.windows?.items ?? []).every((ring) => ring.length >= 3 && ring.every(inside)), `${m.slug}: a window leaves the die`);
    for (const { o, name } of shapes) {
      assert.ok(o.outer.length >= 3 && o.outer.every((v) => v.every(Number.isFinite)), `${m.slug}: broken shape in "${name}"`);
      assert.ok(o.outer.every(inside), `${m.slug}: "${name}" leaves the die`);
    }
  }
});

test('the models and the tours carry no process data', () => {
  const files = [...readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => `${DIR}/${f}`), 'src/data/chipTours.ts'];
  for (const f of files) assert.doesNotMatch(readFileSync(f, 'utf8'), /\b(gds|pdk|tsmc|gf22|22fdx|design rule|layer \d|datatype|calibre)\b/i, f);
});
