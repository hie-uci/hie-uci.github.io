/**
 * The path-traced films (source and briefs in films/, positions from its `anchors`). Each has two cuts under public/films, <id>-wide.mp4
 * and <id>-tall.mp4 (phones). `sharp` ones have the wide cut in 4K as well, <id>-wide-l.mp4, for sharp screens whose machine plays it with
 * ease (src/lib/filmFile.ts). A .webp of the last frame lies beside each. films/develop.py makes them.
 *
 * Of pmcw, module and sixteen only the phone cut has been drawn anew. Their wide cut is older and shows other scenes, so some words, names
 * and lengths belong to one of the two.
 */
export type FilmId = 'flight' | 'pmcw' | 'module' | 'sixteen' | 'coil';

export type FilmCut = 'wide' | 'tall';

interface Size {
  width: number;
  height: number;
}

export const FILM_SIZE: Record<FilmCut, Size> = { wide: { width: 1920, height: 816 }, tall: { width: 1080, height: 1350 } };
/** The wide film for sharp screens. A phone shows hardly more points than its cut has. */
export const SHARP_SIZE: Size = { width: 3840, height: 1632 };

/** A name set over the last frame, at a point in percent of the picture. */
export interface FilmLabel {
  text: string;
  /** Where the name leads. */
  href?: string;
  /** Left out in a cut that does not show it or has no room for it. */
  wide?: Point;
  tall?: Point;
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
  wide?: FilmSpan;
  tall?: FilmSpan;
}

export interface Film {
  headline: string;
  /** What is to scale, what is computed and what is exaggerated or slowed. */
  caption: string;
  /** What phones read instead, where their cut shows something else than the wide one. */
  onPhones?: { headline?: string; caption: string };
  /** The wide cut is there in 4K. */
  sharp?: true;
  /** Where "Play again" stands when its usual place, at the bottom left, is taken. */
  replay?: 'top right';
  labels: FilmLabel[];
  scales: FilmScale[];
}

