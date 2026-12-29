import type { FilmId } from './films';

/** The Home page's line drawings that show a chip in use; see components/chips/ChipInUse. */
export type ChipUse = 'vitalSigns' | 'thzImaging' | 'vcoSpectrum' | 'subThzLink' | 'thzSpectroscopy' | 'robotSafety' | 'bridgeMonitoring' | 'antennaPattern';

export interface ChipSpec {
  label: string;
  value: string;
  /** Conditions of the measurement. */
  note?: string;
}

/** A block on the die: its box in percent of the photo of the die, from the top left. */
export interface ChipBlock {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Address and size in px. */
type DiePhoto = Pick<Chip, 'image' | 'width' | 'height'>;

export interface Chip {
  slug: string;
  name: string;
  process: string;
  frequency: string;
  dieSize?: string;
  category: string;
  /** The photo for every list: this circuit alone. */
  image: string;
  width: number;
  height: number;
  /** The photo of the whole die, where another circuit shares it. The chip's own page explains the whole die. */
  wholeDie?: DiePhoto;
  summary: string[];
  /** Measured results as printed in `papers`; empty for a chip without a paper. */
  specs: ChipSpec[];
  /** The larger parts of its tour, named on the fingertip: same names and boxes as in chipTours.ts, compared by a test. */
  blocks: ChipBlock[];
  /** Publication ids; see getPublication. */
  papers: string[];
  uses: ChipUse[];
  film?: FilmId;
  /** A figure of the paper rebuilt as an experiment, shown on the chip's page. */
  experiment?: 'ghostTargets';
}

/** The photo that `blocks` and the boxes of the tour are measured on. */
export const diePhotoOf = (chip: Chip): DiePhoto => chip.wholeDie ?? chip;

/**
 * Every fabricated chip, in gallery order. Numbers and block functions come from the papers named in
 * `papers`; simulated or contradictory values are left out. Photos: public/images/chips/die.
 */
export const chips: Chip[] = [
  {
    slug: 'doppler-pmcw-radar',
    name: 'Doppler-Assisted PMCW Radar',
    process: '65 nm CMOS',
    frequency: '76 GHz',
    dieSize: '1.55 mm × 1 mm',
    category: 'Radar Systems',
    image: '/images/chips/die/doppler-pmcw-radar.png',
    width: 2061,
    height: 1325,
    summary: [
      'One chip carries two radars: a 76 GHz phase-modulated radar measures absolute distance, and a 2–3 GHz continuous-wave Doppler radar refines it to tens of micrometers.',
      'Both run from a shared clock, so their results combine into one range.',
    ],
    specs: [
      { label: 'PMCW carrier', value: '76 GHz', note: 'with a 2–3 GHz Doppler carrier' },
      { label: 'Peak output power', value: '11 dBm', note: 'on wafer' },
      { label: 'Bit rate', value: 'up to 3 Gb/s' },
      { label: 'Range accuracy', value: '50 µm', note: 'Doppler refinement, object on a moving stage' },
      { label: 'PMCW range error', value: '0.71 cm rms', note: 'over the air at 3 Gb/s' },
      { label: 'Power consumption', value: '329.7 mW' },
    ],
    blocks: [
      { label: 'Oscillator buffer', x: 46.34, y: 75.47, w: 8.35, h: 15.02 },
      { label: 'Oscillator buffer', x: 51.53, y: 56.45, w: 1.7, h: 18.94 },
      { label: 'Transmit tripler', x: 53.42, y: 40.6, w: 9.8, h: 33.28 },
      { label: 'Code generator', x: 67.7, y: 33, w: 3.1, h: 13.5 },
      { label: '76 GHz transmitter', x: 63.9, y: 50.34, w: 25.42, h: 15.17 },
      { label: '76 GHz receiver', x: 11.26, y: 49.89, w: 28.92, h: 15.25 },
      { label: 'Receive tripler', x: 41.53, y: 40.6, w: 9.9, h: 33.28 },
      { label: 'Doppler receiver', x: 25.4, y: 17.4, w: 30.5, h: 13.3 },
    ],
    papers: ['rfic26-pmcw'],
    uses: [],
    film: 'pmcw',
  },
  {
    slug: '49-63-ghz-fmcw-radar',
    name: '49–63 GHz FMCW Radar',
    process: '22 nm FD-SOI CMOS',
    frequency: '49–63 GHz',
    dieSize: '3 mm × 1.5 mm',
    category: 'Radar Systems',
    image: '/images/chips/die/49-63-ghz-fmcw-radar.png',
    width: 807,
    height: 410,
    summary: [
      'A two-channel radar transceiver that covers 49–63 GHz by splitting the band into two sub-chirps.',
      'A reference PLL and a low-power mixing PLL keep the two locked, so the received signals combine into one finer range measurement.',
    ],
    specs: [
      { label: 'Bands', value: '49–56 and 56–63 GHz', note: 'two transmitters, two receivers' },
      { label: 'Chirp bandwidth', value: '14 GHz', note: '10 GHz when phase-locked' },
      { label: 'Range resolution', value: '14 mm', note: 'both bands combined, target at 50 cm' },
      { label: 'Phase noise', value: '−101.09 dBc/Hz', note: 'at 1 MHz offset, 56.01 GHz, phase-locked' },
      { label: 'Peak EIRP', value: '9 dBm', note: 'with series-fed patch antennas on the board' },
      { label: 'Power consumption', value: '400 mW', note: 'whole transceiver' },
    ],
    blocks: [
      { label: 'Oscillators', x: 54.2, y: 31.7, w: 13.6, h: 17.1 },
      { label: 'Oscillators', x: 54.9, y: 70.9, w: 12.5, h: 15.5 },
      { label: 'Oscillators', x: 54.2, y: 31.7, w: 13.6, h: 17.1 },
      { label: 'Oscillators', x: 54.9, y: 70.9, w: 12.5, h: 15.5 },
      { label: 'Frequency doublers', x: 49.7, y: 35.4, w: 2.6, h: 9.9 },
      { label: 'Frequency doublers', x: 69.9, y: 35.4, w: 2.6, h: 9.8 },
      { label: 'Frequency doublers', x: 50.1, y: 73.8, w: 2.6, h: 10.1 },
      { label: 'Frequency doublers', x: 69.8, y: 73.5, w: 2.4, h: 10.4 },
      { label: 'Transmitter 1', x: 73.1, y: 36.9, w: 18, h: 7.2 },
      { label: 'Transmitter 2', x: 73.3, y: 75.1, w: 17.8, h: 7.1 },
      { label: 'Receiver 1', x: 10.3, y: 38.6, w: 7.6, h: 11.6 },
      { label: 'Receiver 1', x: 17.9, y: 34.1, w: 30.5, h: 13.1 },
      { label: 'Receiver 2', x: 10.3, y: 77, w: 8.8, h: 9.6 },
      { label: 'Receiver 2', x: 19.1, y: 72.7, w: 29.8, h: 12.1 },
    ],
    papers: ['jssc25-fmcw', 'esscirc23-fmcw'],
    uses: ['vitalSigns', 'antennaPattern', 'bridgeMonitoring'],
    film: 'module',
  },
  {
    slug: 'dual-band-mimo-radar',
    name: '23–27 and 69–81 GHz MIMO FMCW Radar',
    process: '65 nm CMOS',
    frequency: '23–27 and 69–81 GHz',
    dieSize: '2 mm × 1.55 mm',
    category: 'Radar Systems',
    image: '/images/chips/die/dual-band-mimo-radar.png',
    width: 2130,
    height: 1570,
    summary: [
      'A radar chip that works at 23–27 GHz and, at the same time, at its third harmonic, 69–81 GHz.',
      'Two chips on a board with unevenly spaced antennas, both bands and phase dithering resolve angles of 5.1° without adding antennas.',
    ],
    specs: [
      { label: 'Angular resolution', value: '5.1°', note: 'two chips, both bands combined, with phase dithering' },
      { label: 'Range resolution', value: '1.6 cm', note: 'two targets, over the air' },
      { label: 'Output power', value: '10.1 and 8.1 dBm', note: 'low and high band, peak' },
      { label: 'Receiver noise figure', value: '10.7 and 19.4 dB', note: 'low and high band' },
      { label: 'Power consumption', value: '972 mW', note: 'two-chip radar, one chip transmitting' },
    ],
    blocks: [
      { label: 'Chirp input and doublers', x: 52.8, y: 58.6, w: 13.7, h: 26.3 },
      { label: 'Chirp input and doublers', x: 69.2, y: 58.7, w: 9.3, h: 14.6 },
      { label: 'Chirp input and doublers', x: 67, y: 70.6, w: 5.7, h: 10.8 },
      { label: 'Chirp input and doublers', x: 76.3, y: 68.4, w: 9.8, h: 7.5 },
      { label: 'Chirp input and doublers', x: 75.7, y: 75.9, w: 10.4, h: 11.9 },
      { label: 'Low-band transmitter', x: 56.6, y: 38.2, w: 32.8, h: 19.2 },
      { label: 'Phase shifter', x: 34.3, y: 58.6, w: 10.3, h: 6.8 },
      { label: 'High-band transmitter', x: 47.4, y: 14.2, w: 43, h: 21.7 },
      { label: 'Low-band receiver', x: 10.5, y: 38.3, w: 15.9, h: 30.7 },
      { label: 'High-band receiver', x: 10.3, y: 14.2, w: 20.9, h: 21.8 },
    ],
    papers: ['tmtt26-mimo'],
    uses: ['robotSafety'],
    experiment: 'ghostTargets',
  },
  {
    slug: 'monostatic-50-60-ghz-radar',
    name: 'Monostatic 50–60 GHz FMCW Radar',
    process: '65 nm CMOS',
    frequency: '50–60 GHz',
    category: 'Radar Systems',
    image: '/images/chips/die/monostatic-50-60-ghz-radar.png',
    width: 537,
    height: 404,
    summary: [
      'A radar whose transmitter and receiver share one antenna, with a circulator on the die to separate the two directions.',
    ],
    specs: [],
    blocks: [
      { label: 'Polyphase filter and doubler', x: 9.4, y: 46.7, w: 32.3, h: 21.3 },
      { label: 'Splitter', x: 41.8, y: 49.2, w: 4.8, h: 14.7 },
      { label: 'Power amplifier', x: 46.7, y: 30.5, w: 33.4, h: 23.9 },
      { label: 'Circulator', x: 82.1, y: 18.6, w: 8, h: 29.9 },
      { label: 'Circulator', x: 80.2, y: 37.3, w: 1.9, h: 29.3 },
      { label: 'Receiver', x: 46.7, y: 54.5, w: 32.6, h: 31 },
    ],
    papers: [],
    uses: [],
  },
  {
    slug: '110-142-ghz-power-amplifier',
    name: '110–142 GHz Power Amplifier',
    process: '65 nm CMOS',
    frequency: '110–142 GHz',
    category: 'Power Generation & PA',
    image: '/images/chips/die/110-142-ghz-power-amplifier.png',
    width: 620,
    height: 507,
    summary: [
      'A three-stage power amplifier that delivers up to 19 dBm above 100 GHz in standard CMOS.',
      'A third transistor in the output stage reuses the supply current for more gain and power, and a slotline combiner joins four differential paths.',
    ],
    specs: [
      { label: 'Saturated output power', value: '19 dBm', note: 'peak, at 120 GHz' },
      { label: '3 dB bandwidth', value: '26.5 GHz', note: '116.3–142.8 GHz, as revised in the authors’ errata' },
      { label: 'Small-signal gain', value: '14.9 dB', note: 'as revised in the errata' },
      { label: 'Output P1dB', value: '13.7 dBm' },
      { label: 'Peak efficiency (PAE)', value: '5.3 %', note: 'at 120 GHz' },
      { label: 'Modulation', value: 'up to 1024-QAM', note: 'without pre-distortion' },
    ],
    blocks: [
      { label: 'Four-way splitter', x: 12.1, y: 26.8, w: 11.8, h: 40.7 },
      { label: 'Four equal rows', x: 23.9, y: 29.9, w: 45.4, h: 34.6 },
      { label: 'Driver stages', x: 24.1, y: 29.9, w: 10.7, h: 34.6 },
      { label: 'Driver stages', x: 40, y: 29.9, w: 7.3, h: 34.6 },
      { label: 'Output stage', x: 52.7, y: 29.9, w: 16.6, h: 34.6 },
      { label: 'Four-way combiner', x: 69.3, y: 23.5, w: 13.7, h: 47.9 },
    ],
    papers: ['jssc26-pa', 'rww26-pa'],
    uses: ['subThzLink'],
  },
  {
    slug: '76-82-ghz-vco',
    name: 'Low-Noise 76–82 GHz VCO',
    process: '65 nm CMOS',
    frequency: '76–82 GHz',
    dieSize: '0.5 mm × 0.5 mm with pads',
    category: 'VCOs & Oscillators',
    image: '/images/chips/die/76-82-ghz-vco-half.png',
    width: 616,
    height: 261,
    wholeDie: { image: '/images/chips/die/76-82-ghz-vco.png', width: 616, height: 547 },
    summary: [
      'A compact oscillator that delivers its second harmonic at 76–82 GHz.',
      'It shapes the voltage waveforms at the transistors to lower phase noise while still extracting useful harmonic power.',
    ],
    specs: [
      { label: 'Tuning range', value: '76.14–81.83 GHz', note: '7 %' },
      { label: 'Phase noise', value: '−109.8 dBc/Hz', note: 'at 1 MHz offset, 1.0 V supply' },
      { label: 'Figure of merit', value: '189.3 dBc/Hz', note: 'peak, at 1 MHz offset, 0.5 V supply' },
      { label: 'Output power', value: '−0.6 dBm', note: 'peak' },
      { label: 'DC-to-RF efficiency', value: '4.6 %', note: 'peak' },
    ],
    blocks: [
      { label: 'Transistor pair', x: 28.4, y: 22.2, w: 2.4, h: 4.2 },
      { label: 'Transistor pair', x: 28.4, y: 40, w: 2.4, h: 4.2 },
      { label: 'Feedback lines', x: 30.4, y: 24.7, w: 12.6, h: 3.9 },
      { label: 'Feedback lines', x: 41, y: 28.6, w: 3.5, h: 9.3 },
      { label: 'Feedback lines', x: 30.4, y: 37.9, w: 12.6, h: 3.9 },
      { label: 'Tuning capacitors', x: 25.5, y: 31.2, w: 12.2, h: 4.1 },
      { label: 'Tuning capacitors', x: 24.4, y: 19.8, w: 1.2, h: 7.4 },
      { label: 'Tuning capacitors', x: 25.6, y: 19.8, w: 14.2, h: 1.1 },
      { label: 'Tuning capacitors', x: 38.1, y: 31, w: 2.5, h: 4.3 },
      { label: 'Twin oscillators', x: 51.1, y: 17.8, w: 28.9, h: 28.4 },
      { label: 'Twin oscillators', x: 80, y: 31.4, w: 9.4, h: 3.7 },
      { label: 'Twin oscillators', x: 20, y: 17.8, w: 28.9, h: 28.4 },
      { label: 'Class-D oscillator', x: 21.6, y: 51.4, w: 59.1, h: 35.4 },
      { label: 'Class-D oscillator', x: 35, y: 86.8, w: 40.5, h: 3.4 },
    ],
    papers: ['tcas1-24-vco', 'rfic22-vco'],
    uses: [],
  },
  {
    slug: 'class-d-vco',
    name: '3.1–4.7 GHz Class-D VCO',
    process: '65 nm CMOS',
    frequency: '3.1–4.7 GHz',
    dieSize: 'core 0.60 mm × 0.36 mm',
    category: 'VCOs & Oscillators',
    image: '/images/chips/die/class-d-vco.png',
    width: 818,
    height: 410,
    summary: [
      'A class-D oscillator with a single band switch that runs on less than half a milliwatt.',
      'A choke around the tank holds the ratio of floating to single-ended capacitance, which lowers phase noise.',
    ],
    specs: [
      { label: 'Tuning range', value: '3.10–4.66 GHz', note: '40.2 %, both switch states' },
      { label: 'Power consumption', value: '495 µW', note: 'switch off' },
      { label: 'Phase noise', value: '−118.36 dBc/Hz', note: 'at 1 MHz offset' },
      { label: 'Figure of merit', value: '194.52 dBc/Hz', note: 'best, at 10 MHz offset' },
      { label: '1/f³ corner', value: 'about 50 kHz', note: 'lowest measured' },
    ],
    blocks: [
      { label: 'Oscillator coil', x: 33.2, y: 16.7, w: 20.4, h: 43.4 },
      { label: 'Oscillator coil', x: 53.6, y: 33.4, w: 1.4, h: 10.9 },
      { label: 'Varactor bank', x: 55, y: 29.3, w: 14.2, h: 18.2 },
      { label: 'Transistors and buffer', x: 69.6, y: 35.2, w: 1.9, h: 6.8 },
      { label: 'Transistors and buffer', x: 71.5, y: 32.9, w: 1.3, h: 11.3 },
      { label: 'Decoupling capacitors', x: 11.7, y: 6.9, w: 7.9, h: 49.9 },
      { label: 'Decoupling capacitors', x: 80.9, y: 21.2, w: 8.7, h: 16.4 },
      { label: 'Decoupling capacitors', x: 80.9, y: 59.4, w: 8.7, h: 16.7 },
    ],
    papers: ['tcas2-24-class-d'],
    uses: ['vcoSpectrum'],
    film: 'coil',
  },
  {
    slug: '174-232-ghz-vco',
    name: '174–232 GHz SiGe VCO',
    process: '55 nm SiGe BiCMOS',
    frequency: '174–232 GHz',
    dieSize: '0.62 mm × 0.46 mm',
    category: 'VCOs & Oscillators',
    image: '/images/chips/die/174-232-ghz-vco.png',
    width: 729,
    height: 547,
    summary: [
      'A sub-THz oscillator that tunes across 58 GHz.',
      'A tunable network at the transistor base treats the fundamental and the second harmonic differently, which raises output power and efficiency and evens out power across the band.',
    ],
    specs: [
      { label: 'Tuning range', value: '174–232 GHz', note: '28.6 %' },
      { label: 'Output power', value: '−0.4 dBm', note: 'peak' },
      { label: 'DC-to-RF efficiency', value: '2.9 %', note: 'peak' },
      { label: 'Power variation', value: '5.8 dB', note: 'across the tuning range' },
      { label: 'Power consumption', value: '28–81 mW', note: 'across the tuning range' },
    ],
    blocks: [
      { label: 'Transistor pair', x: 68.4, y: 38, w: 3.6, h: 6.2 },
      { label: 'Transistor pair', x: 68.4, y: 48.4, w: 3.6, h: 5.9 },
      { label: 'Harmonic-assisted network', x: 44.8, y: 36.2, w: 23.5, h: 20.9 },
      { label: 'Varactors', x: 68.4, y: 44.3, w: 3.6, h: 4 },
      { label: 'Varactors', x: 52.4, y: 44.6, w: 4.3, h: 4.4 },
      { label: 'Emitter lines', x: 18.1, y: 24.8, w: 51, h: 6.7 },
      { label: 'Emitter lines', x: 69.2, y: 27.3, w: 4.1, h: 10.6 },
      { label: 'Emitter lines', x: 18.1, y: 61.7, w: 51, h: 6.8 },
      { label: 'Emitter lines', x: 69.2, y: 54.4, w: 4.1, h: 11.6 },
      { label: 'Output combiner', x: 72.1, y: 38, w: 4.8, h: 16.3 },
      { label: 'Output combiner', x: 77, y: 42.8, w: 8.8, h: 7.3 },
    ],
    papers: ['jssc25-vco'],
    uses: [],
  },
  {
    slug: '88-ghz-oscillator',
    name: '88 GHz Efficient Oscillator',
    process: '130 nm SiGe BiCMOS',
    frequency: '88 GHz',
    dieSize: 'core 0.20 mm × 0.14 mm',
    category: 'VCOs & Oscillators',
    image: '/images/chips/die/88-ghz-oscillator.png',
    width: 694,
    height: 601,
    summary: [
      'Two coupled oscillator cores whose outputs combine at the fundamental frequency.',
      'Bias and line lengths are chosen for the most power at the fundamental, which gives up to 7.5 dBm and, at a lower supply voltage, up to 19.4 % efficiency.',
    ],
    specs: [
      { label: 'Frequency', value: '87.5–88.5 GHz', note: 'tuned by bias' },
      { label: 'Output power', value: '7.5 dBm', note: 'peak' },
      { label: 'DC-to-RF efficiency', value: '19.4 %', note: 'peak' },
      { label: 'Phase noise', value: '−106.9 dBc/Hz', note: 'at 1 MHz offset' },
      { label: 'Figure of merit', value: '191 dBc/Hz', note: 'at 1 MHz offset' },
    ],
    blocks: [
      { label: 'Two transistors', x: 16, y: 76.9, w: 11.4, h: 15.7 },
      { label: 'Two transistors', x: 76.4, y: 75, w: 10.4, h: 15.6 },
      { label: 'Feedback loops', x: 7.3, y: 73, w: 8.7, h: 24.9 },
      { label: 'Feedback loops', x: 86.8, y: 70.7, w: 9.4, h: 25.2 },
      { label: 'Power combiner', x: 15.5, y: 52, w: 72.1, h: 12.4 },
      { label: 'Power combiner', x: 40, y: 43.6, w: 23, h: 8.4 },
      { label: 'Power combiner', x: 16, y: 64.4, w: 6.7, h: 12.5 },
      { label: 'Power combiner', x: 80.9, y: 64.4, w: 5.9, h: 10.6 },
    ],
    papers: ['sscl18-osc'],
    uses: [],
  },
  {
    slug: '320-ghz-transmitter',
    name: '0.32 THz SiGe Transmitter',
    process: '130 nm SiGe BiCMOS',
    frequency: '0.32 THz',
    dieSize: '1.6 mm × 1.3 mm',
    category: 'Sub-THz & THz Sources',
    image: '/images/chips/die/320-ghz-transmitter.png',
    width: 709,
    height: 539,
    summary: [
      'Sixteen radiators on one chip add their power in free space, for terahertz imaging.',
      'An on-chip phase-locked loop holds them in step.',
    ],
    specs: [
      { label: 'Output frequency', value: '317 GHz' },
      { label: 'Radiated power', value: '3.3 mW (5.2 dBm)', note: 'with a silicon lens' },
      { label: 'EIRP', value: '22.5 dBm', note: 'with the lens; 13.9 dBm without' },
      { label: 'Directivity', value: '17.3 dBi', note: 'with the lens' },
      { label: 'Phase noise', value: '−79 dBc/Hz', note: 'at 1 MHz offset, loop locked' },
      { label: 'Power consumption', value: '610 mW' },
    ],
    blocks: [
      { label: 'Four linked oscillators', x: 78.42, y: 8.91, w: 15.94, h: 21.15 },
      { label: 'Four linked oscillators', x: 78.42, y: 30.24, w: 15.94, h: 16.27 },
      { label: 'Four linked oscillators', x: 78.42, y: 46.7, w: 15.94, h: 16.25 },
      { label: 'Four linked oscillators', x: 78.42, y: 63.14, w: 15.94, h: 7.18 },
      { label: 'Buffers and feed lines', x: 60.65, y: 8.91, w: 17.56, h: 16.33 },
      { label: 'Buffers and feed lines', x: 60.65, y: 25.42, w: 17.56, h: 16.26 },
      { label: 'Buffers and feed lines', x: 60.65, y: 41.87, w: 17.56, h: 16.26 },
      { label: 'Buffers and feed lines', x: 60.65, y: 58.32, w: 17.56, h: 12 },
      { label: 'One radiator up close', x: 46.49, y: 55.99, w: 13.75, h: 8.31 },
      { label: 'Sixteen radiators', x: 6.6, y: 6.46, w: 53.7, h: 8.33 },
      { label: 'Sixteen radiators', x: 6.6, y: 22.86, w: 53.7, h: 8.5 },
      { label: 'Sixteen radiators', x: 6.6, y: 39.37, w: 53.7, h: 8.42 },
      { label: 'Sixteen radiators', x: 6.6, y: 55.92, w: 53.7, h: 8.46 },
      { label: 'Coil of the first divider', x: 80.89, y: 70.69, w: 5.08, h: 6.12 },
      { label: 'Coil of the first divider', x: 76.3, y: 76.81, w: 14.81, h: 18.52 },
      { label: 'Dividers and phase detector', x: 65.73, y: 72.08, w: 14.32, h: 4.73 },
      { label: 'Dividers and phase detector', x: 65.73, y: 76.81, w: 10.58, h: 9.91 },
      { label: 'Loop filter', x: 7.69, y: 73.1, w: 57.83, h: 6.98 },
      { label: 'Loop filter', x: 51.2, y: 80.07, w: 14.32, h: 6.64 },
    ],
    papers: ['jssc15-tx', 'isscc15-tx'],
    uses: ['thzImaging'],
    film: 'sixteen',
  },
  {
    slug: '480-ghz-doubler',
    name: '0.48 THz Frequency Doubler',
    process: '130 nm SiGe BiCMOS',
    frequency: '0.48 THz',
    dieSize: '0.65 mm × 0.56 mm',
    category: 'Sub-THz & THz Sources',
    image: '/images/chips/die/480-ghz-doubler.png',
    width: 668,
    height: 534,
    summary: [
      'A frequency doubler that takes a signal near 240 GHz and delivers its second harmonic near 480 GHz.',
      'The matching networks come from a nonlinear model of the transistor.',
    ],
    specs: [
      { label: 'Output power', value: '−8.2 dBm', note: 'near 480 GHz, 8 dBm input, unsaturated' },
      { label: 'Conversion loss', value: '16.2 dB', note: 'at the same point' },
      { label: 'Output flatness', value: '0.8 dB', note: 'over the 20 GHz measured' },
      { label: 'Power consumption', value: '5.7 mW', note: 'maximum' },
    ],
    blocks: [
      { label: 'Input pad', x: 5.8, y: 46.2, w: 7.9, h: 6.4 },
      { label: 'Balun', x: 13.8, y: 46.9, w: 10.5, h: 5.2 },
      { label: 'Balun', x: 24.3, y: 45.6, w: 28, h: 8.8 },
      { label: 'Capacitors', x: 53, y: 41.5, w: 3.1, h: 5 },
      { label: 'Capacitors', x: 52.9, y: 53.6, w: 3.1, h: 5 },
      { label: 'Transistor pair', x: 59.3, y: 42.3, w: 2.8, h: 4.4 },
      { label: 'Transistor pair', x: 59.2, y: 53.4, w: 2.6, h: 4.9 },
      { label: 'Half ring and output line', x: 62.2, y: 42.3, w: 7.9, h: 16 },
      { label: 'Half ring and output line', x: 70.1, y: 48.5, w: 16.7, h: 3.8 },
      { label: 'Output pad', x: 87, y: 47.4, w: 7.9, h: 6.4 },
    ],
    papers: ['esscirc16-doubler'],
    uses: ['thzSpectroscopy'],
  },
  {
    slug: '920-ghz-quadrupler',
    name: '0.92 THz SiGe Quadrupler',
    process: '130 nm SiGe BiCMOS',
    frequency: '0.92 THz',
    dieSize: '0.67 mm × 0.56 mm',
    category: 'Sub-THz & THz Sources',
    image: '/images/chips/die/920-ghz-quadrupler.png',
    width: 652,
    height: 553,
    summary: [
      'A frequency quadrupler with antennas on the chip, radiating around 0.92 THz.',
      'A nonlinear model of the transistor, whose gain ends near 280 GHz, decides the networks around it so that the fourth harmonic comes out strongest.',
    ],
    specs: [
      { label: 'Output frequency', value: '0.920–0.944 THz', note: 'limited by the antenna bandwidth' },
      { label: 'Radiated power', value: '−17.3 dBm', note: 'peak, at 0.928 THz' },
      { label: 'Conversion loss', value: '25.3 dB', note: 'at the peak' },
      { label: 'Power consumption', value: '5.7 mW' },
    ],
    blocks: [
      { label: 'Input pad and balun', x: 6.1, y: 46.2, w: 43, h: 8.6 },
      { label: 'Decoupling capacitors', x: 49.2, y: 41.2, w: 4.3, h: 6.7 },
      { label: 'Decoupling capacitors', x: 49.2, y: 53.3, w: 4.3, h: 6.7 },
      { label: 'Quarter-wave open stubs', x: 20.5, y: 32.7, w: 34.3, h: 7.9 },
      { label: 'Quarter-wave open stubs', x: 20.5, y: 60.7, w: 34.3, h: 8 },
      { label: 'Quadrupler transistors', x: 54, y: 43.2, w: 3.2, h: 3.1 },
      { label: 'Quadrupler transistors', x: 54, y: 54.8, w: 3.2, h: 3.1 },
      { label: 'Output matching network', x: 57.3, y: 43.5, w: 6.9, h: 14.2 },
      { label: 'Output matching network', x: 64.2, y: 38.4, w: 13.9, h: 24.6 },
      { label: 'Patch antennas', x: 78.2, y: 34, w: 20.8, h: 33.8 },
    ],
    papers: ['jssc17-quadrupler'],
    uses: ['thzSpectroscopy'],
  },
  {
    slug: 'mems-pnt-tia',
    name: '4-Channel TIA for MEMS PNT',
    process: 'CMOS',
    frequency: 'Broadband',
    category: 'Analog & Special Circuits',
    image: '/images/chips/die/mems-pnt-tia.png',
    width: 731,
    height: 552,
    summary: [
      'A four-channel transimpedance amplifier for MEMS sensors used in positioning, navigation and timing.',
    ],
    specs: [],
    blocks: [],
    papers: [],
    uses: [],
  },
  {
    slug: 'negative-inductance',
    name: '0.1–6 GHz Negative-Inductance Circuit',
    process: '65 nm CMOS',
    frequency: '0.1–6 GHz',
    dieSize: '0.3 mm × 0.3 mm',
    category: 'Analog & Special Circuits',
    image: '/images/chips/die/negative-inductance.png',
    width: 553,
    height: 579,
    summary: [
      'A circuit that behaves like an inductor of −1 nH from 0.1 to 6 GHz.',
      'It uses a negative impedance converter, built in CMOS to save power.',
    ],
    specs: [
      { label: 'Inductance', value: '−1 nH', note: 'design value' },
      { label: 'Band', value: '0.1–6 GHz' },
      { label: 'Power consumption', value: '5 mW', note: '1.2 V supply' },
    ],
    blocks: [
      { label: 'Cross-coupled pair', x: 48.9, y: 86.5, w: 4, h: 2.3 },
      { label: 'Cross-coupled pair', x: 54, y: 86.5, w: 4.2, h: 2.3 },
      { label: 'Cross-coupled pair', x: 54.1, y: 89.8, w: 3.3, h: 2.2 },
      { label: 'Coil', x: 29.9, y: 20.2, w: 45.2, h: 41.6 },
      { label: 'Coil', x: 49, y: 61.8, w: 8.8, h: 20.2 },
      { label: 'Coil', x: 43.5, y: 61.8, w: 5.5, h: 4.2 },
      { label: 'Active loads', x: 50.7, y: 83, w: 5.9, h: 2.4 },
      { label: 'Current source', x: 45.1, y: 83.3, w: 5.5, h: 2.1 },
      { label: 'Current source', x: 43.9, y: 86.5, w: 4.9, h: 2.3 },
    ],
    papers: ['mwcl15-neg-l'],
    uses: [],
  },
];
