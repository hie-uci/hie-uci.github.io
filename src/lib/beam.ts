/**
 * The Home hero's phased array: a row of antennas, each delayed so that all waves arrive in step at one point.
 * Lengths are in CSS pixels. The field is the exact sum of the elements' circular waves.
 */
export const ELEMENTS = 8;
/** Element spacing in wavelengths. At one half, a beam steered to the side has a twin on the other side (a grating lobe). */
export const SPACING = 0.43;
/** A flat array cannot look along itself. */
const MAX_ANGLE = (80 * Math.PI) / 180;
/** Softens the 1/√r of a wave close to its antenna. */
const NEAR = 24;

export interface Point {
  x: number;
  y: number;
}

export function elementPositions(centre: Point, wavelength: number): Point[] {
  return Array.from({ length: ELEMENTS }, (_, i) => ({ x: centre.x + (i - (ELEMENTS - 1) / 2) * SPACING * wavelength, y: centre.y }));
}

/** The nearest point the array can steer to. It looks up; screen y grows downwards. */
export function reachable(target: Point, centre: Point): Point {
  const side = Math.abs(target.x - centre.x);
  return { x: target.x, y: Math.min(target.y, centre.y - Math.max(40, side / Math.tan(MAX_ANGLE))) };
}

/** Phase of each element, in radians, for waves that arrive together at `focus`. */
export function focusPhases(elements: Point[], focus: Point, wavelength: number): number[] {
  const k = (2 * Math.PI) / wavelength;
  return elements.map((e) => k * Math.hypot(focus.x - e.x, focus.y - e.y));
}

/** Power at a point as a share of what all elements in step would give there: 1 at the focus. */
export function gainAt(p: Point, elements: Point[], phases: number[], wavelength: number): number {
  const k = (2 * Math.PI) / wavelength;
  let [re, im, all] = [0, 0, 0];
  elements.forEach((e, i) => {
    const r = Math.hypot(p.x - e.x, p.y - e.y);
    const a = 1 / Math.sqrt(r + NEAR);
    re += a * Math.cos(k * r - phases[i]);
    im += a * Math.sin(k * r - phases[i]);
    all += a;
  });
  return (re * re + im * im) / (all * all);
}