export const films: Record<FilmId, Film> = {
  flight: {
    headline: 'Our chips, up close',
    caption:
      'Drawn after the real chips and simplified: widths and heights are not to scale. At the end, six of them lie on one table at the same scale.',
    sharp: true,
    replay: 'top right',
    labels: [
      { text: '49–63 GHz radar', href: '/chip-gallery/49-63-ghz-fmcw-radar', wide: [33.4, 47.5], tall: [26, 88.5] },
      { text: '25 and 75 GHz radar', href: '/chip-gallery/dual-band-mimo-radar', wide: [80, 60], tall: [26, 41] },
      { text: '0.32 THz transmitter', href: '/chip-gallery/320-ghz-transmitter', wide: [14, 85], tall: [68.7, 95.5] },
      { text: '76 GHz radar', href: '/chip-gallery/doppler-pmcw-radar', wide: [38.5, 90.7], tall: [69.5, 68] },
      { text: '110–142 GHz power amplifier', href: '/chip-gallery/110-142-ghz-power-amplifier', wide: [62.5, 93.5], tall: [73, 41.6] },
      { text: '80 GHz oscillator', href: '/chip-gallery/76-82-ghz-vco', wide: [88, 93.5], tall: [72, 21.7] },
    ],
    scales: [
      { text: '1 mm', wide: { from: [4, 93.1], to: [17.5, 96.3], label: [21.4, 95.4] }, tall: { from: [14.5, 92], to: [36.1, 93.5], label: [25, 96.4] } },
    ],
  },
  pmcw: {
    headline: 'A 76 GHz radar transceiver on one chip',
    caption:
      'Rebuilt from the die photograph. The plan is to scale and the colours are computed thin-film interference; metal heights are exaggerated and the glass between the layers is left out.',
    onPhones: {
      caption:
        'Rebuilt from the die photograph; the plan is to scale. Gold light is sent, blue is received, pale is the reference. The colours of the surface are computed thin-film interference. Metal heights are exaggerated, the glass between the layers is left out, and the light is slowed down.',
    },
    labels: [
      { text: 'PMCW receiver', wide: [51.4, 47], tall: [27, 63] },
      { text: 'triplers', wide: [68, 38.5], tall: [34, 42] },
      { text: 'PMCW transmitter', wide: [82.8, 47], tall: [38, 25] },
      { text: 'Doppler receiver', wide: [59.9, 19], tall: [24, 53] },
      { text: 'oscillator buffer', wide: [75.5, 80], tall: [70, 53] },
    ],
    scales: [
      { text: '1.55 mm', wide: { from: [36.3, 97.2], to: [96.9, 97.2], label: [32.4, 97] }, tall: { from: [77.6, 86.1], to: [90.4, 21.2], label: [89.6, 78] } },
    ],
  },
  module: {
    headline: 'The wave is longer than the chip',
    caption:
      'Chip, bond wires and antennas are to scale, after the published 49–63 GHz radar. The wave is computed at 56 GHz, cut open to show the module, and slowed about 60 billion times.',
    onPhones: {
      caption:
        'Chip, bond wires and antennas are to scale, after the published 49–63 GHz radar. The wave is computed at 56 GHz, cut open to show the module, and slowed about 70 billion times. Each bright spot on the copper line is one crest on its way to the antenna.',
    },
    labels: [{ text: 'antenna, four patches', wide: [74, 82], tall: [76, 57.5] }],
    scales: [
      { text: 'wavelength 5.35 mm', wide: { from: [18.7, 68.7], to: [35.3, 63], label: [27.4, 60.5] } },
      { text: 'crest to crest 5.3 mm', tall: { from: [15, 70.3], to: [32.8, 59.7], label: [20.4, 56.2] } },
      { text: 'chip 3 mm', wide: { from: [22.3, 91], to: [32.4, 86.9], label: [29.8, 93.6] }, tall: { from: [27.4, 78.7], to: [37.4, 71.7], label: [44, 77.5] } },
    ],
  },
  sixteen: {
    headline: 'Sixteen sources, locked into one beam',
    caption:
      'Chip, carrier, lens and wave spacing are to scale, and the silicon is shown cut open. The wave is computed from the sixteen sources: its beam is 13° wide, the paper measured about 20°. Time is slowed; circuit board and bond wires are left out.',
    onPhones: {
      headline: 'Sixteen sources, one beam, and a look inside a card',
      caption:
        'Chip, silicon lens, distances and wavelength are to scale; silicon and Teflon are shown cut open. The wave is computed from the sixteen sources to its focus: its beam is 13° wide, the paper measured about 20°. The scan follows a published experiment in which a later version of this transmitter and a receiver chip looked into a student card. The receiver is left out, we drew the inside of the card, and time is slowed.',
    },
    labels: [
      { text: 'chip, 1.6 × 1.3 mm', wide: [62, 5.5] },
      { text: 'silicon lens, 1 cm', wide: [82, 41] },
      { text: 'chip and silicon lens', tall: [17, 57.5] },
      { text: 'beam at 317 GHz', wide: [73.5, 90], tall: [31, 70.5] },
      { text: 'Teflon lenses', tall: [44, 28] },
      { text: 'chip and antenna inside the card', tall: [73, 14] },
    ],
    scales: [],
  },
  coil: {
    headline: 'Energy swings between a coil and a capacitor',
    caption:
      'Traced from the photograph of the class-D oscillator, to scale in the plane. The field lines are computed from the shape of the coil. Metal heights are exaggerated, and one cycle of about 0.26 ns takes 3.8 s.',
    sharp: true,
    labels: [
      { text: 'magnetic field', wide: [60, 9], tall: [24, 30] },
      { text: 'coil', wide: [45.4, 62], tall: [44, 67.5] },
      { text: 'varactors', wide: [60, 72], tall: [70, 47] },
    ],
    scales: [
      { text: 'choke 0.6 mm', wide: { from: [17.7, 49.9], to: [74.3, 96.1], label: [40, 76.5] }, tall: { from: [53.7, 83.5], to: [88.8, 33.2], label: [85, 63] } },
    ],
  },
};
