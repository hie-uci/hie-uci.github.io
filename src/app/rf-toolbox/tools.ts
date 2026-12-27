// Every RF Toolbox tool: its address, name, one-sentence description and category. The
// directory, the tool pages, their navigation and the sitemap all read this list.
import type { RFModelLevel } from '@/components/RFModelBadge';

export const CATEGORIES = [
  { id: 'system_link', name: 'System & Link Budget', description: 'Cascade analysis, loop filters, and system-level calculations.' },
  { id: 'radar_sensing', name: 'Radar & Sensing', description: 'FMCW, Doppler shift, and Radar Range Equation.' },
  { id: 'antennas_matching', name: 'Antennas & Matching', description: 'Patch antenna synthesis and automated impedance matching.' },
  { id: 'pcb_design', name: 'PCB & Transmission Lines', description: 'Board-level trace design, substrates, and via parasitics.' },
  { id: 'active_ic', name: 'Active Circuits / IC', description: 'Phase noise, thermal noise, and linearity conversions.' },
  { id: 's_parameter_tools', name: 'S-Parameter Analysis', description: 'Touchstone (.sNp) file parsing, charting, and network extraction.' },
  { id: 'fundamentals_refs', name: 'Fundamentals & Quick Refs', description: 'Power conversions, VSWR, waveguides, and frequency bands.' },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]['id'];

interface ToolEntry {
  slug: string;
  name: string;
  /** What people type into a search engine for this tool; the page's title in search results. */
  searchName?: string;
  /** Short label for the tool list. */
  short: string;
  description: string;
  category: CategoryId;
  /** Provenance label shown above the tool; reference pages label each formula instead. */
  model?: { level: RFModelLevel; detail: string };
}

