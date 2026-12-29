'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import dynamic from 'next/dynamic';
import { useInView } from 'framer-motion';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import Contained from '@/components/Contained';
import Lightbox from '@/components/Lightbox';
import { diePhotoOf, type Chip } from '@/data/chips';
import type { ChipTour as Tour, FlowKind } from '@/data/chipTours';
import { BASE_PATH } from '@/lib/basePath';
import type { Cut } from '@/lib/chipViews';
import { imageVariant } from '@/lib/imageLoader';
import { placeTags } from '@/lib/tagLayout';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { useMotionMode } from '@/lib/useMotionMode';
import DiePhoto from './DiePhoto';

const ChipCanvas = dynamic(() => import('./ChipCanvas'), { ssr: false });

type Point = { x: number; y: number };
/** What is drawn on the two pictures of the whole chip: where each part is seen, and the ways of the signal. All as shares from the left and the top. */
export type Marks = Record<Cut, { tags: Point[]; flows: { kind: FlowKind; points: Point[] }[] }>;

interface ChipTourProps {
  chip: Chip;
  tour: Tour;
  marks: Marks;
}

/** Size of the pictures the tags are laid out for, and the letters' width and height there, in px. */
const TAGS = { wide: { width: 1440, height: 800, letter: 8.2, line: 26 }, tall: { width: 390, height: 488, letter: 7, line: 22 } } as const;
const ROUND = 'grid size-11 place-items-center rounded-full border border-[#ffffff]/25 text-[#ffffff] transition-colors hover:border-[#ffffff]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffffff]';
const readingTime = (text: string) => Math.min(11500, 3400 + 40 * text.length);
/** Long values, such as a range with its unit, are set smaller, so that they stay on one line. */
const valueSize = (value: string) => (value.length > 12 ? 'text-[13px] [--size:0.65]' : value.length > 9 ? 'text-[15px] [--size:0.77]' : 'text-lg [--size:1]');
const picture = (slug: string, cut: Cut, stop: number, size: '' | '-s' | '-l' = '') => `${BASE_PATH}/chips3d/stills/${slug}/${cut}-${stop}${size}.webp`;

/** The path-traced picture of one stop, in the shape that suits the screen. */
function Still({ slug, stop, shown, alt }: { slug: string; stop: number; shown: boolean; alt: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <picture className={`absolute inset-0 transition-opacity ${shown && loaded ? 'opacity-100 duration-500' : 'opacity-0 duration-200'}`}>
      <source media="(min-width: 1024px)" srcSet={`${picture(slug, 'wide', stop, '-s')} 1200w, ${picture(slug, 'wide', stop)} 2400w, ${picture(slug, 'wide', stop, '-l')} 3840w`} sizes="100vw" />
      <img src={picture(slug, 'tall', stop)} alt={shown ? alt : ''} onLoad={() => setLoaded(true)} decoding="async" className="h-full w-full" />
    </picture>
  );
}

/** `start` in seconds: the reference sets off first, then what is sent, then the echo; lines of one kind run in step. */
const FLOWS: Record<FlowKind, { colour: string; name: string; start: number }> = {
  out: { colour: '#ffd200', name: 'Sent', start: -3 },
  back: { colour: '#5cc8ff', name: 'Received', start: -1.6 },
  reference: { colour: '#ffffff', name: 'Reference', start: 0 },
};

