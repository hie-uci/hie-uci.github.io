/**
 * The 3D models of the chips: shapes traced from a published die photo, in millimetres from its top left corner
 * (x to the right, y down). `z` and `t` are display levels for the picture. They say nothing about the process.
 */
export type Vec = [number, number];
export type Metal = 'copper' | 'gold' | 'aluminium' | 'dark';

interface PartBase {
  name: string;
  mat: Metal;
  /** Display level, 0 (lowest) to 3. */
  z: number;
  /** Thickness class: 1 thin, 2 normal, 3 thick. */
  t: number;
}

export type Part = PartBase &
  (
    | { kind: 'path'; w: number; closed?: boolean; pts: Vec[] }
    | { kind: 'poly'; items: Vec[][] }
    | { kind: 'rect'; items: [x: number, y: number, w: number, h: number][] }
    | { kind: 'ring'; w: number; items: [cx: number, cy: number, radius: number, sides?: number][] }
    | { kind: 'fingers'; items: [x: number, y: number, w: number, h: number, count: number, along: 'x' | 'y'][] }
  );

export interface ChipModel {
  slug: string;
  name: string;
  /** Size of the photographed area. */
  mm: Vec;
  /** Colour of the die's surface. */
  ground: string;
  parts: Part[];
  /** Bond wires: the pad, and the way they leave it. */
  wires?: [x: number, y: number, dx: number, dy: number][];
  /** What the photo does not show and was drawn as a plausible shape. */
  imagined?: string[];
}

export interface Outline {
  outer: Vec[];
  hole?: Vec[];
}

const MITRE_LIMIT = 2.2;
const MAX_FINGERS = 60;
/** Share of a finger's pitch that is metal. */
const FINGER_FILL = 0.56;

function direction(a: Vec, b: Vec): Vec {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
}

/** Outline of a line of constant width with mitred corners. A closed line gives an outer ring and a hole. */
export function ribbon(pts: Vec[], width: number, closed = false): Outline {
  const n = pts.length;
  const [left, right]: [Vec[], Vec[]] = [[], []];
  pts.forEach((p, i) => {
    const before = closed ? pts[(i + n - 1) % n] : pts[Math.max(0, i - 1)];
    const after = closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)];
    const d0 = i === 0 && !closed ? direction(p, after) : direction(before, p);
    const d1 = i === n - 1 && !closed ? direction(before, p) : direction(p, after);
    const length = Math.hypot(d0[1] + d1[1], d0[0] + d1[0]) || 1;
    const nx = -(d0[1] + d1[1]) / length;
    const ny = (d0[0] + d1[0]) / length;
    const m = (Math.min(MITRE_LIMIT, 1 / Math.max(0.3, nx * -d0[1] + ny * d0[0])) * width) / 2;
    left.push([p[0] + nx * m, p[1] + ny * m]);
    right.push([p[0] - nx * m, p[1] - ny * m]);
  });
  if (!closed) return { outer: [...left, ...right.reverse()] };
  return Math.abs(signedArea(left)) > Math.abs(signedArea(right)) ? { outer: left, hole: right } : { outer: right, hole: left };
}

export function signedArea(p: Vec[]): number {
  return p.reduce((sum, [x, y], i) => sum + x * p[(i + 1) % p.length][1] - y * p[(i + 1) % p.length][0], 0) / 2;
}

/** A regular loop whose sides lie `radius` from the centre. More than twelve sides are drawn as a circle. */
function loop(cx: number, cy: number, radius: number, sides = 8): Vec[] {
  const n = sides > 12 ? 40 : sides;
  const corner = radius / Math.cos(Math.PI / n);
  return Array.from({ length: n }, (_, i): Vec => {
    const a = ((i + 0.5) / n) * 2 * Math.PI;
    return [cx + corner * Math.cos(a), cy + corner * Math.sin(a)];
  });
}

const box = (x: number, y: number, w: number, h: number): Outline => ({ outer: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] });

/** Every shape of a part, in millimetres. */
export function outlines(part: Part): Outline[] {
  switch (part.kind) {
    case 'path':
      return [ribbon(part.pts, part.w, part.closed)];
    case 'poly':
      return part.items.map((outer) => ({ outer }));
    case 'rect':
      return part.items.map((r) => box(...r));
    case 'ring':
      return part.items.map(([cx, cy, radius, sides]) => ribbon(loop(cx, cy, radius, sides), part.w, true));
    case 'fingers':
      return part.items.flatMap(([x, y, w, h, count, along]) => {
        const n = Math.min(MAX_FINGERS, count);
        const pitch = (along === 'x' ? w : h) / n;
        return Array.from({ length: n }, (_, i) => (along === 'x' ? box(x + i * pitch, y, pitch * FINGER_FILL, h) : box(x, y + i * pitch, w, pitch * FINGER_FILL)));
      });
  }
}

/** How far a bond wire runs from its pad to the edge of the die, along its direction. */
export function toEdge([x, y, dx, dy]: [number, number, number, number], [w, h]: Vec): number {
  const [ux, uy] = direction([0, 0], [dx, dy]);
  const along = (u: number, at: number, size: number) => (u > 1e-3 ? (size - at) / u : u < -1e-3 ? at / -u : Infinity);
  return Math.min(along(ux, x, w), along(uy, y, h));
}