export const TOOLS = [
  {
    slug: 'cascade-builder',
    name: 'System Cascade Chain Builder',
    searchName: 'RF Cascade Calculator: Gain, Noise Figure and IP3',
    short: 'Cascade builder',
    description: 'Interactive drag-and-drop block diagram for cascade Gain, Noise Figure, and OIP3/IIP3 analysis, with a live level diagram and noise and linearity budgets.',
    category: 'system_link',
  },
  {
    slug: 'receiver-sensitivity',
    name: 'System Receiver Analysis (MDS & SFDR)',
    searchName: 'Receiver Sensitivity Calculator (MDS and SFDR)',
    short: 'Receiver MDS & SFDR',
    description: 'Evaluate detailed gain and noise figure requirements across an RF receiver front-end.',
    category: 'system_link',
    model: { level: 'closed-form', detail: 'Standard 290 K noise and third-order SFDR assumptions.' },
  },
  {
    slug: 'pll-loop-filter',
    name: 'PLL Loop Filter Synthesis (2nd Order Passive)',
    searchName: 'PLL Loop Filter Calculator (2nd Order Passive)',
    short: 'PLL loop filter',
    description: 'Estimate 2nd order passive charge-pump PLL loop filters with explicit bandwidth and phase-margin assumptions.',
    category: 'system_link',
    model: { level: 'closed-form', detail: 'Ideal type-II charge-pump PLL with a second-order passive filter (a third-order loop), phase-margin peak at the crossover.' },
  },
  {
    slug: 'radar-range',
    name: 'Radar Range Equation & Free Space Path Loss',
    searchName: 'Radar Range and Free-Space Path Loss Calculator',
    short: 'Radar range',
    description: 'Calculate monostatic radar range and free space path loss (FSPL).',
    category: 'radar_sensing',
    model: { level: 'closed-form', detail: 'Classical monostatic free-space radar equation with aggregate loss.' },
  },
  {
    slug: 'fmcw-radar',
    name: 'FMCW Radar Parameters',
    searchName: 'FMCW Radar Calculator: Range Resolution and Beat Frequency',
    short: 'FMCW scope',
    description: 'Watch the chirp, beat tone and range profile move as you set range resolution and IF-limited range.',
    category: 'radar_sensing',
    model: { level: 'closed-form', detail: 'Ideal linear chirp and stationary-target beat-frequency limit.' },
  },
  {
    slug: 'doppler-shift',
    name: 'Doppler Shift',
    searchName: 'Radar Doppler Shift Calculator',
    short: 'Doppler shift',
    description: 'Estimate Doppler shifts for mmWave sensors.',
    category: 'radar_sensing',
    model: { level: 'closed-form', detail: 'Monostatic narrowband radial-motion approximation.' },
  },
  {
    slug: 'laptop-radar',
    name: 'Laptop Radar',
    searchName: 'Laptop Radar: FMCW Ranging with Your Speaker and Microphone',
    short: 'Laptop radar',
    description: 'Turn your laptop into a ranging radar that works with sound: wave a hand and read its distance.',
    category: 'radar_sensing',
  },
  {
    slug: 'l-match',
    name: 'L-Network Impedance Matching Synthesizer',
    searchName: 'L-Network Impedance Matching Calculator',
    short: 'L-match synthesis',
    description: 'Synthesize ideal L-Network topologies between complex source and load impedances.',
    category: 'antennas_matching',
    model: { level: 'identity', detail: 'Ideal lossless single-frequency lumped-network synthesis.' },
  },
  {
    slug: 'smith-chart',
    name: 'Interactive Drag-and-Drop Smith Chart',
    searchName: 'Interactive Smith Chart Online',
    short: 'Smith chart',
    description: 'Visually build matching networks by dragging nodes along constant resistance and conductance circles.',
    category: 'antennas_matching',
  },
  {
    slug: 'patch-antenna',
    name: 'Microstrip Patch Antenna Synthesis',
    searchName: 'Microstrip Patch Antenna Calculator',
    short: 'Patch antenna',
    description: 'Calculate optimal physical dimensions for patch antennas, with the broadside pattern drawn in 3D.',
    category: 'antennas_matching',
    model: { level: 'closed-form', detail: 'Balanis transmission-line and cavity models for the TM010 patch; verify with full-wave EM.' },
  },
  {
    slug: 'phased-array',
    name: 'Phased Array Beam Lab',
    searchName: 'Phased Array Beam Pattern Simulator',
    short: 'Phased array',
    description: 'Steer planar arrays in 3D and read directivity, beamwidth, sidelobes and grating lobes.',
    category: 'antennas_matching',
    model: { level: 'closed-form', detail: 'Uniform-grid narrowband array factor times an ideal element pattern; not a realized radiation pattern.' },
  },
  {
    slug: 'microstrip',
    name: 'Microstrip Transmission Line',
    searchName: 'Microstrip Impedance Calculator',
    short: 'Microstrip',
    description: 'Trace impedance and effective permittivity of a microstrip line, with a 3D cross-section.',
    category: 'pcb_design',
    model: { level: 'closed-form', detail: 'Hammerstad–Jensen with thickness correction and Kirschning–Jansen dispersion.' },
  },
  {
    slug: 'stripline',
    name: 'Stripline Calculator',
    searchName: 'Stripline Impedance Calculator',
    short: 'Stripline',
    description: 'Characteristic impedance of a centered symmetric stripline, with a 3D cross-section.',
    category: 'pcb_design',
    model: { level: 'closed-form', detail: 'Centered symmetric stripline with infinite planes and homogeneous dielectric.' },
  },
  {
    slug: 'coplanar-waveguide',
    name: 'Coplanar Waveguide (CPW)',
    searchName: 'Coplanar Waveguide (CPW) Impedance Calculator',
    short: 'Coplanar waveguide',
    description: 'Characteristic impedance of a coplanar waveguide using a conformal mapping model, with a 3D cross-section.',
    category: 'pcb_design',
    model: { level: 'closed-form', detail: 'Ideal unbacked CPW conformal-mapping model.' },
  },
  {
    slug: 'via-parasitics',
    name: 'PCB Via Parasitics',
    searchName: 'PCB Via Inductance and Capacitance Calculator',
    short: 'Via parasitics',
    description: 'Via-to-ground inductance (Goldfarb–Pucel) and pad-to-plane capacitance (Johnson–Graham rule), with the via drawn to scale in 3D.',
    category: 'pcb_design',
    model: { level: 'rule-of-thumb', detail: 'Goldfarb–Pucel via-hole inductance and the Johnson–Graham empirical pad capacitance; a via is distributed, so check it with 3D EM.' },
  },
  {
    slug: 'substrate-materials',
    name: 'Common Substrate Materials',
    searchName: 'RF PCB Substrate Materials: Dielectric Constant and Loss Tangent',
    short: 'Substrate materials',
    description: 'Dielectric constant, loss tangent and common thicknesses of common RF substrates.',
    category: 'pcb_design',
  },
  {
    slug: 'coaxial-line',
    name: 'Coaxial Line Formulas',
    searchName: 'Coaxial Line Impedance and Cutoff Formulas',
    short: 'Coax formulas',
    description: 'Characteristic impedance, higher-order-mode cutoff, and capacitance and inductance per unit length of a coaxial line.',
    category: 'pcb_design',
  },
  {
    slug: 'phase-noise-jitter',
    name: 'Phase Noise to Jitter (Spot)',
    searchName: 'Phase Noise to Jitter Calculator',
    short: 'Phase noise to jitter',
    description: 'Translate phase noise specifications into timing jitter for high-frequency clocks.',
    category: 'active_ic',
    model: { level: 'closed-form', detail: 'Spot jitter density only; integrated RMS jitter needs the full phase-noise spectrum.' },
  },
  {
    slug: 'linearity',
    name: 'Linearity Rule of Thumb (OP1dB → OIP3)',
    searchName: 'P1dB to OIP3 Calculator',
    short: 'Linearity (OIP3)',
    description: 'Estimate the output third-order intercept from the output 1 dB compression point.',
    category: 'active_ic',
    model: { level: 'rule-of-thumb', detail: 'Cubic memoryless-model heuristic; not a device identity.' },
  },
  {
    slug: 'thermal-noise',
    name: 'Thermal Noise Floor (kTB)',
    searchName: 'Thermal Noise Floor Calculator (kTB)',
    short: 'Thermal noise',
    description: 'Calculate absolute thermal noise limits for integrated circuits.',
    category: 'active_ic',
    model: { level: 'identity', detail: 'Johnson–Nyquist available noise power for a matched resistor at temperature T.' },
  },
  {
    slug: 's-parameter-viewer',
    name: 'S-Parameter (.sNp) Analysis Hub',
    searchName: 'Touchstone S-Parameter Viewer Online (.sNp)',
    short: 'S-parameter viewer',
    description: 'Plot Touchstone (.sNp) files and extract network parameters, entirely in your browser.',
    category: 's_parameter_tools',
  },
  {
    slug: 'power-converter',
    name: 'Power / dB Calculator',
    searchName: 'dBm to Watts Converter',
    short: 'Power / dB',
    description: 'Convert a power level between dBm, dBW, milliwatts and watts.',
    category: 'fundamentals_refs',
    model: { level: 'identity', detail: 'Unit conversion referenced to 1 mW and 1 W.' },
  },
  {
    slug: 'vswr',
    name: 'VSWR Interactive Calculator',
    searchName: 'VSWR to Return Loss Calculator',
    short: 'VSWR',
    description: 'Convert between VSWR, return loss and reflection coefficient, with the standing wave and a reference table.',
    category: 'fundamentals_refs',
    model: { level: 'identity', detail: 'Lossless single-interface power-wave identities.' },
  },
  {
    slug: 'skin-depth',
    name: 'Skin Depth & Surface Resistance',
    searchName: 'Skin Depth Calculator',
    short: 'Skin depth',
    description: 'Skin depth and surface resistance of common conductors, with the current density drawn in 3D.',
    category: 'fundamentals_refs',
    model: { level: 'closed-form', detail: 'Good-conductor approximation with μr=1 and bulk resistivity.' },
  },
  {
    slug: 'waveguide',
    name: 'Rectangular Waveguide (TE₁₀)',
    searchName: 'Rectangular Waveguide Cutoff Calculator (TE₁₀)',
    short: 'Waveguide',
    description: 'TE₁₀ cutoff and guide wavelength with a 3D field view, plus standard reference tables for rectangular waveguides.',
    category: 'fundamentals_refs',
    model: { level: 'identity', detail: 'Ideal PEC, homogeneous-fill rectangular-waveguide TE10 cutoff.' },
  },
  {
    slug: 'formula-reference',
    name: 'Reflection, Reactance & Attenuator Formulas',
    short: 'Formula reference',
    description: 'Reflection and mismatch, component reactance and attenuator formulas.',
    category: 'fundamentals_refs',
  },
  {
    slug: 'frequency-bands',
    name: 'Frequency Bands & Applications',
    short: 'Frequency bands',
    description: 'Radio band names with their frequency ranges, wavelengths and typical applications.',
    category: 'fundamentals_refs',
  },
] as const satisfies readonly ToolEntry[];

export type ToolSlug = (typeof TOOLS)[number]['slug'];
export type Tool = Omit<ToolEntry, 'slug'> & { slug: ToolSlug };

export const toolPath = (slug: ToolSlug) => `/rf-toolbox/${slug}/`;

export const findTool = (slug: string): Tool | undefined => TOOLS.find((tool) => tool.slug === slug);

export const toolsIn = (category: CategoryId): Tool[] => TOOLS.filter((tool) => tool.category === category);

export const findCategory = (id: CategoryId) => CATEGORIES.find((category) => category.id === id) ?? CATEGORIES[0];
