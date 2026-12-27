'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import PageWrapper from '@/components/PageWrapper';
import SectionHeader from '@/components/SectionHeader';
import PageHero from '@/components/PageHero';
import FigureGallery, { type Figure } from '@/components/FigureGallery';
import WaveformDivider from '@/components/WaveformDivider';

/* ──────────────────────────── project data ──────────────────────────── */

interface Project {
  id: number;
  title: string;
  /** Name in the jump links; the full title is too long to sit in a row of five. */
  short: string;
  tagline: string;
  description: string[];
  applications: string[];
  publications: string[];
  figures: Figure[];
}

const projects: Project[] = [
  {
    id: 1,
    title: 'Multi-Band Millimeter-Wave Radars',
    short: 'Multi-band mm-wave radars',
    tagline: 'Coherent FMCW and PMCW radar for sensing and imaging',
    description: [
      'The internet-driven communication networks revolutionized human access to information during the past three decades. Building on advances in communication, security, and sensing technologies, cyber-physical systems are now poised to transform machine-to-machine and human-to-machine interactions. Realization of local-area sensing networks for such infrastructures requires tight integration of sensing, computation, control, and networking within physical entities. Emerging applications\u2014such as high-precision vital signs monitoring, human-robot interaction, chemical sensing, and 3D defect detection\u2014demand massive networks of portable miniaturized sensors capable of resolving range, angular, and cross-range dimensions with high fidelity.',
      'To address these challenges, our research explores stepped-chirp and multi-band FMCW radars for precise range and angle sensing, together with Doppler-assisted PMCW architectures for motion and micro-motion measurement. In every case, the measurement is a closed physical loop: the transmitter illuminates a target, the target scatters part of that energy back, and coherent receive channels recover range, angle, and motion from the returned signal. These scalable radar front ends enable fine-resolution imaging and adaptive sensing across centimeter-to-meter ranges while maintaining compactness and energy efficiency.',
    ],
    applications: [
      'Intelligent factory',
      'Vital signs monitoring',
      'High precision imaging',
      'Human-robot interaction',
      'Chemical sensing',
      'Infrastructure deformation',
      '3D defect detection',
    ],
    publications: ['RFIC 2026', 'TMTT 2026', 'JSSC 2025', 'TCAS-I 2024', 'ESSCIRC 2023', 'RFIC 2022', 'IEEE Comm. Mag. 2020'],
    figures: [
      { src: '/images/research/visuals/research-radar-target-interaction-v3.webp', width: 1672, height: 941, caption: 'Concept: a radar chip illuminates a corner reflector and a moving target, and the echoes return to its receive channels.' },
      { src: '/images/research/radar-5.png', width: 917, height: 465, caption: 'Where chip-scale radars fit: traffic, indoor monitoring and human-robot interaction.' },
      { src: '/images/research/radar_precise_applications.png', width: 2386, height: 1586, caption: 'Uses of precise ranging, illustrated: tank level, machining, bridge deflection and robot safety.' },
      { src: '/images/research/radar_DB_MIMO_setup.png', width: 3774, height: 1484, caption: 'Angle measurement of the 25/75 GHz MIMO radar: two corner reflectors in front of the device under test, with a laser meter and a protractor as reference.' },
      { src: '/images/research/radar_angular_resolution.png', width: 1584, height: 754, caption: 'Two objects at −5.1° and 7.3°, with and without phase dithering; the 3 dB beamwidths are 5.2° and 5.3°.' },
      { src: '/images/research/radar_DAPMCW.png', width: 2230, height: 1520, caption: 'Doppler-assisted PMCW radar die, 1.55 mm × 1 mm.' },
      { src: '/images/research/radar_DB_MIMO.png', width: 2134, height: 1586, caption: '25/75 GHz MIMO FMCW radar die, with fundamental and third-harmonic transceivers.' },
      { src: '/images/research/radar-1.png', width: 893, height: 474, caption: '49–63 GHz FMCW radar die, 3 mm × 1.5 mm: two receivers, two transmitters, VCO and PLL.' },
    ],
  },
  {
    id: 2,
    title: 'Sub-THz and THz Efficient Power Generation',
    short: 'Sub-THz and THz power generation',
    tagline: 'Signal generation beyond transistor frequency limits',
    description: [
      'There are growing applications in the mm-wave and sub-mm-wave frequency ranges due to smaller wavelengths compared to radio frequencies, plethora of water-absorption bands, and larger available bandwidth of data transmission. Integrated solutions have become the desired platforms to realize systems at these frequencies thanks to their high yield and low cost. Signal generation beyond the fmax of transistors, relies on the generation of high power harmonic signals. Due to the limited efficiency of harmonic signals, high power generation remains a challenge.',
      'By finding the major nonlinear mechanisms of power generation in transistors, we propose a large-signal model and a design methodology based on the Volterra-Weiner theory to optimize the desired nonlinear behavior of a transistor or of any nonlinear element. The combination of arbitrary passive networks and the nonlinear element are formulated to find the optimum circuit configuration to achieve desired performance. The proposed systematic model extraction, which is not limited to any particular transistor type, can be exploited to capture the nonlinear behavior of MOSFET, BJT, HBT, HEMT, MESFET, HFET, or other transistor types.',
    ],
    applications: [
      'THz imaging systems',
      'Spectroscopy',
      'High-frequency communications',
      'Security screening',
    ],
    publications: ['JSSC 2026', 'RWW 2026', 'APR 2020', 'TAP 2022', 'APS 2021', 'JSSC 2017', 'JSSC 2016', 'ESSCIRC 2016', 'ISSCC 2015'],
    figures: [
      { src: '/images/research/thz-1.jpg', width: 1128, height: 903, caption: 'Output power against frequency for common sources, and the THz gap between electronics and lasers.' },
      { src: '/images/research/thz-2.jpg', width: 1151, height: 985, caption: 'Our THz sources beside published silicon and III-V designs; harmonics carry power beyond the transistor’s fmax.' },
      { src: '/images/research/thz-3.jpg', width: 1406, height: 1021, caption: 'Power and frequency of THz sources by development year, from 1960 on.' },
      { src: '/images/research/thz-4.png', width: 454, height: 431, caption: 'Constellations from 16-QAM at 38 Gb/s to 512-QAM at 16.2 Gb/s, with their error vector magnitude and output power.' },
      { src: '/images/research/thz-5.png', width: 631, height: 341, caption: 'Stacked-patch antenna on a flexible circuit board: layers, reflection and gain, simulated and measured.' },
      { src: '/images/research/thz-6.png', width: 546, height: 448, caption: '110–143 GHz power amplifier die; the amplifier measures 992 µm × 439 µm.' },
    ],
  },
  {
    id: 3,
    title: 'Efficient Wideband and Low Phase Noise Signal Generation at mm-wave Frequencies',
    short: 'Wideband signal generation',
    tagline: 'Novel oscillator structures for mm-wave and THz applications',
    description: [
      'One of the challenges of signal generation at high frequency is the degradation of oscillatory waveform in terms of purity and tuning capability. The loss associated with passive components increase by going to mm-wave and terahertz frequencies which directly impacts the phase-noise of the oscillators. On the other hand, the tuning components such as varactors need to exhibit both a high quality factor and a large variation of the capacitance which is not feasible as they become comparable with the device parasitic capacitors.',
      'By implementing novel oscillator structures which resolve the phase-noise and tuning-range limitation of mm-wave and terahertz oscillators, emerging applications such as high frequency communication circuits, sensing, and imaging are enabled.',
    ],
    applications: [
      'High-frequency communications',
      'Sensing',
      'Imaging',
    ],
    publications: ['JSSC 2025', 'TCAS2 2024', 'TCAS1 2023', 'SSCL 2018', 'TMTT 2019', 'RFIC 2022', 'MWTL 2025'],
    figures: [
      { src: '/images/research/siggen-1.png', width: 695, height: 728, caption: 'Phase noise of the 76–82 GHz VCO, with its 1/f³ and 1/f² regions marked.' },
      { src: '/images/research/siggen-2.png', width: 515, height: 512, caption: '76–82 GHz VCO, 500 µm × 500 µm with pads.' },
      { src: '/images/research/siggen-3.png', width: 578, height: 424, caption: 'VCO tank layout: transmission lines, varactors and the second-harmonic output.' },
      { src: '/images/research/siggen-4.png', width: 610, height: 333, caption: 'Class-D VCO die with its inductor, varactor bank and output buffer labelled.' },
      { src: '/images/research/siggen-5.png', width: 1014, height: 692, caption: 'Class-D VCO: tuning from 3.10 to 4.66 GHz, frequency pushing, and phase noise across the range.' },
      { src: '/images/research/siggen-6.png', width: 934, height: 672, caption: '174–232 GHz VCO: output power and DC-to-RF efficiency across the tuning range.' },
      { src: '/images/research/siggen-7.png', width: 625, height: 392, caption: 'Phase noise measured at 221.3 GHz.' },
      { src: '/images/research/siggen-8.png', width: 355, height: 279, caption: '174–232 GHz SiGe VCO die, 0.620 mm × 0.458 mm.' },
      { src: '/images/research/siggen-9.png', width: 1186, height: 620, caption: 'Oscillator schematic, and the separate paths of its fundamental and harmonic signals.' },
      { src: '/images/research/siggen-10.png', width: 679, height: 308, caption: 'Signal paths for the differential mode at f₀ and the common mode at 2f₀.' },
      { src: '/images/research/siggen-11.png', width: 695, height: 390, caption: 'How power variation across a chirp changes the beat-signal spectrum of an FMCW radar.' },
      { src: '/images/research/siggen-12.png', width: 416, height: 469, caption: 'Spectrum and phase noise of the 88 GHz oscillator: −106.9 dBc/Hz at 1 MHz offset.' },
      { src: '/images/research/siggen-13.png', width: 260, height: 185, caption: '88 GHz SiGe oscillator, 200 µm × 140 µm.' },
    ],
  },
  {
    id: 4,
    title: 'AI-Driven Analog/RF Design and Sensing Systems',
    short: 'AI-driven analog/RF design',
    tagline: 'Machine learning meets circuit synthesis and radar sensing',
    description: [
      'Artificial intelligence is used both to design analog/RF systems and to operate sensing front-ends efficiently. On the design side, we develop a layout-aware ML pipeline that links specification \u2192 topology \u2192 sized circuit with physical constraints, using graph-based predictors and inverse design to generate DRC-compliant solutions that account for post-layout parasitics.',
      'On the sensing side, we build attention-guided beam control that prioritizes regions of interest for FMCW/reflectarray radars, adaptively steering direction and beamwidth to reduce redundant scans while preserving angular resolution. Unifying these threads, AI acts as an end-to-end enabler\u2014from rapid design-space exploration and layout-constrained synthesis to closed-loop beam adaptation in deployment\u2014improving turnaround time, robustness to process/layout variation, and scene-aware sensing performance across mm-wave and sub-THz regimes.',
    ],
    applications: [
      'Layout-aware circuit synthesis',
      'DRC-compliant inverse design',
      'Attention-guided beam control',
      'Design-space exploration',
    ],
    publications: ['NeurIPS 2025', 'RadarConf 2025', 'NeurIPS Workshop 2024', 'ICML 2023'],
    figures: [
      { src: '/images/research/ai-beam-control-poster.jpg', width: 960, height: 540, videoSrc: '/images/research/ai-beam-control.mp4', caption: 'Concept animation: a legged robot steers the beam of the array on its front.' },
      { src: '/images/research/ai-combined-figs.jpg', width: 1920, height: 1532, caption: 'Layout-aware design flow: from a specification to a topology, its sizes and its layout.' },
      { src: '/images/research/ai-animation-poster.jpg', width: 960, height: 540, videoSrc: '/images/research/ai-animation.mp4', caption: 'Concept animation: a planar array steers its beam by changing the pattern across its aperture.' },
    ],
  },
  {
    id: 5,
    title: 'Emerging Device Technologies',
    short: 'Emerging devices',
    tagline: 'All-spin-logic and Janus 2D material devices',
    description: [
      'Our research targets viable alternatives to CMOS for next-generation computing and ultra-low-power operation by advancing two complementary device frontiers: (i) all-spin-logic \u201csmart detector cells\u201d that tightly merge memory and computation to enable non-Boolean pattern recognition with instant-on behavior and microwatt-class power, and (ii) steep-slope tunneling FETs built on Janus 2D materials (PtSSe) that demonstrate sub-60 mV/dec switching, Ion/Ioff >10\u2078, and THz-scale operating speed\u2014together pointing to energy-aware, compact architectures that leverage spin transport, quantum tunneling, and atomically engineered channels to move beyond CMOS.',
    ],
    applications: [
      'All-spin-logic smart detectors',
      'Janus 2D material tunneling FETs',
      'Sub-60 mV/dec switching',
      'Non-Boolean pattern recognition',
    ],
    publications: ['TNANO 2016', 'TNANO 2025'],
    figures: [
      { src: '/images/research/device-1.jpg', width: 1067, height: 895, caption: 'All-spin logic: magnets switched through a metallic interconnect, and a detector that compares an input image with a trained one.' },
      { src: '/images/research/device-2.jpg', width: 1040, height: 857, caption: 'From neurons to spin-based majority gates, the idea behind the smart detector cell.' },
      { src: '/images/research/device-3.png', width: 524, height: 297, caption: 'Dual-gate tunnelling transistor with a Janus PtSSe channel.' },
      { src: '/images/research/device-4.png', width: 595, height: 446, caption: 'Transfer curves of the tunnelling transistor at two doping levels.' },
      { src: '/images/research/device-5.png', width: 566, height: 563, caption: 'Transmission eigenstates in the off and on states; in the on state electrons cross the marked tunnelling region.' },
    ],
  },
];

