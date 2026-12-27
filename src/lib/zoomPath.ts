/** A view of a flat scene: its middle and how much of the scene's width it shows. */
export interface View {
  x: number;
  y: number;
  w: number;
}

export interface ZoomPath {
  /** Length of the way as it feels, for choosing a duration. */
  length: number;
  /** 0 to 1 along the way. */
  at(t: number): View;
}

/** How fast a view changes, per millisecond: its middle, and the logarithm of its width. */
export interface Drift {
  x: number;
  y: number;
  zoom: number;
}

const AT_REST: Drift = { x: 0, y: 0, zoom: 0 };

/** Smooth zoom and pan between two views (J. J. van Wijk and W. A. A. Nuij, IEEE InfoVis 2003, with ρ = √2). */
export function zoomPath(a: View, b: View): ZoomPath {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const d = Math.hypot(dx, dy);
  const rho = Math.SQRT2;
  if (d < 1e-6) {
    const s = Math.log(b.w / a.w) / rho;
    return { length: Math.abs(s), at: (t) => ({ x: a.x, y: a.y, w: a.w * Math.exp(rho * s * t) }) };
  }
  const slope = (w: number, sign: number) => {
    const q = (b.w * b.w - a.w * a.w + sign * 4 * d * d) / (4 * w * d);
    return Math.log(Math.sqrt(q * q + 1) - q);
  };
  const [r0, r1] = [slope(a.w, 1), slope(b.w, -1)];
  const length = (r1 - r0) / rho;
  return {
    length,
    at(t) {
      const r = rho * t * length + r0;
      const u = (a.w / (2 * d)) * (Math.cosh(r0) * Math.tanh(r) - Math.sinh(r0));
      return { x: a.x + u * dx, y: a.y + u * dy, w: (a.w * Math.cosh(r0)) / Math.cosh(r) };
    },
  };
}

/** Time 0 to 1 to way 0 to 1: the speed rises over the first `soft` of the time, stays even, and falls over the last. */
export function glide(t: number, soft = 0.38): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const top = 1 / (1 - soft);
  const rise = (u: number) => top * (u / 2 - (soft / (2 * Math.PI)) * Math.sin((Math.PI * u) / soft));
  if (t < soft) return rise(t);
  if (t > 1 - soft) return 1 - rise(1 - t);
  return top * (t - soft / 2);
}

/** A journey from one view to another in `ms`. It takes over the speed the view already has, so a change of mind is a curve and not a stop. */
export function flight(from: View, to: View, ms: number, drift: Drift = AT_REST): (elapsed: number) => View {
  const path = zoomPath(from, to);
  const settle = Math.min(700, ms);
  return (elapsed) => {
    if (elapsed >= ms) return { ...to };
    const v = path.at(glide(elapsed / ms));
    const rest = Math.max(0, 1 - elapsed / settle);
    const carried = elapsed * rest * rest;
    return { x: v.x + drift.x * carried, y: v.y + drift.y * carried, w: v.w * Math.exp(drift.zoom * carried) };
  };
}
