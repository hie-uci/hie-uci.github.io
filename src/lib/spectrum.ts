import atmosphere from '@/data/atmosphere.json';

/** The page's axis: 1 GHz to 1 THz, three decades. */
export const F_MIN = 1;
export const F_MAX = 1000;
const DECADES = Math.log10(F_MAX / F_MIN);
const C_MM_GHZ = 299.792458;

/** Place of a frequency on the logarithmic axis, 0 at 1 GHz and 1 at 1 THz. */
export const axisOf = (ghz: number) => Math.log10(ghz / F_MIN) / DECADES;
export const ghzAt = (axis: number) => F_MIN * 10 ** (axis * DECADES);

/** Middle of a band on that axis (the geometric mean), with the part below 1 GHz cut off. */
export const bandCentre = ([lo, hi]: readonly [number, number]) => Math.sqrt(Math.max(lo, F_MIN) * hi);

/** Letter bands of IEEE Std 521; above 110 GHz the usual waveguide and THz names. */
const BANDS: [number, string][] = [
  [2, 'L band'],
  [4, 'S band'],
  [8, 'C band'],
  [12, 'X band'],
  [18, 'Ku band'],
  [27, 'K band'],
  [40, 'Ka band'],
  [75, 'V band'],
  [110, 'W band'],
  [170, 'D band'],
  [300, 'sub-THz'],
  [Infinity, 'THz'],
];
export function bandName(ghz: number): string {
  const band = BANDS.find(([top]) => ghz < top);
  if (!band) throw new Error(`No band for ${ghz} GHz: not a frequency.`);
  return band[1];
}

export const wavelengthMm = (ghz: number) => C_MM_GHZ / ghz;

/** Three significant figures: 300 mm, 5.35 mm, 0.323 mm. */
export function formatWavelength(ghz: number): string {
  return `${Number(wavelengthMm(ghz).toPrecision(3))} mm`;
}

export function formatFrequency(ghz: number): string {
  if (ghz >= 999.5) return '1 THz';
  return `${ghz < 10 ? ghz.toFixed(1) : ghz.toFixed(0)} GHz`;
}

/** Absorption of clear air in dB/km (ITU-R P.676-13), interpolated in log-log. Altitude in whole km, 0 to 15. */
export function airAbsorption(ghz: number, altitude = 0): number {
  const { ghz: f, logDbPerKm } = atmosphere;
  const row = logDbPerKm[altitude];
  let hi = f.findIndex((v) => v >= ghz);
  if (hi === -1) hi = f.length - 1;
  if (hi === 0) hi = 1;
  const u = Math.log(ghz / f[hi - 1]) / Math.log(f[hi] / f[hi - 1]);
  return 10 ** ((row[hi - 1] + (row[hi] - row[hi - 1]) * u) / 100);
}

export function formatAbsorption(dbPerKm: number): string {
  return `${Number(dbPerKm.toPrecision(2)).toLocaleString('en-US')} dB/km`;
}
