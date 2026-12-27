import { axisOf, bandCentre } from '@/lib/spectrum';
import { chips } from './chips';
import { getPublication, type Publication } from './publications';

export interface SpectrumWork {
  id: string;
  name: string;
  /** Frequency ranges in GHz; the first one places the work on the axis. */
  bands: [number, number][];
  text: string;
  papers: Publication[];
  /** Set for a fabricated chip: its photo and page. */
  chip?: { slug: string; image: string; width: number; height: number };
}

/** Ranges of the chips, as measured in their papers. The MEMS amplifier has no carrier frequency and is left out. */
const CHIP_BANDS: Record<string, [number, number][]> = {
  'negative-inductance': [[0.1, 6]],
  'class-d-vco': [[3.1, 4.66]],
  'dual-band-mimo-radar': [[23, 27], [69, 81]],
  '49-63-ghz-fmcw-radar': [[49, 63]],
  'monostatic-50-60-ghz-radar': [[50, 60]],
  'doppler-pmcw-radar': [[75.5, 76.5]],
  '76-82-ghz-vco': [[76.14, 81.83]],
  '88-ghz-oscillator': [[87.5, 88.5]],
  '110-142-ghz-power-amplifier': [[116.3, 142.8]],
  '174-232-ghz-vco': [[174, 232]],
  '320-ghz-transmitter': [[316, 318]],
  '480-ghz-doubler': [[460, 480]],
  '920-ghz-quadrupler': [[920, 944]],
};

/** Work that is not a chip of its own; ranges from the papers' titles. */
const OTHERS: Omit<SpectrumWork, 'papers'>[] = [
  { id: 'mwtl25-force', name: 'Force-sensing array with a radio link', bands: [[3, 5]], text: 'A CMOS and polyimide sensor array that reports touch over a 3–5 GHz link.' },
  { id: 'radarconf25-beam', name: 'Attention-guided 24 GHz radar', bands: [[23.9, 24.1]], text: 'A radar that decides where to look next, instead of scanning every direction alike.' },
  { id: 'aps24-leaky', name: 'Steerable leaky-wave antenna', bands: [[28, 34]], text: 'An antenna steered electronically in two dimensions.' },
  { id: 'aps25-leaky', name: 'Leaky-wave antenna for a one-antenna radar', bands: [[55, 65]], text: 'The beam turns with the chirp, in proportion to its frequency.' },
  { id: 'aps21-patch', name: 'Stacked-patch antenna on flexible board', bands: [[103, 147]], text: 'An ultra-wideband antenna for D-band links, printed on a flexible circuit board.' },
];

const chipWorks: SpectrumWork[] = Object.entries(CHIP_BANDS).map(([slug, bands]) => {
  const chip = chips.find((c) => c.slug === slug);
  if (!chip) throw new Error(`No chip has the slug "${slug}"; fix CHIP_BANDS in src/data/spectrumWorks.ts.`);
  const { image, width, height } = chip;
  return { id: slug, name: chip.name, bands, text: chip.summary[0], papers: chip.papers.map(getPublication), chip: { slug, image, width, height } };
});

/** Everything the lab has published with a carrier frequency, from low to high. */
export const spectrumWorks: SpectrumWork[] = [...chipWorks, ...OTHERS.map((w) => ({ ...w, papers: [getPublication(w.id)] }))].sort(
  (a, b) => bandCentre(a.bands[0]) - bandCentre(b.bands[0]),
);

/** Place on the axis (0 to 1) of position `u` in a list of works: 2.5 is halfway from the third to the fourth. */
export function axisAlong(works: SpectrumWork[], u: number): number {
  const i = Math.min(works.length - 2, Math.max(0, Math.floor(u)));
  const [a, b] = [works[i], works[i + 1]].map((w) => axisOf(bandCentre(w.bands[0])));
  return a + (b - a) * (u - i);
}

/** "49–63 GHz", "23–27 and 69–81 GHz", "88 GHz". A narrow range is given by its middle. */
export function bandText(bands: [number, number][]): string {
  const one = ([lo, hi]: [number, number]) => (hi / lo < 1.02 ? `${Math.round((lo + hi) / 2)}` : `${Number(lo.toPrecision(3))}–${Number(hi.toPrecision(3))}`);
  return `${bands.map(one).join(' and ')} GHz`;
}