/** Light runs along the lines of the chip, the way the signal does, while somebody can see it. */
function Flows({ marks, cut, shown, watched }: { marks: Marks; cut: Cut; shown: boolean; watched: boolean }) {
  const { width, height } = TAGS[cut];
  return (
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className={`absolute inset-0 h-full w-full overflow-visible fill-none transition-opacity duration-700 ${cut === 'wide' ? 'hidden lg:block' : 'lg:hidden'} ${shown ? 'opacity-100' : 'opacity-0'}`}>
      {marks[cut].flows.map(({ kind, points }) => {
        const d = `M${points.map(({ x, y }) => `${(x * width).toFixed(1)} ${(y * height).toFixed(1)}`).join('L')}`;
        const line = { d, stroke: FLOWS[kind].colour, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
        return (
          <g key={d}>
            <path {...line} stroke="#05070c" strokeOpacity={0.5} strokeWidth={cut === 'wide' ? 4.6 : 3} />
            <path {...line} strokeOpacity={0.8} strokeWidth={cut === 'wide' ? 1.6 : 1.1} />
            <path {...line} pathLength={100} strokeDasharray="6 200" strokeWidth={cut === 'wide' ? 4 : 2.6} className="animate-[signal_4.2s_linear_infinite] motion-reduce:hidden" style={{ animationDelay: `${FLOWS[kind].start}s`, animationPlayState: shown && watched ? 'running' : 'paused', filter: `drop-shadow(0 0 5px ${FLOWS[kind].colour})` }} />
          </g>
        );
      })}
    </svg>
  );
}

function Tags({ tour, marks, cut, shown, onChoose }: { tour: Tour; marks: Marks; cut: Cut; shown: boolean; onChoose: (stop: number) => void }) {
  const { width, height, letter, line } = TAGS[cut];
  const spots = marks[cut].tags.map(({ x, y }, i) => ({ x: x * width, y: y * height, w: tour.parts[i].tag.length * letter + 14, h: line }));
  const places = placeTags(spots, width, height, cut === 'wide' ? 40 : 26);
  const share = (v: number, of: number) => `${((100 * v) / of).toFixed(2)}%`;
  return (
    <div className={`absolute inset-0 transition-opacity duration-500 ${cut === 'wide' ? 'hidden lg:block' : 'lg:hidden'} ${shown ? 'opacity-100' : 'pointer-events-none opacity-0'}`} aria-hidden="true">
      <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 h-full w-full overflow-visible">
        {places.map((p, i) => (
          <g key={tour.parts[i].id} stroke="#ffffff" fill="#ffffff">
            <path d={`M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${spots[i].x.toFixed(1)} ${spots[i].y.toFixed(1)}`} strokeOpacity={0.55} strokeWidth={1} vectorEffect="non-scaling-stroke" />
            <circle cx={spots[i].x.toFixed(1)} cy={spots[i].y.toFixed(1)} r={cut === 'wide' ? 2.6 : 2} stroke="none" />
          </g>
        ))}
      </svg>
      {places.map((p, i) => (
        <button
          key={tour.parts[i].id}
          type="button"
          tabIndex={-1}
          onClick={() => onChoose(i + 1)}
          className="pointer-events-auto absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-[3px] bg-[#05070c]/55 px-1.5 py-0.5 text-[11px] font-semibold leading-tight text-[#ffffff] hover:text-uci-gold lg:text-sm"
          style={{ left: share(p.x, width), top: share(p.y, height) }}
        >
          {tour.parts[i].tag}
        </button>
      ))}
    </div>
  );
}

interface Words {
  title: string;
  text: string;
  circuit?: string;
  facts: { value: string; label: string }[];
  /** On the whole chip: which ways of the signal the picture shows. */
  flows?: FlowKind[];
  note?: string;
}

function Caption({ words }: { words: Words }) {
  return (
    <div className="rise-in">
      <h3 className="tour-title text-[1.75rem] font-semibold leading-tight text-[#ffffff] [text-wrap:balance]">{words.title}</h3>
      <p className="tour-text mt-3 text-[17px] leading-relaxed text-[#c3cedd] lg:mt-[2cqh]">{words.text}</p>
      {words.circuit && (
        <p className="tour-circuit mt-3 text-sm leading-relaxed text-[#9fb0c6] lg:mt-[1.4cqh]">
          <span className="font-semibold text-[#dbe4ef]">Circuit</span> {words.circuit}
        </p>
      )}
      {words.flows && (
        <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#c3cedd]">
          {words.flows.map((kind) => (
            <li key={kind} className="flex items-center gap-2.5">
              <span aria-hidden="true" className="h-0.5 w-7 rounded-full" style={{ background: FLOWS[kind].colour }} />
              {words.flows?.length === 1 ? 'The way of the signal' : FLOWS[kind].name}
            </li>
          ))}
        </ul>
      )}
      {words.note && <p className="mt-4 text-xs leading-snug text-[#9fb0c6]">{words.note}</p>}
      {words.facts.length > 0 && (
        <dl className="tour-facts mt-4 grid grid-cols-3 gap-x-4 gap-y-3 lg:mt-[2.6cqh]">
          {words.facts.map((f) => (
            <div key={f.label} className="tour-fact flex flex-col-reverse justify-end">
              <dt className="tour-label mt-1 text-xs leading-snug text-[#9fb0c6]">{f.label}</dt>
              <dd className={`tour-value font-[family-name:var(--font-montserrat)] whitespace-nowrap font-semibold tabular-nums text-uci-gold ${valueSize(f.value)}`}>{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

/**
 * A chip explained part by part. It opens with the die photograph, out of which the 3D model stands up. Path-traced pictures show
 * each stop; where the browser can, a live view under them flies from one to the next and can be turned by hand.
 */
export default function ChipTour({ chip, tour, marks }: ChipTourProps) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const photoBox = useRef<HTMLDivElement>(null);
  const index = useRef<HTMLOListElement>(null);
  const near = useInView(section, { once: true, margin: '400px 0px' });
  const watched = useInView(stage, { amount: 0.6 });
  const wide = useMediaQuery('(min-width: 1024px)');
  const calm = useMotionMode() === 'reduced';
  const [stop, setStop] = useState(0);
  /** `opening` is the photograph before the model has stood up; `photo` is when somebody asked for it. */
  const [view, setView] = useState<'opening' | 'photo' | 'model'>('opening');
  const [playing, setPlaying] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  /** The live view: not there yet, working, or not to be had. */
  const [live, setLive] = useState<'waiting' | 'working' | 'none'>('waiting');
  /** Where the live camera rests (-1: the flat photo), or null on the way. */
  const [rest, setRest] = useState<number | null>(0);
  const touched = useRef(false);

  const photo = view !== 'model';
  const die = diePhotoOf(chip);
  const last = tour.parts.length;
  const stops: Words[] = useMemo(() => [{ title: 'What is on the chip', text: tour.lead, note: 'A simplified 3D model. Widths and heights are not to scale.', facts: [], flows: (['out', 'back', 'reference'] as const).filter((kind) => marks.wide.flows.some((f) => f.kind === kind)) }, ...tour.parts.map((p) => ({ title: p.name, text: p.text, circuit: p.circuit, facts: p.facts }))], [tour, marks]);
  const settled = live === 'working' ? rest : photo ? -1 : stop;

  const choose = useCallback((next: number) => setStop(((next % (last + 1)) + last + 1) % (last + 1)), [last]);
  const byHand = (next: number) => {
    touched.current = true;
    setPlaying(false);
    setView((v) => (v === 'opening' ? 'model' : v));
    choose(next);
  };

  // The model stands up once the photograph has been seen for a moment; without a live view its picture takes over.
  useEffect(() => {
    if (view !== 'opening' || !watched || (live === 'waiting' && !calm)) return;
    const timer = setTimeout(() => setView('model'), calm ? 0 : 900);
    return () => clearTimeout(timer);
  }, [view, watched, live, calm]);

  // The tour then starts by itself once, if nobody has touched it.
  useEffect(() => {
    if (!watched || calm || view !== 'model') return;
    const timer = setTimeout(() => {
      if (touched.current) return;
      touched.current = true;
      setPlaying(true);
    }, 2600);
    return () => clearTimeout(timer);
  }, [watched, calm, view]);

  // On a phone the row of names is wider than the screen: it follows the tour. The page itself stays where it is.
  useEffect(() => {
    const [row, item] = [index.current, index.current?.children[stop]];
    if (row && item) row.scrollTo({ left: row.scrollLeft + item.getBoundingClientRect().left - row.getBoundingClientRect().left - 20, behavior: calm ? 'auto' : 'smooth' });
  }, [stop, calm]);

  const goOn = () => {
    choose(stop + 1);
    if (stop === last) setPlaying(false);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    byHand(stop + (e.key === 'ArrowRight' ? 1 : -1));
  };

  const photoAt = useCallback(() => {
    const [outer, inner] = [stage.current?.getBoundingClientRect(), photoBox.current?.getBoundingClientRect()];
    if (!outer?.width || !inner) return { x: 0.4, y: 0.1, w: 0.5, h: 0.8 };
    return { x: (inner.left - outer.left) / outer.width, y: (inner.top - outer.top) / outer.height, w: inner.width / outer.width, h: inner.height / outer.height };
  }, []);
  const onArrive = useCallback((at: number) => {
    setLive('working');
    setRest(at);
  }, []);
  const onLeave = useCallback(() => setRest(null), []);
  const onFail = useCallback(() => setLive('none'), []);

  // Only the neighbours are kept: each picture takes about 13 MB once it is unpacked.
  const pictures = near ? [...new Set([0, Math.max(0, stop - 1), stop, Math.min(last, stop + 1)])].sort((a, b) => a - b) : [];

  return (
    <section ref={section} aria-labelledby="parts" onKeyDown={onKey} className="relative overflow-hidden bg-[#05070c] text-[#f1f5f9]">
      <h2 id="parts" className="sr-only">Parts of the chip</h2>
      <div className="tour relative">
        <div ref={stage} className="tour-picture relative overflow-hidden [container-type:size]">
          {near && live !== 'none' && (
            <Contained onFail={onFail}>
              <ChipCanvas slug={chip.slug} name={chip.name} image={die.image} parts={tour.parts} cut={wide ? 'wide' : 'tall'} stop={photo ? -1 : stop} photoAt={photoAt} onArrive={onArrive} onLeave={onLeave} onFail={onFail} />
            </Contained>
          )}
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-[max(100cqh,125cqw)] w-[max(100cqw,80cqh)] -translate-x-1/2 -translate-y-1/2 lg:h-[max(100cqh,55.556cqw)] lg:w-[max(100cqw,180cqh)]">
            {pictures.map((k) => (
              <Still
                key={k}
                slug={chip.slug}
                stop={k}
                shown={settled === k}
                alt={k === 0 ? `The ${chip.name} as a simplified 3D model` : `Close-up of the ${tour.parts[k - 1].name.toLowerCase()}`}
              />
            ))}
            {(['wide', 'tall'] as const).map((cut) => <Flows key={cut} marks={marks} cut={cut} shown={settled === 0} watched={watched} />)}
            {(['wide', 'tall'] as const).map((cut) => <Tags key={cut} tour={tour} marks={marks} cut={cut} shown={settled === 0} onChoose={byHand} />)}
          </div>
          <div className={`absolute inset-x-5 bottom-5 top-4 grid place-items-center [container-type:size] transition-opacity duration-300 lg:bottom-28 lg:left-[37%] lg:right-[3%] lg:top-10 ${settled === -1 ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
            <div ref={photoBox} style={{ width: `min(100cqw, calc(100cqh * ${(die.width / die.height).toFixed(4)}))` }}>
              <DiePhoto chip={chip} parts={tour.parts} active={stop - 1} onChoose={(i) => byHand(i + 1)} />
            </div>
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 hidden w-[52%] bg-[linear-gradient(90deg,rgba(5,7,12,.92)_30%,rgba(5,7,12,.55)_66%,transparent)] lg:block" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-44 bg-[linear-gradient(0deg,rgba(5,7,12,.95)_45%,transparent)] lg:block" />
        </div>

        <ol ref={index} aria-label="Parts of the chip" className="relative mt-4 flex snap-x scroll-px-5 gap-4 overflow-x-auto px-5 pb-5 [scrollbar-width:none] lg:absolute lg:inset-x-[max(4vw,1.5rem)] lg:bottom-0 lg:mt-0 lg:gap-5 lg:px-0 lg:pb-7">
          {stops.map((s, k) => (
            <li key={s.title} className="min-w-[7.5rem] flex-1 snap-start lg:min-w-0">
              <button type="button" aria-current={k === stop ? 'step' : undefined} onClick={() => byHand(k)} className={`group w-full pt-0 text-left text-sm leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffffff] ${k === stop ? 'font-semibold text-[#ffffff]' : 'text-[#9fb0c6] hover:text-[#ffffff]'}`}>
                <span aria-hidden="true" className="mb-3 block h-0.5 overflow-hidden bg-[#ffffff]/20">
                  {k === stop && (
                    <span
                      key={`${stop} ${playing}`}
                      onAnimationEnd={goOn}
                      className={`block h-full origin-left bg-uci-gold ${playing ? 'animate-[fill-line_var(--read)_linear_both]' : ''}`}
                      style={{ '--read': `${readingTime(s.text)}ms`, animationPlayState: watched && (settled !== null) ? 'running' : 'paused' } as CSSProperties}
                    />
                  )}
                </span>
                {k === 0 ? 'Whole chip' : s.title}
              </button>
            </li>
          ))}
        </ol>

        {/* On a phone the buttons stay right under the picture and the words, long or short, come last. */}
        <div className="pointer-events-none relative flex flex-col-reverse px-5 pb-6 lg:absolute lg:bottom-28 lg:left-[max(4vw,1.5rem)] lg:top-8 lg:w-[min(31vw,440px)] lg:flex-col lg:justify-center lg:p-0">
          <div aria-live={playing ? 'off' : 'polite'} className="mt-6 min-h-[18.5rem] lg:mt-0 lg:min-h-0">
            <Caption key={stop} words={stops[stop]} />
          </div>
          <div className="pointer-events-auto flex flex-wrap items-center gap-2 lg:mt-[min(3.4cqh,2rem)] lg:gap-2.5">
            <button type="button" className={ROUND} aria-label="Previous part" onClick={() => byHand(stop - 1)}><ChevronLeft className="size-5" aria-hidden="true" /></button>
            {!calm && (
              <button type="button" className={ROUND} aria-label={playing ? 'Pause the tour' : 'Play the tour'} onClick={() => { touched.current = true; setPlaying((p) => !p); }}>
                {playing ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
              </button>
            )}
            <button type="button" className={ROUND} aria-label="Next part" onClick={() => byHand(stop + 1)}><ChevronRight className="size-5" aria-hidden="true" /></button>
            <button type="button" aria-pressed={view === 'photo'} onClick={() => { touched.current = true; setPlaying(false); setView(view === 'photo' ? 'model' : 'photo'); }} className="min-h-11 rounded-full border border-[#ffffff]/25 px-5 text-sm font-semibold text-[#ffffff] transition-colors hover:border-[#ffffff]/70">
              {view === 'photo' ? 'Back to 3D' : 'The real photograph'}
            </button>
            {view === 'photo' && <button type="button" onClick={() => setZoomed(true)} className="min-h-11 text-sm font-semibold text-[#ffffff] underline decoration-current/40 underline-offset-4 hover:decoration-current">Full size</button>}
          </div>
        </div>
      </div>
      <Lightbox isOpen={zoomed} onClose={() => setZoomed(false)} src={imageVariant(die.image, 1600)} alt={`Die photograph of the ${chip.name}`} title={chip.name} description={chip.process} />
    </section>
  );
}
