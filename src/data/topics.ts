import type { ToolSlug } from '@/app/rf-toolbox/tools';

interface TopicEntry {
  slug: string;
  /** The word people search for. */
  name: string;
  question: string;
  /** The answer, for a reader who has never heard the word. */
  answer: string;
  /** What the lab has done on it. Numbers are from the papers. */
  ours: string;
  chips: string[];
  tools: ToolSlug[];
}

export const TOPICS = [
  {
    slug: 'mm-wave-radar',
    name: 'mm-Wave Radar',
    question: 'What is a mm-wave radar?',
    answer: 'A radar sends out a radio wave and listens for the echo. The delay gives the distance, and the change in frequency gives the speed. At millimeter waves, from 30 to 300 GHz, a complete radar fits on a chip a few millimeters wide, and a wide frequency sweep separates objects that are centimeters apart.',
    ours: 'Our CMOS radar chips work at 25 and 75 GHz, from 49 to 63 GHz, and at 76 GHz. They tell directions 5.1° apart, separate objects 1.4 cm apart, and follow distance to 50 µm.',
    chips: ['dual-band-mimo-radar', '49-63-ghz-fmcw-radar', 'doppler-pmcw-radar', 'monostatic-50-60-ghz-radar'],
    tools: ['laptop-radar', 'fmcw-radar', 'radar-range', 'doppler-shift', 'receiver-sensitivity'],
  },
  {
    slug: 'terahertz',
    name: 'Terahertz Chips',
    question: 'What are terahertz waves?',
    answer: 'Terahertz waves lie between microwaves and infrared light, from about 0.3 to 3 THz. They pass through paper, plastic and clothing, and many molecules absorb them at frequencies of their own. Most silicon transistors stop amplifying near the start of this range, so a chip builds the signal from harmonics.',
    ours: 'Our SiGe chips radiate 3.3 mW at 320 GHz and reach 920 to 944 GHz, close to 1 THz.',
    chips: ['320-ghz-transmitter', '480-ghz-doubler', '920-ghz-quadrupler', '174-232-ghz-vco'],
    tools: ['waveguide', 'frequency-bands', 'skin-depth'],
  },
  {
    slug: 'vco',
    name: 'Voltage-Controlled Oscillators (VCO)',
    question: 'What is a VCO?',
    answer: 'A voltage-controlled oscillator makes the carrier wave of a radio or a radar, and a control voltage sets its frequency. A good one is pure, which engineers call low phase noise. It also tunes over a wide range and uses little power, and gaining one of these usually costs another.',
    ours: 'Our oscillators cover 3.1 GHz to 232 GHz. One runs on 495 µW, another turns 19.4% of its supply power into an 88 GHz signal, and a third tunes from 174 to 232 GHz.',
    chips: ['class-d-vco', '76-82-ghz-vco', '88-ghz-oscillator', '174-232-ghz-vco'],
    tools: ['phase-noise-jitter', 'pll-loop-filter'],
  },
  {
    slug: 'power-amplifier',
    name: 'mm-Wave Power Amplifiers',
    question: 'What does a power amplifier do?',
    answer: 'The power amplifier is the last stage before the antenna. It decides how far a radio link or a radar reaches. Above 100 GHz each transistor gives little gain and little power, so designers chain several stages for gain, add the power of several amplifiers side by side, and fight for every decibel.',
    ours: 'Our D-band amplifier in 65 nm CMOS delivers up to 19 dBm, at 120 GHz.',
    chips: ['110-142-ghz-power-amplifier'],
    tools: ['linearity', 'power-converter', 'cascade-builder'],
  },
  {
    slug: 'frequency-multiplier',
    name: 'Frequency Multipliers',
    question: 'What is a frequency multiplier?',
    answer: 'A frequency multiplier takes a signal and gives out a harmonic of it: twice, three or four times the frequency. It reaches frequencies at which a transistor can no longer oscillate or amplify by itself, which makes it a standard way to a terahertz source.',
    ours: 'Our doubler, designed for 430 to 510 GHz, gives −8.2 dBm near 480 GHz, and our quadrupler reaches 920 to 944 GHz. A transistor of atomically thin MoTe₂ made harmonics up to the eighth.',
    chips: ['480-ghz-doubler', '920-ghz-quadrupler'],
    tools: ['power-converter', 'frequency-bands'],
  },
  {
    slug: 'antenna',
    name: 'mm-Wave Antennas',
    question: 'Why are mm-wave antennas special?',
    answer: 'An antenna shrinks with the wavelength, so at 100 GHz a patch is smaller than a millimeter. It can sit on the circuit board right next to the chip, or many can form an array that steers its beam. The hard parts are bandwidth, losses, and the connection between chip and board.',
    ours: 'We have built antennas from 28 to 147 GHz: patches on flexible circuit boards, and leaky-wave antennas that steer their beam with frequency or with a voltage.',
    chips: [],
    tools: ['patch-antenna', 'phased-array', 'microstrip', 'coplanar-waveguide'],
  },
  {
    slug: 'ai-circuit-design',
    name: 'AI for Circuit Design',
    question: 'Can AI design a chip?',
    answer: 'Parts of one, already. An analog or RF circuit is usually tuned by an expert through thousands of simulations. A trained model can predict the performance at once, suggest component values, choose a circuit, and draw a layout, and simulation then checks the result.',
    ours: 'With partners we published FALCON at NeurIPS, a method that goes from a specification to a circuit with its layout in mind, the AICircuit dataset, and tools that turn RF netlists into layouts.',
    chips: [],
    tools: ['cascade-builder', 'l-match', 's-parameter-viewer'],
  },
  {
    slug: '6g',
    name: '6G and Sub-THz Links',
    question: 'Why does 6G look above 100 GHz?',
    answer: 'Data rate grows with bandwidth, and wide free bands are found above 100 GHz. The price is short range: the waves spread fast, water vapour absorbs some of them, and chips produce little power there. Links need strong amplifiers, narrow beams and receivers that save power.',
    ours: 'We work on the parts of such a link: power amplifiers for 110 to 142 GHz, antennas on flexible boards, and receivers with converters of only one bit.',
    chips: ['110-142-ghz-power-amplifier', '320-ghz-transmitter'],
    tools: ['radar-range', 'phased-array', 'thermal-noise'],
  },
  {
    slug: 'terahertz-imaging',
    name: 'Terahertz Imaging',
    question: 'What can a terahertz camera see?',
    answer: 'Terahertz waves go through packaging and clothing and are not ionizing like X-rays. Their wavelength is below a millimeter, so the pictures show fine detail. A chip that sends and receives them can make such a camera small.',
    ours: 'Our 320 GHz transmitter with sixteen radiators was built for terahertz imaging. We have also reviewed imaging radars at 170 and 220 GHz.',
    chips: ['320-ghz-transmitter'],
    tools: ['frequency-bands', 'fmcw-radar'],
  },
  {
    slug: 'new-transistors',
    name: 'New Transistors: 2D Materials and Spin',
    question: 'What comes after the silicon transistor?',
    answer: 'An ordinary transistor needs at least 60 mV to change its current tenfold at room temperature, and that limits how low its supply voltage can go. Tunnel transistors can go below it. Materials a few atoms thick and devices that compute with magnetism are other ways beyond the silicon transistor.',
    ours: 'We have simulated a tunnel transistor of single-layer PtSSe that switches at 19 mV per decade, measured gigahertz mixing in MoTe₂ transistors, and designed a pattern recognizer from spin logic.',
    chips: [],
    tools: [],
  },
  {
    slug: 'sensors',
    name: 'Sensors and Localization',
    question: 'How does a sensor find or feel something by radio?',
    answer: 'A sensor can turn what it measures straight into the frequency of a radio signal, so it needs no converter or processor. Several sensors together can also find where a signal comes from, by comparing when it arrives and how strong it is.',
    ours: 'Our flexible force sensor sends its reading at 3 to 5 GHz and resolves 0.1 N. Earlier work located sound and radio sources with sensor networks.',
    chips: ['mems-pnt-tia'],
    tools: ['doppler-shift', 'thermal-noise'],
  },
] as const satisfies readonly TopicEntry[];

export type TopicSlug = (typeof TOPICS)[number]['slug'];
export type Topic = Omit<TopicEntry, 'slug'> & { slug: TopicSlug };

export const topicPath = (slug: TopicSlug) => `/topics/${slug}/`;
export const findTopic = (slug: string): Topic | undefined => TOPICS.find((t) => t.slug === slug);
