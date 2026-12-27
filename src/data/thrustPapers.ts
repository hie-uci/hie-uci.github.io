/** One paper named under a research thrust; `slug` is its page, /publications/<slug>/ (checked by papers.test.ts). */
export interface ThrustPaper {
  label: string;
  slug: string;
}

/**
 * The papers named under each thrust of the Research page, by the thrust's id. Kept apart from papers.ts,
 * because that page runs in the browser and papers.ts would bring every abstract with it.
 */
export const thrustPapers: Record<number, ThrustPaper[]> = {
  1: [
    { label: 'RFIC 2026', slug: '76-ghz-pmcw-radar' },
    { label: 'TMTT 2026', slug: 'dual-band-mimo-radar-25-75-ghz' },
    { label: 'JSSC 2025', slug: '60-ghz-fmcw-radar-49-63-ghz' },
    { label: 'TCAS-I 2024', slug: '76-82-ghz-vco' },
    { label: 'ESSCIRC 2023', slug: '60-ghz-fmcw-radar-transceiver' },
    { label: 'RFIC 2022', slug: '77-ghz-vco-super-harmonic' },
    { label: 'IEEE Comm. Mag. 2020', slug: 'radar-on-chip-overview' },
  ],
  2: [
    { label: 'JSSC 2026', slug: 'd-band-power-amplifier-110-142-ghz' },
    { label: 'RWW 2026', slug: 'd-band-power-amplifier-enhanced-cascode' },
    { label: 'APR 2020', slug: 'terahertz-electronics-review' },
    { label: 'TAP 2022', slug: 'sub-thz-patch-antenna-flexible-pcb' },
    { label: 'APS 2021', slug: 'ultra-wideband-patch-antenna-103-147-ghz' },
    { label: 'JSSC 2017', slug: '0-92-thz-source' },
    { label: 'ESSCIRC 2016', slug: 'terahertz-frequency-doubler' },
    { label: 'ISSCC 2015', slug: '320-ghz-phase-locked-transmitter' },
  ],
  3: [
    { label: 'JSSC 2025', slug: '174-232-ghz-vco' },
    { label: 'TCAS-II 2024', slug: 'class-d-vco' },
    { label: 'TCAS-I 2024', slug: '76-82-ghz-vco' },
    { label: 'SSCL 2018', slug: '88-ghz-oscillator' },
    { label: 'RFIC 2022', slug: '77-ghz-vco-super-harmonic' },
    { label: 'MWTL 2025', slug: 'wireless-force-sensor-array' },
  ],
  4: [
    { label: 'JSTEAP 2026', slug: 'ai-rf-layout-automation' },
    { label: 'ISCAS 2026', slug: 'neural-inductor-model-rf-layout' },
    { label: 'NeurIPS 2025', slug: 'falcon-ai-analog-circuit-design' },
    { label: 'RadarConf 2025', slug: 'ai-radar-beam-steering' },
    { label: 'NeurIPS Workshop 2024', slug: 'aicircuit-dataset' },
    { label: 'ICML 2023', slug: 'learning-to-design-analog-circuits' },
  ],
  5: [
    { label: 'APL 2026', slug: 'mote2-transistor-frequency-mixer' },
    { label: 'TNANO 2025', slug: 'janus-ptsse-tunnel-fet' },
    { label: 'TNANO 2016', slug: 'all-spin-logic-pattern-recognition' },
  ],
};
