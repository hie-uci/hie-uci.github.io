/** Where the camera stands for each stop of a chip's tour. Shared by the 3D view on the page and by the path-traced pictures. */
export interface Stand {
  /** Point on the die that the camera looks at, in scene units: x to the right, z towards the viewer. */
  x: number;
  z: number;
  /** Degrees from straight above, and round the chip. */
  lean: number;
  turn: number;
  distance: number;
}

/** A picture's shape: width over height, vertical field of view in degrees, and the free area for the chip, as shares from the left and the top. */
export interface Frame {
  aspect: number;
  fov: number;
  free: { left: number; right: number; top: number; bottom: number };
}

export const FRAMES = {
  wide: { aspect: 1.8, fov: 23, free: { left: 0.36, right: 0.965, top: 0.1, bottom: 0.8 } },
  tall: { aspect: 0.8, fov: 30, free: { left: 0.03, right: 0.97, top: 0.13, bottom: 0.93 } },
} satisfies Record<string, Frame>;

/** A rectangle on the die in scene units, from its left far corner. */
export interface Area {
  x: number;
  z: number;
  w: number;
  d: number;
}

const rad = (degrees: number) => (degrees * Math.PI) / 180;
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** Where a point is seen, as shares of half the picture's height from the point looked at: right and up. */
function seen(px: number, py: number, pz: number, s: Stand): [number, number] {
  const [sl, cl, st, ct] = [Math.sin(rad(s.lean)), Math.cos(rad(s.lean)), Math.sin(rad(s.turn)), Math.cos(rad(s.turn))];
  const [x, y, z] = [px - s.x, py, pz - s.z];
  const depth = s.distance - (y * cl + (x * st + z * ct) * sl);
  return [(x * ct - z * st) / depth, (y * sl - (x * st + z * ct) * cl) / depth];
}

/** The nearest stand from which `area` and `height` above it fit into the frame's free space. */
function fit(area: Area, height: number, lean: number, turn: number, frame: Frame, fill: number): Stand {
  const tan = Math.tan(rad(frame.fov / 2));
  const { free } = frame;
  const room = [(free.right - free.left) * frame.aspect * tan * fill, (free.bottom - free.top) * tan * fill]; // half of the free space
  const stand: Stand = { x: area.x + area.w / 2, z: area.z + area.d / 2, lean, turn, distance: 1 };
  const corners = [0, 1].flatMap((i) => [0, 1].flatMap((k) => [0, height].map((y) => [area.x + i * area.w, y, area.z + k * area.d] as const)));
  const fits = (distance: number) => {
    const at = corners.map(([x, y, z]) => seen(x, y, z, { ...stand, distance }));
    const half = (k: 0 | 1) => (Math.max(...at.map((p) => p[k])) - Math.min(...at.map((p) => p[k]))) / 2;
    return half(0) <= room[0] && half(1) <= room[1];
  };
  let [near, far] = [Math.hypot(area.w, area.d) / 2 + height, 400];
  for (let i = 0; i < 48; i++) {
    const middle = (near + far) / 2;
    if (fits(middle)) far = middle;
    else near = middle;
  }
  return { ...stand, distance: far };
}

/** The whole die, seen from the front left; in an upright picture from further round, so that its long side runs up the picture. */
export function overview(width: number, depth: number, frame: Frame): Stand {
  const die = { x: -width / 2, z: -depth / 2, w: width, d: depth };
  if (frame.aspect > 1) return fit(die, 0.4, 51, -31, frame, 1);
  const stands = [-34, -40, -46, -52, -58].map((turn) => fit(die, 0.4, 42, turn, frame, 1));
  return stands.reduce((a, b) => (b.distance < a.distance ? b : a));
}

/** Close to one part: the camera stands on the part's side of the die, so that the rest of the chip lies behind it. `lean`: see `TourPart`. */
export function closeUp(parts: Area[], width: number, depth: number, frame: Frame, order: number, lean?: number): Stand {
  const [left, far] = [Math.min(...parts.map((p) => p.x)), Math.min(...parts.map((p) => p.z))];
  const [right, near] = [Math.max(...parts.map((p) => p.x + p.w)), Math.max(...parts.map((p) => p.z + p.d))];
  const [cx, share] = [(left + right) / 2, ((right - left) * (near - far)) / (width * depth)];
  const side = Math.abs(cx) < 0.09 * width ? (order % 2 ? 1 : -1) : Math.sign(cx);
  const turn = side * clamp(20 + 62 * Math.abs(cx / width), 22, 46);
  const least = 0.13 * Math.max(width, depth); // a tiny part still shows what surrounds it
  const [w, d] = [Math.max(right - left, least), Math.max(near - far, least * 0.7)];
  return fit({ x: cx - w / 2, z: (near + far) / 2 - d / 2, w, d }, 0.35, lean ?? clamp(63 - 26 * share, 50, 63), turn, frame, clamp(0.62 + 0.5 * share, 0.62, 0.9));
}

export type Cut = keyof typeof FRAMES;

/** Middle of the free space, where the point the camera looks at is seen, as shares from the left and the top. */
export const middleOf = ({ free }: Frame) => ({ x: (free.left + free.right) / 2, y: (free.top + free.bottom) / 2 });

/** What a box of another shape shows of a picture that covers it: the vertical field of view, and where the point looked at lies in the box. */
export function covering(frame: Frame, aspect: number): { fov: number; x: number; y: number } {
  const [across, down] = [Math.min(1, aspect / frame.aspect), Math.min(1, frame.aspect / aspect)];
  const middle = middleOf(frame);
  return {
    fov: (2 * Math.atan(Math.tan(rad(frame.fov / 2)) * down) * 180) / Math.PI,
    x: (middle.x - 0.5) / across + 0.5,
    y: (middle.y - 0.5) / down + 0.5,
  };
}

/** Where a point of the scene lies in the frame's picture, as shares from the left and the top. */
export function inPicture([x, y, z]: readonly [number, number, number], stand: Stand, frame: Frame): { x: number; y: number } {
  const [right, up] = seen(x, y, z, stand);
  const [middle, tan] = [middleOf(frame), Math.tan(rad(frame.fov / 2))];
  return { x: middle.x + right / (2 * tan * frame.aspect), y: middle.y - up / (2 * tan) };
}

/** On the way from one stand to another, 0 to 1. Between places far apart the camera rises a little, so that one sees where it goes. */
export function between(a: Stand, b: Stand, t: number): Stand {
  const mix = (p: number, q: number) => p + (q - p) * t;
  const [arc, far] = [Math.sin(Math.PI * t) ** 2, Math.hypot(b.x - a.x, b.z - a.z)];
  return {
    x: mix(a.x, b.x),
    z: mix(a.z, b.z),
    lean: mix(a.lean, b.lean) - Math.min(9, 1.6 * far) * arc,
    turn: mix(a.turn, b.turn),
    distance: Math.exp(mix(Math.log(a.distance), Math.log(b.distance))) * (1 + Math.min(0.4, 0.07 * far) * arc),
  };
}
