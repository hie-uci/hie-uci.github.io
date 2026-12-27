/** Folder of the individual die photos. */
export const HERO_DIE_DIR = '/images/chips/die/';

/** A chip die scattered behind the Home hero, positioned in percent of the hero box. */
export interface HeroDie {
  /** Photo in HERO_DIE_DIR; without .png it is the chip's slug. */
  file: string;
  /** Shown under the die while the beam is on it. */
  name: string;
  /** Width in px. */
  width: number;
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
  opacity: number;
  blurPx: number;
  rotateDeg: number;
}

/** The 13 dies of the hero mosaic, clear of the headline because the beam can light any of them. The static fallback and the 3D field both read this list. */
export const HERO_DIES: HeroDie[] = [
  // Top-left cluster
  { file: 'doppler-pmcw-radar.png', name: '76 GHz radar', width: 240, top: 13, left: 3, opacity: 0.16, blurPx: 0.5, rotateDeg: -8 },
  { file: 'class-d-vco.png', name: '3.1–4.7 GHz oscillator', width: 160, top: 31, left: 13, opacity: 0.12, blurPx: 1, rotateDeg: 5 },
  // Top-right cluster
  { file: '174-232-ghz-vco.png', name: '174–232 GHz oscillator', width: 200, top: 13, right: 5, opacity: 0.15, blurPx: 0.5, rotateDeg: 12 },
  { file: 'dual-band-mimo-radar.png', name: '25/75 GHz radar', width: 170, top: 15, right: 21, opacity: 0.11, blurPx: 1, rotateDeg: -4 },
  // Middle-left
  { file: '110-142-ghz-power-amplifier.png', name: '110–142 GHz amplifier', width: 190, top: 44, left: 2, opacity: 0.14, blurPx: 0.5, rotateDeg: 3 },
  { file: '88-ghz-oscillator.png', name: '88 GHz oscillator', width: 140, top: 55, left: 12, opacity: 0.1, blurPx: 1.5, rotateDeg: -10 },
  // Middle-right
  { file: '76-82-ghz-vco.png', name: '76–82 GHz oscillator', width: 210, top: 38, right: 3, opacity: 0.16, blurPx: 0.5, rotateDeg: -5 },
  { file: 'mems-pnt-tia.png', name: 'Sensor amplifier', width: 150, top: 61, right: 13, opacity: 0.11, blurPx: 1, rotateDeg: 7 },
  // Bottom-left
  { file: '480-ghz-doubler.png', name: '0.48 THz doubler', width: 180, bottom: 18, left: 6, opacity: 0.13, blurPx: 1, rotateDeg: 9 },
  // Bottom-right cluster
  { file: '320-ghz-transmitter.png', name: '0.32 THz transmitter', width: 260, bottom: 6, right: 4, opacity: 0.18, blurPx: 0.3, rotateDeg: 6 },
  { file: '49-63-ghz-fmcw-radar.png', name: '49–63 GHz radar', width: 150, bottom: 15, right: 23, opacity: 0.1, blurPx: 1.5, rotateDeg: -12 },
  // Above and below the headline
  { file: 'monostatic-50-60-ghz-radar.png', name: '50–60 GHz radar', width: 170, top: 13, left: 28, opacity: 0.09, blurPx: 1.5, rotateDeg: 3 },
  { file: '920-ghz-quadrupler.png', name: '0.92 THz source', width: 130, bottom: 8, left: 24, opacity: 0.08, blurPx: 2, rotateDeg: -6 },
];
