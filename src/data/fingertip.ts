/** One die on the fingertip of the Chip Gallery. Lengths in millimetres, from the middle of the print, y downwards. */
export interface FingertipChip {
  /** Chip in chips.ts whose photo and page it is. */
  slug: string;
  label: string;
  /** Label where there is little room. */
  short: string;
  /** Real width of what is shown, a little more than the die where the photo shows some of what lies beside it. */
  mm: number;
  /** Real height over width of what is shown, where the photo is printed squeezed or stretched, or only a part of it is shown. */
  ratio?: number;
  /** The part of the die's photo to show, in shares of its width and height: without the edge of a scan, or without another circuit on the same die. */
  part?: readonly [left: number, top: number, right: number, bottom: number];
  x: number;
  y: number;
  /** As the paper prints it; nothing where no paper does. */
  size?: string;
  fact: string;
}

/** Size of the names in px. The long ones need this many px per millimetre to stand apart; below that the short ones are shown. */
export const NAMES = { long: 13, short: 12, phone: 11, roomy: 36 };

/**
 * Every chip of the gallery, the largest first. The 76–82 GHz and the class-D oscillator lie on one die, which is cut in two here.
 * The 50–60 GHz radar and the sensor amplifier have no published size: they are drawn to scale, without a number.
 */
export const FINGERTIP: FingertipChip[] = [
  { slug: '49-63-ghz-fmcw-radar', label: '49–63 GHz radar', short: '49–63 GHz', mm: 3.05, x: -2.6, y: -6.5, size: '3 × 1.5 mm', fact: 'Resolves distance to 1.4 cm.' },
  { slug: 'mems-pnt-tia', label: 'sensor amplifier', short: 'TIA', mm: 2.5, ratio: 0.8, part: [0.0435, 0.053, 0.9784, 0.9613], x: 2.2, y: -6.5, fact: 'Four channels for the MEMS sensors of positioning, navigation and timing.' },
  { slug: 'dual-band-mimo-radar', label: '25/75 GHz radar', short: '25/75 GHz', mm: 2.16, x: -4.2, y: -3.1, size: '2 × 1.55 mm', fact: 'Two of these chips resolve angles of 5.1°.' },
  { slug: '320-ghz-transmitter', label: '0.32 THz transmitter', short: '0.32 THz', mm: 1.6, x: 0, y: -3.2, size: '1.6 × 1.3 mm', fact: 'Sixteen radiators, locked into one beam.' },
  { slug: 'doppler-pmcw-radar', label: '76 GHz radar', short: '76 GHz', mm: 1.56, x: 4.1, y: -3, size: '1.55 × 1 mm', fact: 'Its Doppler part refines a distance to 50 µm.' },
  { slug: '110-142-ghz-power-amplifier', label: '110–142 GHz power amplifier', short: '110–142 GHz', mm: 1.41, ratio: 0.774, x: -3.9, y: 0.4, size: 'core 0.99 × 0.48 mm', fact: 'Delivers up to 19 dBm, at 120 GHz, in standard CMOS.' },
  { slug: 'monostatic-50-60-ghz-radar', label: '50–60 GHz radar', short: '50–60 GHz', mm: 1.37, ratio: 0.718, part: [0.0105, 0.07, 0.9912, 1], x: 0.4, y: 0.4, fact: 'Its transmitter and receiver share one antenna.' },
  { slug: '76-82-ghz-vco', label: '76–82 GHz oscillator', short: '76–82 GHz', mm: 1.02, ratio: 0.478, part: [0, 0, 1, 0.478], x: 4.1, y: 0, size: '0.5 × 0.5 mm with pads', fact: 'Two copies side by side, on one half of a die.' },
  { slug: 'class-d-vco', label: '3.1–4.7 GHz oscillator', short: '3.1–4.7 GHz', mm: 1.02, ratio: 0.5245, x: 4.1, y: 1.85, size: 'core 0.6 × 0.36 mm', fact: 'Runs on as little as 495 µW. The other half of the same die.' },
  { slug: '920-ghz-quadrupler', label: '0.92 THz source', short: '0.92 THz', mm: 0.67, x: -3.9, y: 3.2, size: '0.67 × 0.56 mm', fact: 'Radiates between 920 and 944 GHz.' },
  { slug: '480-ghz-doubler', label: '0.48 THz doubler', short: '0.48 THz', mm: 0.65, ratio: 0.86, x: 0.2, y: 3.3, size: '0.65 × 0.56 mm', fact: 'Takes about 240 GHz and gives its second harmonic.' },
  { slug: '174-232-ghz-vco', label: '174–232 GHz oscillator', short: '174–232 GHz', mm: 0.62, x: -3.5, y: 5.6, size: '0.62 × 0.46 mm', fact: 'Tunes across 58 GHz.' },
  { slug: 'negative-inductance', label: 'negative inductor', short: '−1 nH', mm: 0.3, ratio: 1.047, part: [0.014, 0, 0.986, 1], x: 0.4, y: 5.5, size: '0.3 × 0.3 mm', fact: 'Behaves like an inductor of −1 nH.' },
  { slug: '88-ghz-oscillator', label: '88 GHz oscillator', short: '88 GHz', mm: 0.209, ratio: 0.67, x: 3.8, y: 5, size: 'core 0.2 × 0.14 mm', fact: 'Turns up to 19.4% of its supply power into signal.' },
];
