'use client';

import { useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from '@/components/Link';
import Image from 'next/image';
import { motion, useScroll, useTransform } from 'framer-motion';
import WaveformDivider from '@/components/WaveformDivider';
import SectionHeader from "@/components/SectionHeader";
import ChipMarquee from '@/components/ChipMarquee';
import Logo from '@/components/Logo';
import FilmBand from '@/components/FilmBand';
import SpectrumTour from '@/components/spectrum/SpectrumTour';
import ResearchVisual from '@/components/ResearchVisual';
import { labNews } from '@/data/news';
import NewsPanel from '@/components/NewsPanel';
import { getPublication } from '@/data/publications';
import { HERO_DIE_DIR, HERO_DIES } from '@/components/home/heroDies';
import RadarLiveLayer from '@/components/home/RadarLiveLayer';
import { Flanked } from '@/components/home/vignettes/frame';
import ExploreStrip from '@/components/home/ExploreStrip';
import ScrollDoppler from '@/components/home/ScrollDoppler';
import VitalSigns from '@/components/home/vignettes/VitalSigns';
import ThzImaging from '@/components/home/vignettes/ThzImaging';
import AntennaPattern from '@/components/home/vignettes/AntennaPattern';
import VcoSpectrum from '@/components/home/vignettes/VcoSpectrum';
import SubThzLink from '@/components/home/vignettes/SubThzLink';
import ThzSpectroscopy from '@/components/home/vignettes/ThzSpectroscopy';
import RobotSafety from '@/components/home/vignettes/RobotSafety';
import BridgeMonitoring from '@/components/home/vignettes/BridgeMonitoring';
import AiLayout from '@/components/home/vignettes/AiLayout';
import SteepSwitching from '@/components/home/vignettes/SteepSwitching';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { useMotionMode } from '@/lib/useMotionMode';

const HeroDieField = dynamic(() => import('@/components/home/HeroDieField'), { ssr: false });

/* ──────────────────────────── helpers ──────────────────────────── */


const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

const stagger = {
  visible: { transition: { staggerChildren: 0.08 } },
};

/* ──────────────────────────── data ──────────────────────────── */

type ResearchArea = {
  title: string;
  description: string;
  iconVariant: 'radar' | 'thz' | 'siggen' | 'ai' | 'device';
  projectId: number;
  gradient: string;
  eyebrow: string;
  metric: string;
};

const researchAreas: ResearchArea[] = [
  {
    title: 'Multi-Band mm-Wave Radars',
    description: 'FMCW and PMCW radar architectures that resolve range, angle, motion, and micro-motion through coherent target returns.',
    iconVariant: 'radar',
    projectId: 1,
    gradient: 'from-[#0064a4]/95 via-[#00386d]/85 to-[#203043]/95',
    eyebrow: 'Coherent Sensing',
    metric: 'FMCW + PMCW',
  },
  {
    title: 'Sub-THz & THz Power Generation',
    description: 'Breaking transistor frequency limits with Volterra-Wiener theory-based design methodology across MOSFET, BJT, HBT, and HEMT.',
    iconVariant: 'thz',
    projectId: 2,
    gradient: 'from-[#203043]/95 via-[#0064a4]/75 to-[#528188]/90',
    eyebrow: 'Beyond fmax',
    metric: '0.32–0.92 THz',
  },
  {
    title: 'Wideband Signal Generation',
    description: 'Novel oscillator structures overcoming phase-noise degradation for mm-wave and THz communications and sensing.',
    iconVariant: 'siggen',
    projectId: 3,
    gradient: 'from-[#00386d]/95 via-[#0064a4]/80 to-[#528188]/90',
    eyebrow: 'Low Phase Noise',
    metric: 'Wide tuning',
  },
  {
    title: 'AI-Driven Analog/RF Design',
    description: 'Layout-aware ML pipelines, graph-based predictors, and attention-guided beam control for radar and circuit synthesis.',
    iconVariant: 'ai',
    projectId: 4,
    gradient: 'from-[#0064a4]/90 via-[#203043]/90 to-[#528188]/85',
    eyebrow: 'ML + Hardware',
    metric: 'Layout-aware',
  },
  {
    title: 'Emerging Device Technologies',
    description: 'All-spin-logic smart detector cells and Janus 2D material tunneling FETs with sub-60 mV/dec switching.',
    iconVariant: 'device',
    projectId: 5,
    gradient: 'from-[#528188]/95 via-[#00386d]/75 to-[#203043]/95',
    eyebrow: 'Device Physics',
    metric: 'Sub-60 mV/dec',
  },
];

const latestNewsItems = labNews.slice(0, 7);

const selectedPapers = [
  { paper: getPublication('tmtt26-mimo'), slug: 'dual-band-mimo-radar-25-75-ghz', image: '/images/chips/die/dual-band-mimo-radar.png', width: 2130, height: 1570, alt: 'Die photograph of the 25/75 GHz radar transceiver' },
  { paper: getPublication('jssc26-pa'), slug: 'd-band-power-amplifier-110-142-ghz', image: '/images/chips/die/110-142-ghz-power-amplifier.png', width: 620, height: 507, alt: 'Die photograph of the 110–142 GHz power amplifier' },
  { paper: getPublication('neurips25-falcon'), slug: 'falcon-ai-analog-circuit-design', image: '/images/research/visuals/research-ai-falcon.webp', width: 1440, height: 810, alt: 'Illustration: a graph neural network beside a circuit layout' },
];

const venues = ['JSSC', 'ISSCC', 'NeurIPS', 'Communications Engineering', 'RFIC', 'ESSCIRC', 'TCAS'];

interface Tutorial {
  id: string;
  /** Section id of the full write-up on /measurement-tutorial. */
  anchor: string;
  title: string;
  note: string;
  /** Running time from the video page. */
  length: string;
  /** Filmed upright on a phone; YouTube pillarboxes it inside a 16:9 thumbnail. */
  portrait: boolean;
  /** Grid cell: portrait clips flank the two landscape ones from lg up. */
  placement: string;
}

const PORTRAIT_CELL = 'aspect-[9/16] lg:aspect-auto lg:row-span-2';
const LANDSCAPE_CELL = 'col-span-2 aspect-video lg:col-span-1 lg:col-start-2';

// DOM order puts the two upright clips side by side on phones.
const tutorials: Tutorial[] = [
  {
    id: 'GuXS8jPgpSQ',
    anchor: 'antenna-pattern',
    title: '60 GHz radar antenna pattern',
    note: 'Our 49–63 GHz FMCW radar transceiver on a rotary stage, measured against a V‑band horn.',
    length: '0:20',
    portrait: true,
    placement: `${PORTRAIT_CELL} lg:col-start-1 lg:row-start-1`,
  },
  {
    id: 'lKwzEgkpngI',
    anchor: 'vco',
    title: 'Wideband VCO, 3.1–4.66 GHz',
    note: 'Tuning range, phase noise and output power on a spectrum analyzer.',
    length: '2:19',
    portrait: true,
    placement: `${PORTRAIT_CELL} lg:col-start-3 lg:row-start-1`,
  },
  {
    id: 'jyqjmBx2frc',
    anchor: 'radar-demo',
    title: '24 GHz radar target demo',
    note: 'A XenP202TT module tracking a corner reflector in range and angle.',
    length: '0:15',
    portrait: false,
    placement: `${LANDSCAPE_CELL} lg:row-start-1`,
  },
  {
    id: 'cpQM-97AvMA',
    anchor: 'hfss-kicad',
    title: 'HFSS antenna to KiCad',
    note: 'From an HFSS layout to a KiCad footprint and Gerber files.',
    length: '9:03',
    portrait: false,
    placement: `${LANDSCAPE_CELL} lg:row-start-2`,
  },
];

/* ──────────────────────────── component ──────────────────────────── */

export default function HomePage() {
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 150]);
  const wideScreen = useMediaQuery('(min-width: 640px)');
  const motionMode = useMotionMode();
  const [dieFieldShown, setDieFieldShown] = useState(false);
  const [liveCard, setLiveCard] = useState<number | null>(null);
  const pct = (v?: number) => (v === undefined ? undefined : `${v}%`);

  return (
    <main className="overflow-hidden bg-background text-foreground transition-colors duration-500 relative">
      
      {/* Dot grid (static; the hero's motion now lives in the 3D die field) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(rgba(0,100,164,0.16)_1.2px,transparent_1.8px)] bg-[size:55px_55px] dark:bg-[radial-gradient(rgba(56,189,248,0.38)_1.2px,transparent_1.8px)]" />
      
      {/* Colour washes in the UCI palette. Held still: the hero's motion is the die field. */}
      <div aria-hidden="true" className="fixed inset-0 overflow-hidden pointer-events-none z-0">
         <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full mix-blend-normal dark:mix-blend-screen opacity-60 dark:opacity-50" style={{ background: 'radial-gradient(circle, var(--color-uci-blue) 0%, transparent 70%)' }} />
         <div className="absolute bottom-[-10%] right-[-10%] w-[60vw] h-[60vw] rounded-full mix-blend-normal dark:mix-blend-screen opacity-50 dark:opacity-40" style={{ background: 'radial-gradient(circle, var(--color-eecs-teal) 0%, transparent 70%)' }} />
         <div className="absolute top-[40%] left-[60%] w-[40vw] h-[40vw] rounded-full mix-blend-normal dark:mix-blend-screen opacity-40 dark:opacity-30" style={{ background: 'radial-gradient(circle, var(--color-uci-gold) 0%, transparent 70%)' }} />
      </div>

      {/* ═══════ HERO ═══════ */}
      <section ref={heroRef} className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* Chip die photos: flat mosaic first, replaced by the 3D field once it is drawn */}
        <div aria-hidden="true" className={`absolute inset-0 z-[1] pointer-events-none overflow-hidden transition-opacity duration-1000 ${dieFieldShown ? 'opacity-0' : 'opacity-100'}`}>
          {HERO_DIES.map((die) => (
            <Image
              key={die.file}
              src={HERO_DIE_DIR + die.file}
              alt=""
              width={die.width}
              height={die.width}
              loading="eager"
              className="absolute"
              style={{ top: pct(die.top), bottom: pct(die.bottom), left: pct(die.left), right: pct(die.right), height: 'auto', opacity: die.opacity, filter: `blur(${die.blurPx}px)`, transform: `rotate(${die.rotateDeg}deg)` }}
            />
          ))}
        </div>
        {wideScreen && motionMode === 'full' && (
          <div aria-hidden="true" className="absolute inset-0 z-[1] pointer-events-none">
            <HeroDieField onShown={() => setDieFieldShown(true)} />
          </div>
        )}

        <motion.div
          style={{ opacity: heroOpacity, y: heroY }}
          className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center pt-24 pb-20 pointer-events-none"
        >
          {/* HIE Prominent Logo */}
          <div
            className="rise-in flex justify-center mb-6 pointer-events-auto"
            style={{ animationDelay: '0.06s' }}
          >
            <Logo label="HIE Lab logo" className="h-20 w-auto" />
          </div>

          {/* Affiliation, as a line of text rather than a pill */}
          <p
            className="rise-in mb-6 text-sm font-medium text-slate-700 dark:text-slate-300 pointer-events-auto"
            style={{ animationDelay: '0.12s' }}
          >
            <a href="https://engineering.uci.edu/dept/eecs" target="_blank" rel="noopener noreferrer" className="hover:text-uci-blue dark:hover:text-sky-300 transition-colors">Department of EECS</a>
            {', '}
            <a href="https://engineering.uci.edu" target="_blank" rel="noopener noreferrer" className="hover:text-uci-blue dark:hover:text-sky-300 transition-colors">UC Irvine Samueli School of Engineering</a>
          </p>

          {/* Title */}
          <h1
            className="rise-in text-4xl sm:text-5xl md:text-6xl lg:text-[4.25rem] font-semibold leading-[1.08] mb-6 text-eng-blue dark:text-white"
            style={{ animationDelay: '0.24s' }}
          >
            High-speed Integrated
            <br />
            Electronics Laboratory
          </h1>

          {/* Subtitle */}
          <p
            className="rise-in text-lg sm:text-xl text-slate-900 dark:text-slate-200 max-w-2xl mx-auto mb-10 leading-relaxed"
            style={{ animationDelay: '0.36s' }}
          >
            Pioneering mm-wave and terahertz electronic circuits and systems
            for next-generation sensing, imaging, and communications.
          </p>

          {/* CTA Buttons */}
          <div
            className="rise-in flex flex-wrap items-center justify-center gap-4 pointer-events-auto"
            style={{ animationDelay: '0.48s' }}
          >
            <Link href="/research" className="btn btn-lg btn-primary">
              Explore Research
            </Link>
            <Link href="/available-positions" className="btn btn-lg btn-outline backdrop-blur-md">
              Join Our Team
            </Link>
          </div>
        </motion.div>

      </section>

      {/* ═══════ ABOUT ═══════ */}
      <section className="relative py-20 lg:py-24 bg-background relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Designing the Future of High-Frequency Electronics"
            subtitle="We design, implement, and test mm-wave and terahertz electronic circuits and systems, pushing the boundaries of what silicon can achieve."
          />

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6 }}
            className="mx-auto flex max-w-4xl flex-col items-center gap-6 rounded-2xl border border-white/10 bg-gradient-to-br from-eng-blue to-navy p-6 text-center text-white sm:flex-row sm:gap-8 sm:p-8 sm:text-left dark:from-slate-800 dark:to-slate-900"
          >
            <Image
              src="/images/members/pi-aghasi.jpeg"
              alt="Prof. Hamidreza Aghasi"
              width={144}
              height={144}
              className="h-36 w-36 shrink-0 rounded-2xl object-cover object-[center_15%]"
            />
            <div>
              <h3 className="text-2xl font-semibold">Prof. Hamidreza Aghasi</h3>
              <p className="mt-1 text-white/75">Associate Professor, EECS</p>
              <p className="mt-4 leading-relaxed text-white/90">
                Building next-generation mm-wave and terahertz circuits that push silicon beyond its limits.
              </p>
              <p className="mt-3 text-sm text-white/75">Cornell PhD, NSF CAREER Award, IEEE Senior Member, 40+ publications</p>
              <Link href="/team" className="mt-4 inline-block text-sm font-semibold text-uci-gold underline decoration-uci-gold/40 underline-offset-[5px] hover:decoration-current">
                Meet the team
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══════ SILICON SHOWCASE ═══════ */}
      <section id="fabricated-chips" className="relative scroll-mt-24 overflow-hidden py-20 lg:py-24 bg-background z-10 border-t border-gray-200 dark:border-gray-800">
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(0,100,164,0.08),transparent_32%),radial-gradient(circle_at_82%_64%,rgba(82,129,136,0.10),transparent_34%),linear-gradient(180deg,rgba(248,249,252,0.35),rgba(255,255,255,0.80))] dark:bg-[radial-gradient(circle_at_18%_18%,rgba(56,189,248,0.10),transparent_34%),radial-gradient(circle_at_82%_64%,rgba(255,210,0,0.07),transparent_32%),linear-gradient(180deg,rgba(9,14,23,0.72),rgba(9,14,23,0.96))]" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(0,100,164,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,100,164,0.05)_1px,transparent_1px)] bg-[size:64px_64px] opacity-70 dark:bg-[linear-gradient(rgba(125,211,252,0.07)_1px,transparent_1px),linear-gradient(90deg,rgba(125,211,252,0.07)_1px,transparent_1px)] dark:opacity-45" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* What the chips are for, in the margins beside the heading (wide screens only) */}
          <Flanked left={<VitalSigns />} right={<ThzImaging />}>
            <SectionHeader
              title="Our Fabricated Chips"
              subtitle="A selection of integrated circuits designed and fabricated by the HIE Lab, from mm-wave radars to THz transmitters."
            />
          </Flanked>
          <FilmBand id="module" className="mt-10 mb-14 [&>div]:rounded-2xl" />
          <div className="mt-10 glass-ios rounded-2xl p-2 sm:p-3">
            <ChipMarquee />
          </div>
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
            className="text-center mt-8"
          >
            <Link href="/chip-gallery" className="link-more">
              View full chip gallery
            </Link>
          </motion.div>
        </div>
      </section>

      <WaveformDivider color="blue" />

      {/* ═══════ TUTORIALS PREVIEW ═══════ */}
      <section className="relative scroll-mt-24 py-20 lg:py-24 bg-background z-10">
        <div className="absolute inset-0 pointer-events-none opacity-40 dark:opacity-20">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(0,100,164,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(0,100,164,0.1)_1px,transparent_1px)] bg-[size:40px_40px]" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Flanked left={<AntennaPattern />} right={<VcoSpectrum />}>
            <SectionHeader
              title="Measurements & Design Tutorials"
              subtitle="Videos recorded at our bench: an antenna pattern sweep, a radar target demo, a VCO measurement, and an HFSS-to-KiCad walkthrough."
            />
          </Flanked>
          {/* Each clip keeps its own shape: the two filmed upright on a phone stand
              upright either side of the two landscape ones, instead of being
              pillarboxed into identical 16:9 cards. */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="mt-12 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-[2fr_3fr_2fr] lg:grid-rows-2"
          >
            {tutorials.map((video) => (
              <Link
                key={video.id}
                href={`/measurement-tutorial#${video.anchor}`}
                className={`group relative block overflow-hidden rounded-xl bg-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uci-blue-light ${video.placement}`}
              >
                <Image
                  src={`https://img.youtube.com/vi/${video.id}/maxresdefault.jpg`}
                  alt=""
                  fill
                  unoptimized
                  sizes={video.portrait ? '(min-width: 1024px) 28vw, 50vw' : '(min-width: 1024px) 42vw, 100vw'}
                  className="object-cover transition-[filter] duration-300 group-hover:brightness-110"
                />
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded bg-black/70 px-2 py-1 text-xs font-medium tabular-nums text-white">
                  <svg aria-hidden="true" className="h-2.5 w-2.5" viewBox="0 0 10 10" fill="currentColor"><path d="M2 1v8l7-4z" /></svg>
                  <span className="sr-only">Video, </span>
                  {video.length}
                </span>
                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                  <h3 className="font-semibold leading-snug text-white [text-wrap:balance] group-hover:underline group-hover:decoration-white/50 group-hover:underline-offset-4">
                    {video.title}
                  </h3>
                  {/* An upright tile is too narrow on a phone for more than its title. */}
                  <p className={`mt-1.5 text-sm leading-snug text-white/75 [text-wrap:pretty] ${video.portrait ? 'hidden sm:block' : ''}`}>
                    {video.note}
                  </p>
                </div>
              </Link>
            ))}
          </motion.div>
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
            className="text-center mt-10"
          >
            <Link href="/measurement-tutorial" className="link-more">
              Watch full tutorials
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ═══════ FREQUENCY AXIS ═══════ */}
      <section id="frequency-axis" className="relative z-10 border-t border-gray-200 bg-background dark:border-gray-800">
        <div className="mx-auto max-w-7xl px-4 pt-20 pb-4 sm:px-6 lg:px-8 lg:pt-24">
          <SectionHeader title="From 1 GHz to 1 THz" subtitle="Each chip stands at the frequency where it works. Drag to travel along the axis." />
        </div>
        <SpectrumTour />
        <div className="bg-[#020409] pb-12 text-center">
          <Link href="/spectrum" className="text-sm font-semibold text-[#ffffff]/85 underline decoration-current/40 underline-offset-4 hover:decoration-current">
            Everything on the axis, with its papers
          </Link>
        </div>
      </section>

      {/* ═══════ RESEARCH HIGHLIGHTS ═══════ */}
      <section id="research-highlights" className="relative scroll-mt-24 py-20 lg:py-24 bg-slate-warm dark:bg-transparent z-10 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-70 dark:opacity-40">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(0,100,164,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(0,100,164,0.08)_1px,transparent_1px)] bg-[size:72px_72px]" />
          <div className="absolute inset-0 bg-[linear-gradient(115deg,transparent_0%,rgba(255,210,0,0.10)_42%,transparent_68%)]" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Flanked left={<SubThzLink />} right={<ThzSpectroscopy />}>
            <SectionHeader
              title="Research Highlights"
              subtitle="Five active research thrusts spanning circuit innovation, system design, and computational intelligence."
            />
          </Flanked>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-60px' }}
            variants={stagger}
            className="grid md:grid-cols-2 lg:grid-cols-6 gap-6 mt-12"
          >
            {researchAreas.map((area, i) => (
              <motion.div
                key={area.title}
                variants={fadeUp}
                custom={i}
                onHoverStart={() => setLiveCard(i)}
                onHoverEnd={() => setLiveCard((c) => (c === i ? null : c))}
                onFocus={() => setLiveCard(i)}
                onBlur={() => setLiveCard((c) => (c === i ? null : c))}
                className={`group relative flex flex-col overflow-hidden rounded-2xl border border-panel-line bg-white/90 backdrop-blur-xl transition-colors duration-300 dark:bg-slate-950/75 hover:border-uci-blue/40 dark:hover:border-blue-300/30 ${
                  i < 2 ? 'lg:col-span-3' : 'lg:col-span-2'
                } ${
                  i === 4 ? 'md:col-span-2 lg:col-span-2' : ''
                }`}
              >
                <div className="relative h-60 overflow-hidden border-b border-slate-200/80 bg-slate-50 dark:border-white/10 dark:bg-slate-900/80">
                  <ResearchVisual variant={area.iconVariant} />
                  {area.iconVariant === 'radar' && <RadarLiveLayer active={liveCard === i} />}
                </div>

                <div className="relative flex flex-1 flex-col p-6">
                  <p className="mb-2 text-sm font-semibold text-uci-blue dark:text-sky-300">{area.metric}</p>
                  <h3 className="mb-2 text-xl font-bold text-eng-blue transition-colors duration-300 [text-wrap:pretty] group-hover:text-uci-blue dark:text-gray-100 dark:group-hover:text-blue-300">
                    {area.title}
                  </h3>
                  <p className="mb-5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">{area.description}</p>
                  <Link
                    href={`/research#project-${area.projectId}`}
                    aria-label={`Explore ${area.title}`}
                    className="link-more mt-auto w-fit"
                  >
                    Explore {area.eyebrow}
                  </Link>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══════ LATEST NEWS ═══════ */}
      <section className="relative py-20 lg:py-24 bg-background z-10 border-t border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Flanked left={<RobotSafety />} right={<BridgeMonitoring />}>
            <SectionHeader
              title="Latest News"
              subtitle="Recent highlights and achievements from the HIE Lab."
            />
          </Flanked>

          {/* One panel, one row per item: the date is a column, not a box inside a box. */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl mx-auto"
          >
            <NewsPanel items={latestNewsItems} />
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.5 }}
            className="text-center mt-10"
          >
            <Link href="/news" className="link-more">
              View all news
            </Link>
          </motion.div>
        </div>
      </section>

      <WaveformDivider color="gold" />

      {/* ═══════ PUBLICATIONS HIGHLIGHT ═══════ */}
      <section className="relative py-20 lg:py-24 bg-slate-warm dark:bg-transparent z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(0,100,164,0.04),transparent_60%)] pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Flanked left={<AiLayout />} right={<SteepSwitching />}>
            <SectionHeader
              title="Impactful Research Output"
              subtitle="Our work is published in the most prestigious venues in electronics and computer science."
            />
          </Flanked>

          {/* Three papers with their silicon: pictures share one height, widths follow their shapes. */}
          <motion.ul
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6 }}
            className="mt-12 flex flex-col gap-10 text-left md:flex-row md:gap-6"
          >
            {selectedPapers.map(({ paper, slug, image, width, height, alt }) => (
              <li key={paper.id} style={{ flex: `${width / height} 1 0%` }} className="min-w-0">
                <Link href={`/publications/${slug}/`} className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-uci-blue-light">
                  <div className="overflow-hidden rounded-xl border border-panel-line">
                    <Image src={image} alt={alt} width={width} height={height} sizes="(min-width: 768px) 480px, 100vw" className="h-auto w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]" />
                  </div>
                  <p className="mt-4 text-sm font-semibold text-uci-blue dark:text-sky-300">{paper.venue}, {paper.year}</p>
                  <h3 className="mt-1 font-sans text-base font-semibold leading-snug text-eng-blue underline-offset-4 group-hover:underline dark:text-gray-100">
                    {paper.title}
                  </h3>
                </Link>
              </li>
            ))}
          </motion.ul>

          {/* Venue names as type, in their own casing (NeurIPS, not NEURIPS). */}
          <motion.ul
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.6 }}
            className="mt-12 mb-12 flex flex-wrap items-baseline justify-center gap-x-10 gap-y-4"
          >
            {venues.map((venue) => (
              <li key={venue} className="text-xl font-semibold tracking-tight text-eng-blue/75 sm:text-2xl dark:text-slate-300">
                {venue}
              </li>
            ))}
          </motion.ul>

          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
          >
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
              <Link href="/publications" className="btn btn-outline">
                Browse All Publications
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══════ THE EXPERIMENTS ═══════ */}
      <div className="relative z-10 border-t border-gray-200 bg-background dark:border-gray-800"><ExploreStrip /></div>

      {/* ═══════ THE PAGE CLOCKS ITS READER ═══════ */}
      <section className="relative z-10 border-t border-gray-200 bg-background dark:border-gray-800">
        <ScrollDoppler />
      </section>

      {/* ═══════ JOIN US CTA ═══════ */}
      <section className="relative py-24 lg:py-32 bg-gradient-to-br from-eng-blue via-navy to-eng-blue overflow-hidden z-10">
        {/* Decorative elements */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-0 w-96 h-96 rounded-full -translate-x-1/2 -translate-y-1/2" style={{ background: 'radial-gradient(circle, rgba(0,100,164,0.2) 0%, transparent 70%)' }} />
          <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full translate-x-1/3 translate-y-1/3" style={{ background: 'radial-gradient(circle, rgba(255,210,0,0.1) 0%, transparent 70%)' }} />
        </div>
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none">
          <svg width="100%" height="100%">
            <pattern id="cta-grid" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
              <circle cx="20" cy="20" r="1" fill="white" />
            </pattern>
            <rect width="100%" height="100%" fill="url(#cta-grid)" />
          </svg>
        </div>

        {/* Floating chip die photos — decorative CTA background */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <Image
            src="/images/chips/die/49-63-ghz-fmcw-radar.png"
            alt=""
            width={240}
            height={240}
            className="absolute top-[8%] left-[3%] opacity-[0.07] blur-sm rotate-[-10deg]"
          />
          <Image
            src="/images/chips/die/920-ghz-quadrupler.png"
            alt=""
            width={220}
            height={220}
            className="absolute bottom-[6%] right-[4%] opacity-[0.06] blur-sm rotate-[8deg]"
          />
        </div>

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
          >
            <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-white mb-4">
              Join the HIE Lab
            </h2>
            <p className="text-lg text-white/70 max-w-2xl mx-auto mb-10 leading-relaxed">
              We are looking for passionate and talented researchers at all levels, from
              PhD and MS students to undergraduates, to push the boundaries of high-speed
              electronics.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link href="/available-positions" className="btn btn-lg btn-gold">
                View Open Positions
              </Link>
              <Link href="/contact" className="btn btn-lg btn-on-dark">
                Contact Us
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </main>
  );
}
// Triggering deployment v2
