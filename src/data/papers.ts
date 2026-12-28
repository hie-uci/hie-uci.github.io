import records from './paperRecords.json';
import { publications, type Publication } from './publications';
import type { TopicSlug } from './topics';

interface PaperNote {
  slug: string;
  /** What the paper does, in words a newcomer would use. Every number is from its abstract. */
  plain: string;
  /** The short terms people type into a search engine. */
  keywords: string[];
  topics: TopicSlug[];
  /** A correction the authors published later; shown under the abstract, which stays as printed. */
  erratum?: { doi: string; text: string };
}

/** One page per paper, by the paper's id in publications.ts. */
const NOTES: Record<string, PaperNote> = {
  'jsteap26-layout': {
    slug: 'ai-rf-layout-automation',
    plain: 'Software that turns the netlist of an RF circuit into a finished chip layout. Neural networks predict how inductors, transformers and lines behave, so the layout does not wait for an electromagnetic simulation at every step.',
    keywords: ['AI chip layout', 'RF layout automation', 'neural network EM surrogate', 'inductor model', 'netlist to GDSII', 'electronic design automation'],
    topics: ['ai-circuit-design'],
  },
  'apl26-mote2': {
    slug: 'mote2-transistor-frequency-mixer',
    plain: 'A transistor built from atomically thin layers that mixes and multiplies gigahertz signals. A 1 GHz input comes out with clear harmonics up to the eighth.',
    keywords: ['MoTe2 transistor', '2D material transistor', 'van der Waals transistor', 'ambipolar transistor', 'frequency mixer', 'frequency multiplier'],
    topics: ['new-transistors', 'frequency-multiplier'],
  },
  'tmtt26-mimo': {
    slug: 'dual-band-mimo-radar-25-75-ghz',
    plain: 'A radar chip that works at 25 GHz and at its third harmonic, 75 GHz, together. A few antennas at uneven spacing and small phase steps tell directions 5.1° apart.',
    keywords: ['FMCW radar', 'MIMO radar', 'dual-band radar', 'mm-wave radar chip', 'angular resolution', 'phase dithering', '65 nm CMOS'],
    topics: ['mm-wave-radar'],
  },
  'jssc26-pa': {
    slug: 'd-band-power-amplifier-110-142-ghz',
    plain: 'A CMOS power amplifier for the D band, 110 to 142 GHz, that delivers up to 19 dBm. A third transistor in the output stage reuses the supply current, and a slotline combiner adds four outputs.',
    keywords: ['D-band power amplifier', 'mm-wave power amplifier', 'CMOS power amplifier', '140 GHz', 'power combiner', 'cascode'],
    topics: ['power-amplifier', '6g'],
    erratum: { doi: '10.1109/JSSC.2026.3686325', text: 'The authors’ errata revise the small-signal gain to 14.9 dB and the 3 dB bandwidth to 26.5 GHz (116.3–142.8 GHz).' },
  },
  'arxiv25-supervised': {
    slug: 'machine-learning-analog-rf-circuit-design',
    plain: 'Which machine-learning model is best at choosing the parameters of a circuit? A comparison from random forests to transformers, with errors as low as 0.3% for low-noise amplifiers.',
    keywords: ['machine learning circuit design', 'analog circuit design', 'RF circuit design', 'supervised learning', 'transformer model', 'benchmark'],
    topics: ['ai-circuit-design'],
  },
  'commseng25-subthz': {
    slug: 'sub-thz-communication-silicon',
    plain: 'A review of silicon transceivers above 200 GHz: how transmitters and receivers for sub-terahertz wireless links are built, and what makes them hard.',
    keywords: ['sub-THz communication', 'terahertz communication', '6G', 'silicon transceiver', 'review'],
    topics: ['6g', 'terahertz'],
  },
  'mwtl25-force': {
    slug: 'wireless-force-sensor-array',
    plain: 'A thin, flexible force sensor that turns pressure straight into a radio signal at 3 to 5 GHz. It resolves 0.1 N and was read from more than 5 m away.',
    keywords: ['wireless force sensor', 'flexible sensor', 'pressure sensor array', 'class-D VCO', 'radiometric array'],
    topics: ['sensors', 'vco'],
  },
  'tnano25-ptsse': {
    slug: 'janus-ptsse-tunnel-fet',
    plain: 'A simulated tunnel transistor made from a single layer of PtSSe. It switches with as little as 19 mV per decade, where an ordinary transistor needs at least 60 at room temperature.',
    keywords: ['tunnel FET', 'TFET', '2D material transistor', 'Janus monolayer', 'PtSSe', 'subthreshold swing', 'low-power transistor'],
    topics: ['new-transistors'],
  },
  'jssc25-fmcw': {
    slug: '60-ghz-fmcw-radar-49-63-ghz',
    plain: 'A radar chip that sweeps from 49 to 63 GHz in two steps, each held by its own phase-locked loop. With antennas beside the chip it resolves distance to 1.4 cm.',
    keywords: ['60 GHz radar', 'FMCW radar', 'mm-wave radar chip', 'V-band radar', 'phase-locked loop', 'stepped chirp', '22 nm FD-SOI'],
    topics: ['mm-wave-radar'],
  },
  'jssc25-vco': {
    slug: '174-232-ghz-vco',
    plain: 'An oscillator chip that tunes from 174 to 232 GHz. It uses its own harmonics to stay efficient over the whole range, with up to −0.4 dBm of output.',
    keywords: ['sub-THz VCO', '200 GHz oscillator', 'wideband VCO', 'Colpitts oscillator', 'SiGe BiCMOS'],
    topics: ['vco', 'terahertz'],
  },
  'tcas2-24-class-d': {
    slug: 'class-d-vco',
    plain: 'An oscillator for 3.1 to 4.7 GHz that runs on 495 µW and still has low phase noise, −118.36 dBc/Hz at 1 MHz offset.',
    keywords: ['class-D VCO', 'low-power oscillator', 'low phase noise', 'LC oscillator', 'CMOS VCO', '65 nm CMOS'],
    topics: ['vco'],
  },
  'tcas1-24-vco': {
    slug: '76-82-ghz-vco',
    plain: 'An oscillator for 76 to 82 GHz radar. Shaping the voltage across the transistor lowers the phase noise to −109.8 dBc/Hz at 1 MHz offset and keeps the harmonic power high.',
    keywords: ['77 GHz VCO', 'mm-wave VCO', 'radar oscillator', 'low phase noise', 'super-harmonic oscillator', '65 nm CMOS'],
    topics: ['vco', 'mm-wave-radar'],
  },
  'access23-antenna': {
    slug: 'terahertz-antenna-design',
    plain: 'An overview of broadband terahertz antennas, on the chip and beside it, and of the connection between the two. A 91–134 GHz antenna serves as the example.',
    keywords: ['terahertz antenna', 'on-chip antenna', 'broadband antenna', 'antenna in package', '6G antenna', 'review'],
    topics: ['antenna', '6g', 'terahertz'],
  },
  'tap22-patch': {
    slug: 'sub-thz-patch-antenna-flexible-pcb',
    plain: 'A wideband patch antenna for 90 to 140 GHz, printed on a flexible circuit board, with a design method that matches the stacked patches over the whole band.',
    keywords: ['patch antenna', 'stacked patch antenna', 'sub-THz antenna', 'flexible antenna', '6G antenna'],
    topics: ['antenna', '6g'],
  },
  'commag20-radar': {
    slug: 'radar-on-chip-overview',
    plain: 'An overview of radars on a chip: how pulsed and FMCW radars compare, what makes each hard to build, and how a radar can share a chip with a 5G transmitter.',
    keywords: ['radar on chip', 'mm-wave radar', 'FMCW radar', 'pulsed radar', '5G', 'overview'],
    topics: ['mm-wave-radar'],
  },
  'apr20-thz': {
    slug: 'terahertz-electronics-review',
    plain: 'A review of how electronic circuits make millimeter-wave and terahertz signals, from 30 to 3000 GHz, through the nonlinear behaviour of transistors.',
    keywords: ['terahertz electronics', 'terahertz source', 'nonlinear circuits', 'harmonic generation', 'mm-wave circuits', 'review'],
    topics: ['terahertz', 'frequency-multiplier'],
  },
  'sscl18-osc': {
    slug: '88-ghz-oscillator',
    plain: 'An 88 GHz oscillator that turns up to 19.4% of its supply power into signal and delivers up to 7.5 dBm, in an area of 200 by 140 µm.',
    keywords: ['mm-wave oscillator', '88 GHz', 'high-efficiency oscillator', 'W-band', 'SiGe BiCMOS'],
    topics: ['vco'],
  },
  'jssc17-quadrupler': {
    slug: '0-92-thz-source',
    plain: 'A chip that multiplies a signal by four to reach 920 to 944 GHz, close to 1 THz. A theory of the transistor’s nonlinearity gives the most power at the chosen harmonic.',
    keywords: ['terahertz source', '1 THz chip', 'frequency quadrupler', 'harmonic generation', 'Volterra-Wiener theory', 'SiGe'],
    topics: ['terahertz', 'frequency-multiplier'],
  },
  'tnano16-asl': {
    slug: 'all-spin-logic-pattern-recognition',
    plain: 'A circuit that recognises small black-and-white images with magnetic spin devices in place of ordinary CMOS logic.',
    keywords: ['all-spin logic', 'spintronics', 'pattern recognition', 'non-Boolean computing', 'low-power computing'],
    topics: ['new-transistors'],
  },
  'jssc15-tx': {
    slug: '320-ghz-transmitter',
    plain: 'A 320 GHz transmitter chip for terahertz imaging. Sixteen radiators, locked in phase by a loop on the same chip, send out 3.3 mW in total.',
    keywords: ['terahertz transmitter', '320 GHz', 'terahertz imaging', 'phase-locked loop', 'radiator array', 'SiGe BiCMOS'],
    topics: ['terahertz', 'terahertz-imaging'],
  },
  'mwcl15-neg-l': {
    slug: 'negative-inductance-circuit',
    plain: 'A circuit that behaves like an inductor of −1 nH from 0.1 to 6 GHz. It is made in 65 nm CMOS and uses 5 mW.',
    keywords: ['negative inductance', 'negative impedance converter', 'NIC circuit', 'non-Foster circuit', '65 nm CMOS'],
    topics: [],
  },
  'eurasip11-loc': {
    slug: 'wideband-source-localization',
    plain: 'A method to locate several wideband sources with a network of sensors, using both the delay and the weakening of each signal, even with echoes.',
    keywords: ['source localization', 'sensor network', 'multipath', 'global optimization', 'time delay'],
    topics: ['sensors'],
  },
  'ijcee12-loc': {
    slug: 'source-localization-attenuation-time-delay',
    plain: 'Locates signal sources in a sensor network from two clues together: how late the signal arrives, and how weak it has become.',
    keywords: ['source localization', 'sensor network', 'signal attenuation', 'time delay estimation', 'Levenberg-Marquardt'],
    topics: ['sensors'],
  },
  'rfic26-pmcw': {
    slug: '76-ghz-pmcw-radar',
    plain: 'A 76 GHz chip that runs two radars together. A phase-coded radar gives the distance without ambiguity over meters, and a Doppler radar refines it to 50 µm.',
    keywords: ['PMCW radar', 'Doppler radar', '76 GHz radar', 'mm-wave radar chip', 'range accuracy', '65 nm CMOS'],
    topics: ['mm-wave-radar'],
  },
  'iscas26-synthesis': {
    slug: 'neural-inductor-model-rf-layout',
    plain: 'From netlist to chip layout with machine learning. A network trained on 18,210 inductor shapes predicts their quality factor within 2%, and a placement and routing engine connects the parts.',
    keywords: ['AI chip layout', 'inductor model', 'neural network', 'placement and routing', 'RF circuit design', 'quality factor'],
    topics: ['ai-circuit-design'],
  },
  'rww26-pa': {
    slug: 'd-band-power-amplifier-enhanced-cascode',
    plain: 'A D-band power amplifier in 65 nm CMOS with 19 dBm of saturated output. A third transistor in the cascode reuses current, cancels parasitics and adds gain.',
    keywords: ['D-band power amplifier', 'CMOS power amplifier', 'cascode', 'power combiner', '110–142 GHz'],
    topics: ['power-amplifier', '6g'],
  },
  'radarconf25-beam': {
    slug: 'ai-radar-beam-steering',
    plain: 'A 24 GHz radar that decides where to look. A compact transformer model picks out the interesting directions and steers the beam there, instead of scanning everything alike.',
    keywords: ['AI radar', 'cognitive radar', 'beam steering', '24 GHz radar', 'FMCW radar', 'transformer model', 'reflectarray antenna'],
    topics: ['mm-wave-radar', 'ai-circuit-design'],
  },
  'neurips25-falcon': {
    slug: 'falcon-ai-analog-circuit-design',
    plain: 'Machine learning that designs an analog circuit from its specification. It picks the topology, finds the component values, and takes the cost of the layout into account.',
    keywords: ['FALCON', 'AI circuit design', 'analog circuit design', 'graph neural network', 'layout-aware design', 'electronic design automation'],
    topics: ['ai-circuit-design'],
  },
  'apwc25-ml': {
    slug: 'data-efficient-machine-learning-rf-design',
    plain: 'How to train machine-learning models for RF and mm-wave circuits when data is scarce: methods, reported errors and open problems.',
    keywords: ['machine learning RF design', 'data-efficient learning', 'supervised learning', 'mm-wave circuit design', 'overview'],
    topics: ['ai-circuit-design'],
  },
  'aps25-leaky': {
    slug: '60-ghz-leaky-wave-antenna',
    plain: 'An antenna whose beam turns when the frequency changes: more than 30° between 55 and 65 GHz. An FMCW radar can scan with it and nothing has to move.',
    keywords: ['leaky-wave antenna', '60 GHz antenna', 'beam steering', 'radar antenna', 'FMCW radar', 'microstrip antenna'],
    topics: ['antenna', 'mm-wave-radar'],
  },
  'aps25-curvature': {
    slug: 'flexible-antenna-array-6g',
    plain: 'What happens when a flexible 100 GHz antenna array is bent? The study shows that the curve can help to aim the beam of a 6G link.',
    keywords: ['flexible antenna array', '6G antenna', 'phased array', 'beam alignment', 'patch antenna array', '100 GHz'],
    topics: ['antenna', '6g'],
  },
  'ml4ps24-aicircuit': {
    slug: 'aicircuit-dataset',
    plain: 'A dataset and benchmark for machine learning on analog and RF circuits: seven basic circuits and two complete wireless transceivers.',
    keywords: ['AICircuit', 'analog circuit dataset', 'circuit design benchmark', 'machine learning circuit design', 'RF transceiver'],
    topics: ['ai-circuit-design'],
  },
  'aps24-leaky': {
    slug: '28-ghz-beam-steering-antenna',
    plain: 'A 28 to 34 GHz antenna whose beam is steered electronically in two dimensions, over more than 90° and 70°, at a fixed frequency.',
    keywords: ['beam steering antenna', '28 GHz antenna', 'leaky-wave antenna', 'steerable antenna', 'mm-wave antenna', 'varactor'],
    topics: ['antenna'],
  },
  'esscirc23-fmcw': {
    slug: '60-ghz-fmcw-radar-transceiver',
    plain: 'The first report of our 49 to 63 GHz radar chip: a 14 GHz sweep split into two sub-bands, for fine distance resolution at a range beyond 50 m.',
    keywords: ['60 GHz radar', 'FMCW radar', 'radar transceiver', 'phase-locked loop', 'range resolution', '22 nm FD-SOI'],
    topics: ['mm-wave-radar'],
  },
  'icml23-threshold': {
    slug: 'learning-to-design-analog-circuits',
    plain: 'Trains a model to design analog circuits that meet limits, such as at least this much gain, rather than hit one exact target.',
    keywords: ['AI circuit design', 'analog circuit design', 'supervised learning', 'circuit optimization', 'ICML'],
    topics: ['ai-circuit-design'],
  },
  'globecom22-adc': {
    slug: 'nonlinear-analog-operators-low-resolution-adc',
    plain: 'Converters with few bits save power in a mm-wave receiver but lose data rate. Simple nonlinear analog circuits before the converter win part of it back.',
    keywords: ['low-resolution ADC', 'channel capacity', 'mm-wave receiver', 'energy-efficient receiver', 'nonlinear analog circuits'],
    topics: ['6g'],
  },
  'isit22-mimo': {
    slug: 'one-bit-adc-mimo-receiver',
    plain: 'A mm-wave MIMO receiver with one-bit converters. Nonlinear analog operations before the converters recover part of the data rate that coarse conversion costs.',
    keywords: ['one-bit ADC', 'MIMO receiver', 'hybrid beamforming', 'channel capacity', 'mm-wave communication'],
    topics: ['6g'],
  },
  'rfic22-vco': {
    slug: '77-ghz-vco-super-harmonic',
    plain: 'A compact oscillator centred at 78.9 GHz for radar. A strong second harmonic lowers its phase noise to −109.82 dBc/Hz at 1 MHz offset.',
    keywords: ['77 GHz VCO', 'mm-wave VCO', 'super-harmonic oscillator', 'low phase noise', 'radar oscillator', '65 nm CMOS'],
    topics: ['vco'],
  },
  'aps21-patch': {
    slug: 'ultra-wideband-patch-antenna-103-147-ghz',
    plain: 'A stacked patch antenna on a flexible circuit board, with more than 30% bandwidth above 100 GHz and a pad layout that lets a probe measure it directly.',
    keywords: ['ultra-wideband antenna', 'patch antenna', 'flexible antenna', 'D-band antenna', '6G antenna'],
    topics: ['antenna', '6g'],
  },
  'cicc19-imaging': {
    slug: 'terahertz-imaging-chips',
    plain: 'An overview of terahertz imaging with fully integrated chips: a 320 GHz imaging transceiver, and radars at 170 and 220 GHz that form 2D and 3D pictures.',
    keywords: ['terahertz imaging', 'terahertz camera', 'imaging radar', '320 GHz', '220 GHz radar', 'SiGe BiCMOS'],
    topics: ['terahertz-imaging', 'terahertz', 'mm-wave-radar'],
  },
  'nanocom17-thz': {
    slug: 'terahertz-communication-circuits',
    plain: 'A review of circuits for terahertz links, and a 220 GHz transmitter with 21 dBm of effective radiated power in 130 nm SiGe.',
    keywords: ['terahertz communication', '220 GHz transmitter', 'wireless link', 'terahertz oscillator', 'SiGe BiCMOS'],
    topics: ['6g', 'terahertz'],
  },
  'esscirc16-doubler': {
    slug: 'terahertz-frequency-doubler',
    plain: 'Chips that double a frequency to reach the terahertz band. One of them is designed for 430 to 510 GHz, another works around 220 to 275 GHz.',
    keywords: ['frequency doubler', 'terahertz source', 'frequency multiplier', '480 GHz', 'SiGe', 'CMOS'],
    topics: ['frequency-multiplier', 'terahertz'],
  },
  'isscc15-tx': {
    slug: '320-ghz-phase-locked-transmitter',
    plain: 'The first report of our 320 GHz transmitter chip for terahertz imaging, with 3.3 mW of radiated power and a phase-locked loop on the chip.',
    keywords: ['terahertz transmitter', '320 GHz', 'terahertz imaging', 'phase-locked loop', 'ISSCC'],
    topics: ['terahertz', 'terahertz-imaging'],
  },
  'ict11-loc': {
    slug: 'acoustic-source-localization',
    plain: 'Locates several wideband sound sources from the delay and the weakening of the sound, without knowing in advance how the sound fades with distance.',
    keywords: ['acoustic source localization', 'sound localization', 'sensor network', 'time delay estimation'],
    topics: ['sensors'],
  },
};

