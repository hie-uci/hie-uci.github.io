import type { FilmId } from './films';

/** The Home page's line drawings that show a chip in use; see components/chips/ChipInUse. */
export type ChipUse = 'vitalSigns' | 'thzImaging' | 'vcoSpectrum' | 'subThzLink' | 'thzSpectroscopy' | 'robotSafety' | 'bridgeMonitoring' | 'antennaPattern';

export interface ChipSpec {
  label: string;
  value: string;
  /** Conditions of the measurement. */
  note?: string;
}

/** A block on the die: its box in percent of the photo, from the top left. */
export interface ChipBlock {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string;
}

export interface Chip {
  slug: string;
  name: string;
  process: string;
  frequency: string;
  dieSize?: string;
  category: string;
  image: string;
  width: number;
  height: number;
  summary: string[];
  /** Measured results as printed in `papers`; empty for a chip without a paper. */
  specs: ChipSpec[];
  blocks: ChipBlock[];
  /** Publication ids; see getPublication. */
  papers: string[];
  uses: ChipUse[];
  film?: FilmId;
  /** A figure of the paper rebuilt as an experiment, shown on the chip's page. */
  experiment?: 'ghostTargets';
}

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
      'One chip carries two radars: a 76 GHz phase-modulated radar measures absolute distance, and a 2–3 GHz continuous-wave Doppler radar refines it to tens of micrometres.',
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
      { label: 'PMCW receiver', x: 10.5, y: 48.5, w: 29.8, h: 18.2, text: 'Two-stage low-noise amplifier with transformer matching, a passive mixer and a transimpedance amplifier.' },
      { label: 'PMCW transmitter', x: 63.3, y: 48.5, w: 26.7, h: 18.0, text: 'A balanced phase modulator driven by the code generator, then a two-stage power amplifier.' },
      { label: 'Tripler, receive side', x: 40.8, y: 39.2, w: 11.3, h: 35.7, text: 'Multiplies the oscillator signal by three to reach 76 GHz, with a trap for the second harmonic.' },
      { label: 'Tripler, transmit side', x: 52.2, y: 39.2, w: 11.0, h: 35.7, text: 'The same tripler for the transmitter.' },
      { label: 'Oscillator buffer', x: 46.9, y: 75.1, w: 8.8, h: 13.5, text: 'Amplifies the external oscillator signal that feeds both triplers.' },
      { label: 'Doppler receiver', x: 25.2, y: 17.0, w: 27.7, h: 14.2, text: 'Limiting amplifiers drive a quadrature phase demodulator for the Doppler radar.' },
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
      { label: 'Oscillators and PLL', x: 48.2, y: 17.8, w: 19.7, h: 76.8, text: 'Two dual-core oscillators, locked by a reference PLL and a mixing PLL.' },
      { label: 'Transmitter 1', x: 69.6, y: 31.5, w: 21.8, h: 16.1, text: 'Frequency doubler and two-stage power amplifier.' },
      { label: 'Transmitter 2', x: 69.6, y: 70.0, w: 21.8, h: 16.1, text: 'The same transmitter for the second channel.' },
      { label: 'Receiver 1', x: 17.3, y: 31.5, w: 30.1, h: 16.1, text: 'Three-stage low-noise amplifier and passive mixer.' },
      { label: 'Receiver 2', x: 17.8, y: 70.8, w: 30.0, h: 16.4, text: 'The same receiver for the second channel.' },
      { label: 'Bond matching', x: 10.1, y: 32.7, w: 6.4, h: 16.4, text: 'On-chip matching that absorbs the bond wire to the antenna board.' },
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
      { label: 'Fundamental transmitter', x: 46.5, y: 37.3, w: 49.3, h: 20.4, text: '23–27 GHz, two-stage differential power amplifier.' },
      { label: 'Fundamental receiver', x: 1.8, y: 37.3, w: 26.2, h: 32.1, text: '23–27 GHz, cascode low-noise amplifier.' },
      { label: 'Third-harmonic transmitter', x: 46.5, y: 12.9, w: 49.3, h: 23.8, text: '69–81 GHz: driver, tripler and five-stage power amplifier.' },
      { label: 'Third-harmonic receiver', x: 1.8, y: 12.9, w: 30.7, h: 23.8, text: '69–81 GHz: low-noise amplifier and mixer, with its own tripler.' },
      { label: 'Oscillator chain', x: 51.5, y: 58.0, w: 34.8, h: 30.1, text: 'Turns a 5.75–6.75 GHz reference chirp into the 23–27 GHz signal.' },
      { label: 'Phase shifter', x: 32.3, y: 58.0, w: 14.2, h: 8.3, text: 'Sets the phase of the high band on its own.' },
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
      { label: 'Polyphase filter and doubler', x: 3.6, y: 36.6, w: 40.1, h: 36.3 },
      { label: 'Power amplifier', x: 45.4, y: 22.5, w: 35.9, h: 29.2 },
      { label: 'Low-noise amplifier and mixer', x: 46.0, y: 54.7, w: 35.9, h: 32.7 },
      { label: 'Circulator', x: 81.9, y: 18.5, w: 6.5, h: 34.3 },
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
      'A three-stage amplifier that delivers up to 19 dBm above 100 GHz in standard CMOS.',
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
    blocks: [],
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
    image: '/images/chips/die/76-82-ghz-vco.png',
    width: 616,
    height: 547,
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
      { label: 'Oscillator', x: 19.5, y: 16.5, w: 30.5, h: 28.5, text: 'A cross-coupled pair with transmission-line feedback and varactor resonators, delivering the second harmonic.' },
      { label: 'Class-D VCO', x: 9, y: 51, w: 82, h: 43, text: 'A separate circuit on the same die: the 3.1–4.7 GHz class-D VCO.' },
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
      { label: 'Tank inductor', x: 32.9, y: 20.3, w: 20.4, h: 38.2, text: '2.05 nH; together with the varactors it sets the frequency.' },
      { label: 'Varactor bank', x: 55.8, y: 29.3, w: 13.9, h: 18.2, text: 'Floating and single-ended varactors in a chosen ratio, to shape the waveform and lower phase noise.' },
      { label: 'Transistor pair', x: 70.0, y: 36.0, w: 2.8, h: 5.6, text: 'The cross-coupled pair that keeps the oscillation going.' },
      { label: 'RF choke', x: 21.9, y: 3.7, w: 58.9, h: 73.9, text: 'Designed together with the inductor to present a high impedance to the floating capacitors.' },
      { label: 'Output pads', x: 17.6, y: 77.5, w: 64.7, h: 16.6, text: 'Probe pads for the differential output.' },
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
      { label: 'Harmonic-assisted base network', x: 44.6, y: 37.2, w: 25.9, h: 19.3, text: 'Varactors along the base line give the fundamental and the second harmonic different paths.' },
      { label: 'Emitter line', x: 18.1, y: 57.0, w: 55.1, h: 11.7, text: 'Carries the bias current and helps reach the wide tuning range.' },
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
      'Bias and line lengths are chosen for the most power at the fundamental, which gives 7.5 dBm at 19.4 % efficiency.',
    ],
    specs: [
      { label: 'Frequency', value: '87.5–88.5 GHz', note: 'tuned by bias' },
      { label: 'Output power', value: '7.5 dBm', note: 'peak' },
      { label: 'DC-to-RF efficiency', value: '19.4 %', note: 'peak' },
      { label: 'Phase noise', value: '−106.9 dBc/Hz', note: 'at 1 MHz offset' },
      { label: 'Figure of merit', value: '191 dBc/Hz', note: 'at 1 MHz offset' },
    ],
    blocks: [],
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
      { label: 'Radiators', x: 6.1, y: 3.0, w: 55.9, h: 65.3, text: 'A 4 × 4 array of harmonic oscillators that radiate and combine their power in free space.' },
      { label: 'Oscillators and buffers', x: 64.0, y: 5.0, w: 31.6, h: 65.3, text: 'Four coupled 80 GHz oscillators drive four 160 GHz buffers, which lock the radiators.' },
      { label: 'Phase-locked loop', x: 6.3, y: 71.5, w: 89.3, h: 21.4, text: 'The divider chain and the remaining circuits of the loop.' },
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
      { label: 'Input pad', x: 5.6, y: 46.1, w: 8.1, h: 6.7, text: 'Takes the drive signal, 230–240 GHz in the measurement.' },
      { label: 'Balun', x: 24.0, y: 45.0, w: 28.1, h: 9.3, text: 'Splits the input into the two opposite phases the differential pair needs.' },
      { label: 'Output pad', x: 87.1, y: 47.1, w: 8.1, h: 6.7, text: 'Its capacitance is part of the output match.' },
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
      { label: 'Input and balun', x: 2.2, y: 41.4, w: 44.1, h: 18.2, text: 'Converts the input near 232 GHz to differential form.' },
      { label: 'Output network', x: 63.7, y: 27.9, w: 10.8, h: 44.8, text: 'Matches the fourth harmonic and keeps the second away from the antenna.' },
      { label: 'Patch antennas', x: 76.0, y: 29.3, w: 23.3, h: 42.3, text: 'Two patches radiate upward from the top of the chip.' },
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
    blocks: [],
    papers: ['mwcl15-neg-l'],
    uses: [],
  },
];
