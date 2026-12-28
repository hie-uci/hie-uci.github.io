/** One die on the fingertip of the Chip Gallery. Lengths in millimetres, from the middle of the print, y downwards. */
export interface FingertipChip {
  /** Chip in chips.ts whose photo and page it is. */
  slug: string;
  label: string;
  /** Label where there is little room. */
  short: string;
  /** Width of the photographed area, a little more than the die where the photo shows some of what lies beside it. */
  mm: number;
  /** Height over width of the die, where its photo is printed squeezed or stretched. */
  ratio?: number;
  x: number;
  y: number;
  size: string;
  fact: string;
  /** Share of the photo's width to leave out at both sides, where the scan has a white edge. */
  cut?: number;
}

/** Size of the names in px. The long ones need this many px per millimetre to stand apart; below that the short ones are shown. */
export const NAMES = { long: 13, short: 12, phone: 11, roomy: 36 };

/**
 * The dies whose size is known. The 76–82 GHz and the class-D oscillator share one die, drawn once. The 50–60 GHz radar
 * and the sensor amplifier have no published size and are left out.
 */
export const FINGERTIP: FingertipChip[] = [
  { slug: '49-63-ghz-fmcw-radar', label: '49–63 GHz radar', short: '49–63 GHz', mm: 3.05, x: -2.6, y: -6.4, size: '3 × 1.5 mm', fact: 'Resolves distance to 1.4 cm.' },
  { slug: 'dual-band-mimo-radar', label: '25/75 GHz radar', short: '25/75 GHz', mm: 2.16, x: 2.3, y: -6.4, size: '2 × 1.55 mm', fact: 'Two of these chips resolve angles of 5.1°.' },
  { slug: '320-ghz-transmitter', label: '0.32 THz transmitter', short: '0.32 THz', mm: 1.6, x: -4.4, y: -3, size: '1.6 × 1.3 mm', fact: 'Sixteen radiators, locked into one beam.' },
  { slug: 'doppler-pmcw-radar', label: '76 GHz radar', short: '76 GHz', mm: 1.56, x: -0.3, y: -3.1, size: '1.55 × 1 mm', fact: 'Its Doppler part refines a distance to 50 µm.' },
  { slug: '110-142-ghz-power-amplifier', label: '110–142 GHz power amplifier', short: '110–142 GHz', mm: 1.41, ratio: 0.774, x: 4, y: -2.9, size: 'core 0.99 × 0.48 mm', fact: 'Delivers up to 19 dBm, at 120 GHz, in standard CMOS.' },
  { slug: '76-82-ghz-vco', label: 'two oscillators', short: '2 oscillators', mm: 1.02, ratio: 1, x: -3.7, y: 0.7, size: 'about 1 × 1 mm', fact: 'Two circuits share this die: 76–82 GHz above, 3.1–4.7 GHz below.' },
  { slug: '920-ghz-quadrupler', label: '0.92 THz source', short: '0.92 THz', mm: 0.67, x: 0, y: 0.6, size: '0.67 × 0.56 mm', fact: 'Radiates between 920 and 944 GHz.' },
  { slug: '480-ghz-doubler', label: '0.48 THz doubler', short: '0.48 THz', mm: 0.65, ratio: 0.86, x: 3.7, y: 0.7, size: '0.65 × 0.56 mm', fact: 'Takes about 240 GHz and gives its second harmonic.' },
  { slug: '174-232-ghz-vco', label: '174–232 GHz oscillator', short: '174–232 GHz', mm: 0.62, x: -3.4, y: 4, size: '0.62 × 0.46 mm', fact: 'Tunes across 58 GHz.' },
  { slug: 'negative-inductance', label: 'negative inductor', short: '−1 nH', mm: 0.3, x: 0.5, y: 3.9, size: '0.3 × 0.3 mm', fact: 'Behaves like an inductor of −1 nH.', cut: 0.014 },
  { slug: '88-ghz-oscillator', label: '88 GHz oscillator', short: '88 GHz', mm: 0.209, ratio: 0.67, x: 3.9, y: 3.8, size: 'core 0.2 × 0.14 mm', fact: 'Turns up to 19.4% of its supply power into signal.' },
];