/* ──────────────────────────── project card component ──────────────────────────── */

function ProjectCard({ project }: { project: Project }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="glass-ios rounded-2xl px-6 sm:px-10 py-8 sm:py-10"
    >
      <h3 className="text-2xl sm:text-3xl font-semibold text-eng-blue leading-tight">{project.title}</h3>
      <p className="mt-2 text-base text-uci-blue">{project.tagline}</p>

      <div className="mt-6 max-w-4xl">
        {project.description.map((p, i) => (
          <p key={i} className="text-[15px] text-gray-600 leading-relaxed mb-4">{p}</p>
        ))}
      </div>

      <div className="mt-6 grid gap-8 md:grid-cols-[2fr_1fr]">
        <div>
          <h4 className="text-sm font-semibold text-eng-blue mb-2">Applications</h4>
          <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2 text-sm text-gray-600">
            {project.applications.map((app) => (
              <li key={app} className="flex items-start gap-2">
                <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gray-400" />
                {app}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-eng-blue mb-2">Related publications</h4>
          <p className="text-sm leading-relaxed">
            {project.publications.map((pub, i) => (
              <span key={pub}>
                {i > 0 && <span className="text-gray-400">, </span>}
                <Link href="/publications" className="text-uci-blue hover:underline underline-offset-4">{pub}</Link>
              </span>
            ))}
          </p>
        </div>
      </div>

      <div className="mt-8">
        <h4 className="text-sm font-semibold text-eng-blue mb-3">Gallery</h4>
        <FigureGallery figures={project.figures} />
      </div>
    </motion.div>
  );
}

/* ──────────────────────────── page component ──────────────────────────── */

export default function ResearchPage() {
  return (
    <PageWrapper>
      {/* ═══════ HERO BANNER ═══════ */}
      <PageHero title="Research Projects" subtitle="Five interconnected research thrusts advancing the frontiers of mm-wave, THz, and AI-driven electronics." pattern="thz-waves">
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          {projects.map((p) => (
            <a
              key={p.id}
              href={`#project-${p.id}`}
              className="text-sm font-medium text-white/80 underline decoration-current/40 underline-offset-4 hover:text-white hover:decoration-current transition-colors"
            >
              {p.short}
            </a>
          ))}
        </div>
      </PageHero>

      <WaveformDivider color="teal" />

      {/* ═══════ PROJECT SECTIONS ═══════ */}
      <section className="relative py-24 lg:py-32 bg-white/20 backdrop-blur-[2px] dark:bg-transparent">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Research in Detail"
            subtitle="Explore each of our five research thrusts, from fundamental device physics to AI-powered circuit design."
          />

          <div className="mt-16 space-y-12 lg:space-y-16">
            {projects.map((project) => (
              <div key={project.id} id={`project-${project.id}`} className="scroll-mt-28">
                <ProjectCard project={project} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ COLLABORATION CTA ═══════ */}
      <section className="relative py-20 lg:py-24 bg-gradient-to-br from-eng-blue via-navy to-eng-blue overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 left-1/4 w-80 h-80 rounded-full" style={{ background: 'radial-gradient(circle, rgba(0,100,164,0.1) 0%, transparent 70%)' }} />
          <div className="absolute bottom-0 right-1/4 w-80 h-80 rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,210,0,0.05) 0%, transparent 70%)' }} />
        </div>

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
          >
            <h2 className="text-3xl sm:text-4xl font-semibold text-white mb-4">
              Interested in Collaboration?
            </h2>
            <p className="text-lg text-white/60 max-w-2xl mx-auto mb-10 leading-relaxed">
              We welcome research collaborations from academia and industry. If our work aligns with your interests, let&apos;s connect.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/publications"
                className="btn btn-lg btn-gold"
              >
                View Publications
              </Link>
              <Link
                href="/contact"
                className="btn btn-lg btn-on-dark"
              >
                Contact Us
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </PageWrapper>
  );
}
