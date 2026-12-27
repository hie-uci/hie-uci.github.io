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
