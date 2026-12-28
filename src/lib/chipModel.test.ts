import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { chipTours } from '../data/chipTours';
import { bevelOf, outlines, ribbon, signedArea, toEdge, type ChipModel, type Part, type Vec } from './chipModel';

const DIR = 'public/chips3d';
const models = readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')) as ChipModel);
const near = (a: number, b: number, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} against ${b}`);

test('a straight line becomes a rectangle, and a corner keeps the line width', () => {
  near(Math.abs(signedArea(ribbon([[0, 0], [10, 0]], 2).outer)), 20);
  const { outer } = ribbon([[0, 0], [10, 0], [10, 10]], 2); // two 10-long arms that share a mitred corner
  near(Math.abs(signedArea(outer)), 40);
});

test('a closed square loop has a hole, and the ring between them the right area', () => {
  const { outer, holes } = ribbon([[0, 0], [10, 0], [10, 10], [0, 10]], 2, true);
  near(Math.abs(signedArea(outer)) - Math.abs(signedArea(holes![0])), 80);
});

test('fingers fill their box and no more', () => {
  const part: Part = { name: 'f', mat: 'dark', z: 0, t: 1, kind: 'fingers', items: [[1, 2, 4, 3, 8, 'x']] };
  const xs = outlines(part).flatMap((o) => o.outer.map(([x]) => x));
  assert.equal(outlines(part).length, 8);
  assert.ok(Math.min(...xs) >= 1 && Math.max(...xs) <= 5);
});

test('the edge of a thin frame is rounded by less than half of the frame', () => {
  const frame = ribbon([[0, 0], [10, 0], [10, 10], [0, 10]], 0.02, true);
  const bevel = bevelOf(frame, 0.1, 1);
  assert.ok(bevel > 0.004 && bevel < 0.01, `${bevel}`);
  near(bevelOf({ outer: [[0, 0], [10, 0], [10, 10], [0, 10]] }, 0.1, 1), 0.014);
});

test('a bond wire knows how far the edge is', () => {
  near(toEdge([1, 1, 1, 0], [3, 2]), 2);
  near(toEdge([1, 1, -3, -3], [3, 2]), Math.SQRT2);
});

test('every chip with a tour, and no other, has a 3D model of sound shapes that stay on the die', () => {
  assert.deepEqual(models.map((m) => m.slug).sort(), Object.keys(chipTours).sort());
  for (const m of models) {
    const slack = 0.03 * Math.max(...m.mm);
    const inside = ([x, y]: Vec) => x >= -slack && y >= -slack && x <= m.mm[0] + slack && y <= m.mm[1] + slack;
    const shapes = m.parts.flatMap((p) => outlines(p).map((o) => ({ o, name: p.name })));
    assert.ok(shapes.length >= 40, `${m.slug} has only ${shapes.length} shapes`);
    for (const colour of [m.field, m.bare]) assert.match(colour, /^#[0-9a-f]{6}$/, m.slug);
    for (const { outer, holes = [] } of m.plates) assert.ok([outer, ...holes].every((ring) => ring.length >= 3 && ring.every(inside)), `${m.slug}: a plate leaves the die`);
    for (const { outer, holes = [] } of m.windows?.items ?? []) assert.ok([outer, ...holes].every((ring) => ring.length >= 3 && ring.every(inside)), `${m.slug}: a window leaves the die`);
    for (const { o, name } of shapes) {
      for (const ring of [o.outer, ...(o.holes ?? [])]) {
        assert.ok(ring.length >= 3 && ring.every((v) => v.every(Number.isFinite)), `${m.slug}: broken shape in "${name}"`);
        assert.ok(ring.every(inside), `${m.slug}: "${name}" leaves the die`);
      }
    }
  }
});

test('the models and the tours carry no process data', () => {
  const files = [...readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => `${DIR}/${f}`), 'src/data/chipTours.ts'];
  for (const f of files) assert.doesNotMatch(readFileSync(f, 'utf8'), /\b(gds|pdk|tsmc|gf22|22fdx|design rule|layer \d|datatype|calibre)\b/i, f);
});

test('no two dies share a complicated shape: it would come from a supplied cell', () => {
  const shapes = models.flatMap(({ slug, parts }) => {
    const die = slug === 'class-d-vco' ? '76-82-ghz-vco' : slug; // two halves of one die
    const outers = parts.flatMap((p) => (p.kind === 'shape' ? p.items.map((o) => o.outer) : [])).filter((outer) => outer.length > 8);
    return outers.map((outer) => {
      const [left, top] = [Math.min(...outer.map(([x]) => x)), Math.min(...outer.map(([, y]) => y))];
      return { die, corners: outer.map(([x, y]): Vec => [x - left, y - top]) };
    });
  });
  const same = (a: Vec[], b: Vec[]) => a.length === b.length && a.every(([x, y]) => b.some(([u, v]) => Math.hypot(x - u, y - v) < 0.0025));
  shapes.forEach((a, i) => {
    const twin = shapes.slice(i + 1).find((b) => b.die !== a.die && same(a.corners, b.corners));
    assert.equal(twin, undefined, `${a.die} and ${twin?.die} hold the same shape of ${a.corners.length} corners`);
  });
});
