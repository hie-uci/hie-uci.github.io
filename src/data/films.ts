/**
 * The path-traced films (source and briefs in films/, positions from its `anchors`). Each has two cuts under public/films:
 * <id>-wide.mp4 (1920 × 816) and <id>-tall.mp4 (1080 × 1350, phones), and a .webp of each last frame.
 */
export type FilmId = 'flight' | 'pmcw' | 'module' | 'sixteen' | 'coil';

export type FilmCut = 'wide' | 'tall';

export const FILM_SIZE: Record<FilmCut, { width: number; height: number }> = {
  wide: { width: 1920, height: 816 },
  tall: { width: 1080, height: 1350 },
};

/** A name set over the last frame, at a point in percent of the picture. */
export interface FilmLabel {
  text: string;
  /** Where the name leads. */
  href?: string;
  wide: [number, number];
  /** Left out where the phone's cut has no room for it. */
  tall?: [number, number];
}

type Point = [number, number];

/** Two ends of a length, and where its text goes: beside the line, clear of the picture. */
export interface FilmSpan {
  from: Point;
  to: Point;
  label: Point;
}

/** A length marked in the last frame. */
export interface FilmScale {
  text: string;
  wide: FilmSpan;
  tall: FilmSpan;
}

export interface Film {
  headline: string;
  /** The wide picture it rests on also exists 2880 points wide, for sharp screens. */
  sharpRest?: boolean;
  /** What is to scale, what is computed and what is exaggerated or slowed. */
  caption: string;
  labels: FilmLabel[];
  scales: FilmScale[];
}

export const films: Record<FilmId, Film> = {
  flight: {
    headline: 'Our chips, up close',
    sharpRest: true,
    caption: 'Drawn after the real chips and simplified: widths and heights are not to scale. At the end, six of them lie on one table at the same scale.',
    labels: [
      { text: '49–63 GHz radar', href: '/chip-gallery/49-63-ghz-fmcw-radar', wide: [34.5, 46], tall: [53.7, 39] },
      { text: '25 and 75 GHz radar', href: '/chip-gallery/dual-band-mimo-radar', wide: [69.2, 59.5], tall: [34, 58] },
      { text: '0.32 THz transmitter', href: '/chip-gallery/320-ghz-transmitter', wide: [15.5, 71], tall: [24, 79.6] },
      { text: '76 GHz radar', href: '/chip-gallery/doppler-pmcw-radar', wide: [37.5, 76], tall: [69, 75.4] },
      { text: '110–142 GHz power amplifier', href: '/chip-gallery/110-142-ghz-power-amplifier', wide: [56, 87.5], tall: [63, 94.4] },
      { text: '80 GHz oscillator', href: '/chip-gallery/76-82-ghz-vco', wide: [82, 94], tall: [78, 55] },
    ],
    scales: [{ text: '1 mm', wide: { from: [4, 80.9], to: [15.6, 86.4], label: [8, 88] }, tall: { from: [3, 87.2], to: [24.9, 89.7], label: [13, 92] } }],
  },
  pmcw: {
    headline: 'A 76 GHz radar transceiver on one chip',
    caption:
      'Rebuilt from the die photograph. The plan is to scale and the colours are computed thin-film interference; metal heights are exaggerated and the glass between the layers is left out.',
    labels: [
      { text: 'PMCW receiver', wide: [51.4, 47], tall: [27.5, 57.6] },
      { text: 'triplers', wide: [68, 38.5], tall: [52.1, 53.2] },
      { text: 'PMCW transmitter', wide: [82.8, 47], tall: [74, 57.6] },
      { text: 'Doppler receiver', wide: [59.9, 19], tall: [40, 43.8] },
      { text: 'oscillator buffer', wide: [75.5, 80] },
    ],
    scales: [{ text: '1.55 mm', wide: { from: [36.3, 97.2], to: [96.9, 97.2], label: [32.4, 97] }, tall: { from: [5.2, 86.5], to: [94.8, 86.5], label: [50, 89.4] } }],
  },
  module: {
    headline: 'The wave is longer than the chip',
    caption:
      'Chip, bond wires and antennas are to scale, after the published 49–63 GHz radar. The wave is computed at 56 GHz, cut open to show the module, and slowed about 60 billion times.',
    labels: [{ text: 'antenna, four patches', wide: [74, 82], tall: [77, 66] }],
    scales: [
      { text: 'wavelength 5.35 mm', wide: { from: [18.7, 68.7], to: [35.3, 63], label: [27.4, 60.5] }, tall: { from: [5, 73], to: [27.2, 63.1], label: [20.5, 60.5] } },
      { text: 'chip 3 mm', wide: { from: [22.3, 91], to: [32.4, 86.9], label: [29.8, 93.6] }, tall: { from: [21.5, 89.5], to: [34.2, 82.6], label: [38, 89] } },
    ],
  },
  sixteen: {
    headline: 'Sixteen sources, locked into one beam',
    caption:
      'Chip, carrier, lens and wave spacing are to scale, and the silicon is shown cut open. The wave is computed from the sixteen sources: its beam is 13° wide, the paper measured about 20°. Time is slowed; circuit board and bond wires are left out.',
    labels: [
      { text: 'chip, 1.6 × 1.3 mm', wide: [62, 5.5], tall: [55.2, 14.5] },
      { text: 'silicon lens, 1 cm', wide: [82, 41], tall: [81, 40] },
      { text: 'beam at 317 GHz', wide: [73.5, 90], tall: [57, 80] },
    ],
    scales: [],
  },
  coil: {
    headline: 'Energy swings between a coil and a capacitor',
    caption:
      'Traced from the photograph of the class-D oscillator, to scale in the plane. The field lines are computed from the shape of the coil. Metal heights are exaggerated, and one cycle of about 0.26 ns takes 3.7 s.',
    labels: [
      { text: 'magnetic field', wide: [36, 22], tall: [22, 41] },
      { text: 'coil', wide: [52.7, 68], tall: [54.8, 70] },
      { text: 'varactors', wide: [74.5, 46], tall: [76, 38] },
    ],
    scales: [{ text: 'choke 0.6 mm', wide: { from: [25, 75.5], to: [93, 95.8], label: [50, 88.6] }, tall: { from: [81.5, 87.5], to: [94.7, 24], label: [85, 20.4] } }],
  },
};
