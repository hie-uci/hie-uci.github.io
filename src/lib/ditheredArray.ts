/**
 * Angle finding with two bands, uneven antenna spacing and phase dithering, after X. Liu, Z. Zhang and
 * H. Aghasi, IEEE TMTT 2026, doi 10.1109/TMTT.2026.3682175.
 *
 * Each band sees two receive elements β = d/λ apart: P(θ) = cos²(πβ(sin θ − sin θ₀) + φ/2). Wide spacing
 * gives a narrow beam and grating lobes, which are ghosts of the target. Multiplying the two bands keeps only
 * the angles on which they agree; repeating the measurement with a phase step φ on the high band and
 * multiplying again moves the ghosts but not the target.
 */

/** Element spacing in wavelengths: 25 GHz and 75 GHz (paper, Sec. II-D). */
export const BETA_LOW = 2.7;
export const BETA_HIGH = 1.8;

/**
 * Phase on the 75 GHz band for one degree of dithering. The local-oscillator chain multiplies by 12, which
 * would put the best steps at 5.75° and 6.8°; 11.5 puts them where the paper finds them, at 6° and 7.2°.
 */
export const HIGH_BAND_PHASE_PER_STEP = 11.5;

const RAD = Math.PI / 180;

/** How much each factor counts, 0 (absent) to 1; values between let one setting melt into the next. */
export interface Weights {
  low: number;
  high: number;
  /** The two extra shots at ±step. */
  dithered: number;
  /** The shot without a step; two-shot dithering leaves it out. */
  plain: number;
}

const band = (beta: number, u: number, phaseDeg: number) => Math.cos(Math.PI * beta * u + (phaseDeg * RAD) / 2) ** 2;

/** Response at angle θ to one target at θ₀, before normalizing. */
export function response(thetaDeg: number, targetDeg: number, stepDeg: number, w: Weights): number {
  const u = Math.sin(thetaDeg * RAD) - Math.sin(targetDeg * RAD);
  const phase = HIGH_BAND_PHASE_PER_STEP * stepDeg;
  const low = band(BETA_LOW, u, 0) ** w.low;
  const shot = (p: number) => low * band(BETA_HIGH, u, p) ** w.high;
  return shot(0) ** w.plain * (shot(phase) * shot(-phase)) ** w.dithered;
}

/** Response over `angles`, scaled to 1 at its maximum. */
export function spectrum(angles: Float64Array, targetDeg: number, stepDeg: number, w: Weights): Float64Array {
  const p = angles.map((a) => response(a, targetDeg, stepDeg, w));
  const max = p.reduce((m, v) => Math.max(m, v), 0);
  return p.map((v) => v / max);
}

export interface SpectrumSummary {
  /** Width of the target's peak at half power, in degrees. */
  widthDeg: number;
  /** The strongest ghost: any peak that is not the target's. */
  ghostDb: number;
  ghostDeg: number;
}

/** Peak width and strongest ghost of a normalized spectrum on an even grid of angles. */
export function summarize(angles: Float64Array, p: Float64Array, targetDeg: number): SpectrumSummary {
  const step = angles[1] - angles[0];
  const centre = Math.round((targetDeg - angles[0]) / step);
  const crossing = (dir: 1 | -1) => {
    let i = centre;
    while (p[i + dir] > 0.5) i += dir;
    return i + (dir * (p[i] - 0.5)) / (p[i] - p[i + dir]);
  };
  const foot = (dir: 1 | -1) => {
    let i = centre;
    while (p[i + dir] !== undefined && p[i + dir] <= p[i]) i += dir;
    return i;
  };
  const [left, right] = [foot(-1), foot(1)];
  let ghost = left === 0 ? right : 0;
  p.forEach((v, i) => {
    if ((i < left || i > right) && v > p[ghost]) ghost = i;
  });
  return { widthDeg: (crossing(1) - crossing(-1)) * step, ghostDb: 10 * Math.log10(p[ghost]), ghostDeg: angles[ghost] };
}

/** Even grid of angles from −max to max. */
export function angleGrid(maxDeg: number, stepDeg: number): Float64Array {
  const n = Math.round((2 * maxDeg) / stepDeg) + 1;
  return Float64Array.from({ length: n }, (_, i) => -maxDeg + i * stepDeg);
}
