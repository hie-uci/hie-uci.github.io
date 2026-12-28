/**
 * Writes what films/closeup.py needs of each chip: its solids and bond wires in scene units (x right, y into the picture, z up),
 * the cameras of its tour for both shapes of picture, and the studio's lamps. Everything comes from the site's own code, so that
 * the path-traced pictures and the live view agree.
 *
 *     npx tsx films/closeup_export.ts [slug ...]        (all chips by default)
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { STUDIO } from '../src/components/chips/studioLight';
import { chips } from '../src/data/chips';
import { chipTours } from '../src/data/chipTours';
import { bevelOf, heights, outlines, strand, unitsPerMm, type ChipModel, type Vec } from '../src/lib/chipModel';
import { closeUp, FRAMES, middleOf, overview, type Area } from '../src/lib/chipViews';

const OUT = 'films/out/closeup/scene';
const wanted = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/studio.json`, JSON.stringify(STUDIO));

for (const { slug } of chips.filter((c) => c.slug in chipTours).filter((c) => wanted.length === 0 || wanted.includes(c.slug))) {
  const model = JSON.parse(readFileSync(`public/chips3d/${slug}.json`, 'utf8')) as ChipModel;
  const { parts } = chipTours[slug];
  const k = unitsPerMm(model.mm);
  const [width, depth] = [model.mm[0] * k, model.mm[1] * k];
  const at = ([x, y]: Vec) => [(x - model.mm[0] / 2) * k, (model.mm[1] / 2 - y) * k].map((v) => Number(v.toFixed(5)));
  const area = ([x, y, w, d]: readonly number[]): Area => ({ x: (x / 100 - 0.5) * width, z: (y / 100 - 0.5) * depth, w: (w / 100) * width, d: (d / 100) * depth });
  const solids = model.parts.flatMap((part) => {
    const [base, thickness] = heights(part);
    return outlines(part).map((o) => ({ metal: part.mat, base, thickness, bevel: Number(bevelOf(o, thickness, k).toFixed(5)), outer: o.outer.map(at), holes: (o.holes ?? []).map((h) => h.map(at)) }));
  });
  const stops = Object.fromEntries(
    Object.entries(FRAMES).map(([cut, frame]) => [
      cut,
      [{ ...overview(width, depth, frame), areas: [] as Area[] }, ...parts.map((p, i) => ({ ...closeUp((p.look ? [p.look] : p.boxes).map(area), width, depth, frame, i, p.lean), areas: p.boxes.map(area) }))].map((s) => ({ ...s, middle: middleOf(frame), fov: frame.fov })),
    ]),
  );
  const plates = model.plates.map(({ outer, holes = [] }) => [outer, ...holes].map((ring) => ring.map(at)));
  const windows = model.windows && { colour: model.windows.colour, items: model.windows.items.map(({ outer, holes = [] }) => [outer, ...holes].map((ring) => ring.map(at))) };
  const wires = (model.wires ?? []).map((w) => strand(w, model.mm).map(([x, y, z]) => [x, -z, y]));
  writeFileSync(`${OUT}/${slug}.json`, JSON.stringify({ slug, width, depth, field: model.field, bare: model.bare, plates, windows, solids, wires, stops }));
  console.log(slug, solids.length, 'solids', parts.length + 1, 'stops');
}