/** What the public record (DOI registry) says: DOI, the authors' full names, and their own abstract. */
interface PaperRecord {
  doi: string;
  authors: string[];
  abstract?: string;
}

export interface Paper extends PaperNote, PaperRecord {
  id: string;
  publication: Publication;
}

const recordOf: Record<string, PaperRecord> = records;

export const papers: Paper[] = publications.flatMap((publication) => {
  const { id } = publication;
  if (!id || !(id in NOTES)) return [];
  if (!(id in recordOf)) throw new Error(`Paper "${id}" has a note but no record; add its DOI and authors to src/data/paperRecords.json.`);
  return [{ id, publication, ...NOTES[id], ...recordOf[id] }];
});

export const paperPath = (slug: string) => `/publications/${slug}/`;
export const findPaper = (slug: string) => papers.find((p) => p.slug === slug);
export const paperOf = (publication: Publication) => papers.find((p) => p.id === publication.id);
export const papersOn = (topic: TopicSlug) => papers.filter((p) => p.topics.includes(topic));

/** BibTeX entry of a paper. */
export function bibtex({ id, authors, doi, publication: { title, venue, year, type } }: Paper): string {
  const kind = type === 'journal' ? 'article' : type === 'conference' ? 'inproceedings' : 'misc';
  const where = type === 'journal' ? 'journal' : type === 'conference' ? 'booktitle' : 'howpublished';
  // pdfLaTeX has no Greek letters in text, and & % # _ mean something else to it.
  const plain = (text: string) => text.replace(/[&%#_]/g, '\\$&').replace(/[\u03bc\u00b5]/g, '{\\textmu}');
  const fields = [`title = {{${plain(title)}}}`, `author = {${authors.join(' and ')}}`, `${where} = {${plain(venue)}}`, `year = {${year}}`, `doi = {${doi}}`];
  return `@${kind}{${id},\n  ${fields.join(',\n  ')}\n}`;
}
