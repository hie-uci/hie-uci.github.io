/** Rows of public/data/paper-sky.json, which holds everybody else's papers; the lab's own are the works below. */
export const SKY_PAPERS = 7753;

/** One of the lab's chips on the paper sky: `when` in years (2017.1 is early 2017), at the frequency where it works. */
export interface SkyWork {
  /** Publication id of its first report. */
  paper: string;
  when: number;
  ghz: number;
  label: string;
  /** Index in SKY_KINDS. */
  kind: number;
  /** Named on the picture itself, not only under the pointer. */
  named?: boolean;
}

export const SKY_WORKS: SkyWork[] = [
  { paper: 'mwcl15-neg-l', when: 2015.1, ghz: 6, label: 'Negative inductor', kind: 0 },
  { paper: 'isscc15-tx', when: 2015.15, ghz: 317, label: '0.32 THz transmitter', kind: 3, named: true },
  { paper: 'esscirc16-doubler', when: 2016.7, ghz: 480, label: '0.48 THz doubler', kind: 2 },
  { paper: 'jssc17-quadrupler', when: 2017.1, ghz: 920, label: '0.92 THz source', kind: 2, named: true },
  { paper: 'sscl18-osc', when: 2018.8, ghz: 88, label: '88 GHz oscillator', kind: 2 },
  { paper: 'rfic22-vco', when: 2022.45, ghz: 79, label: '76–82 GHz oscillator', kind: 2 },
  { paper: 'esscirc23-fmcw', when: 2023.7, ghz: 55.6, label: '49–63 GHz radar', kind: 1 },
  { paper: 'tcas2-24-class-d', when: 2024.4, ghz: 3.8, label: '3.1–4.7 GHz oscillator', kind: 2 },
  { paper: 'jssc25-vco', when: 2025, ghz: 201, label: '174–232 GHz oscillator', kind: 2, named: true },
  { paper: 'rww26-pa', when: 2026.05, ghz: 125, label: '110–142 GHz power amplifier', kind: 3 },
  { paper: 'tmtt26-mimo', when: 2026.3, ghz: 25, label: '25/75 GHz radar', kind: 1 },
  { paper: 'tmtt26-mimo', when: 2026.3, ghz: 75, label: '25/75 GHz radar', kind: 1 },
  { paper: 'rfic26-pmcw', when: 2026.45, ghz: 76, label: '76 GHz radar', kind: 1 },
];

/** The lines that standards and industries drew: frequency, name, and about when each takes off. */
export const SKY_LINES = [
  { ghz: 2.4, name: 'Wi-Fi, Bluetooth', from: 2003 },
  { ghz: 5.5, name: 'Wi-Fi', from: 2004 },
  { ghz: 28, name: '5G', from: 2016.4 },
  { ghz: 60, name: 'Links, radar', from: 2005, shift: 7 },
  { ghz: 77, name: 'Car radar', from: 2006, shift: -7 },
  { ghz: 140, name: '6G research', from: 2021 },
  { ghz: 300, name: 'THz links', from: 2012 },
] as const;

/** Kinds of circuit a title names; the third column of the data file counts in this order. */
export const SKY_KINDS = ['', 'Radar', 'Oscillators, multipliers', 'Transmitters, amplifiers', 'Receivers'] as const;

/** A row of public/data/paper-sky.json: year with a random place within it, GHz as in the title, kind, venue, title. Sorted by year. */
export type SkyPaper = [year: number, ghz: number, kind: number, venue: string, title: string];
