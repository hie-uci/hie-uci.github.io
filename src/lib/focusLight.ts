import type { Area } from './chipViews';

/** Brightness beside a chosen part, on it, and of a chip shown whole; the path-traced pictures use the same (films/closeup.py). */
export const DUSK = 0.075;
export const LIT = 1.45;
export const WHOLE = 1.08;
/** Columns of a map. The soft edge of the light is then three of them wide. */
export const COLUMNS = 192;

const [MARGIN, EDGE, SPILL, REACH] = [0.04, 0.16, 0.22, 1.1];

/**
 * How bright each place of the die is while the light is on `areas`, row by row from the far left corner; without areas the
 * whole die is lit evenly. Full light on the areas, a soft edge, and a little that spills over.
 */
export function focusLight(areas: Area[], width: number, depth: number): Float32Array {
  const rows = Math.round((COLUMNS * depth) / width);
  if (!areas.length) return new Float32Array(COLUMNS * rows).fill(WHOLE);
  const map = new Float32Array(COLUMNS * rows);
  for (let j = 0; j < rows; j++) {
    const z = ((j + 0.5) / rows - 0.5) * depth;
    for (let i = 0; i < COLUMNS; i++) {
      const x = ((i + 0.5) / COLUMNS - 0.5) * width;
      let [edge, far] = [0, Infinity];
      for (const a of areas) {
        const [dx, dz] = [Math.max(a.x - x, x - a.x - a.w) - MARGIN, Math.max(a.z - z, z - a.z - a.d) - MARGIN];
        edge = Math.max(edge, 1 - Math.max(dx, dz) / EDGE);
        if (edge >= 1) break;
        far = Math.min(far, Math.max(dx, 0) ** 2 + Math.max(dz, 0) ** 2);
      }
      const u = Math.min(1, edge);
      map[j * COLUMNS + i] = DUSK + (LIT - DUSK) * (u === 1 ? 1 : Math.max(u * u * (3 - 2 * u), SPILL * Math.exp(-far / REACH ** 2)));
    }
  }
  return map;
}
