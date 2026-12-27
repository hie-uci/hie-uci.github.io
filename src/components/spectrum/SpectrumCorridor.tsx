'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import Image from 'next/image';
import Link from '@/components/Link';
import { useInView } from 'framer-motion';
import ThreeCanvas from '@/components/rf/three/ThreeCanvas';
import type { StageRuntime } from '@/components/rf/three/stageRuntime';
import { axisAlong, bandText, type SpectrumWork } from '@/data/spectrumWorks';
import { airAbsorption, bandName, formatAbsorption, formatFrequency, formatWavelength, ghzAt } from '@/lib/spectrum';
import { useMotionMode } from '@/lib/useMotionMode';
import { CorridorScene } from './corridorScene';
import SpectrumMap from './SpectrumMap';

/** Where the opening glide stops: the 49–63 GHz radar, on the slope of the oxygen line. */
const START = '49-63-ghz-fmcw-radar';
/** Seconds a tour rests at each work. */
const REST = 1.7;
/** Pixels of dragging that move one work. */
const DRAG = 170;

const ARROW = 'flex h-11 w-11 items-center justify-center rounded-full border border-[#ffffff]/25 bg-black/40 text-[#ffffff]/85 transition-colors hover:border-[#ffffff]/60 hover:text-[#ffffff] disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uci-gold';

function Arrow({ dir, onClick, disabled }: { dir: 'left' | 'right'; onClick: () => void; disabled: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={dir === 'left' ? 'Lower frequency' : 'Higher frequency'} className={ARROW}>
      <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d={dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
      </svg>
    </button>
  );
}

interface SpectrumCorridorProps {
  works: SpectrumWork[];
  /** Travel up and down the axis unasked, in a lower box and with less text, until the visitor takes over. */
  tour?: boolean;
}

/** Ride along the frequency axis past the lab's work, with the absorption of the atmosphere as the landscape. */
export default function SpectrumCorridor({ works, tour = false }: SpectrumCorridorProps) {
  const last = works.length - 1;
  const still = useMotionMode() === 'reduced';
  const boxRef = useRef<HTMLDivElement>(null);
  const seen = useInView(boxRef, { once: true, amount: 0.4 });
  const [runtime, setRuntime] = useState<StageRuntime | null>(null);
  const onReady = useCallback((rt: StageRuntime | null) => setRuntime(rt), []);
  const sceneRef = useRef<CorridorScene | null>(null);
  /** Position between works as shown, and where it is heading. The glide in is slower than a visitor's own moves. */
  const at = useRef(0);
  const goal = useRef(0);
  const pace = useRef(tour ? 3 : 1.1);
  const [touring, setTouring] = useState(tour);
  /** The tour waits while the pointer or the focus is on the text and its links. */
  const held = useRef(false);
  const rest = useRef({ time: 0, dir: 1 });
  const [shown, setShown] = useState(0);
  const drag = useRef<{ x: number; from: number } | null>(null);

  useEffect(() => {
    if (!runtime) return;
    const scene = new CorridorScene(runtime, works);
    sceneRef.current = scene;
    scene.show(at.current);
    const stop = runtime.onFrame((_, dt) => {
      const gap = goal.current - at.current;
      if (Math.abs(gap) > 0.0005) {
        at.current += gap * (1 - Math.exp(-dt * pace.current));
        setShown(at.current);
      }
      scene.show(at.current);
    });
    return () => {
      stop();
      scene.dispose();
      sceneRef.current = null;
    };
  }, [runtime, works]);

  const go = useCallback(
    (u: number) => {
      goal.current = Math.min(last, Math.max(0, u));
      pace.current = 5;
      setTouring(false);
      if (still || !runtime) {
        at.current = goal.current;
        setShown(at.current);
        sceneRef.current?.show(at.current);
        runtime?.invalidate();
      }
    },
    [last, runtime, still],
  );

  const opened = useRef(false);
  useEffect(() => {
    if (!seen || opened.current || !runtime) return;
    opened.current = true;
    if (!tour && goal.current === 0) goal.current = works.findIndex((w) => w.id === START);
  }, [seen, runtime, tour, works]);

  useEffect(() => {
    if (!runtime || !touring || !seen) return;
    pace.current = 3;
    return runtime.onFrame((_, dt) => {
      const r = rest.current;
      if (held.current || Math.abs(goal.current - at.current) > 0.02) return;
      r.time += dt;
      if (r.time < REST) return;
      r.time = 0;
      if (goal.current >= last) r.dir = -1;
      if (goal.current <= 0) r.dir = 1;
      goal.current = Math.round(goal.current) + r.dir;
    });
  }, [runtime, touring, seen, last]);

  const active = Math.round(shown);
  const work = works[active];
  const axis = axisAlong(works, shown);
  const ghz = ghzAt(axis);
  const step = (by: number) => go(Math.round(goal.current) + by);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    // Capturing the pointer would take the click away from links, buttons and the bands of the map.
    if ((e.target as Element).closest('a, button, svg')) return;
    drag.current = { x: e.clientX, from: at.current };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current) go(drag.current.from - (e.clientX - drag.current.x) / DRAG);
  };
  const onPointerUp = () => {
    if (drag.current) go(Math.round(goal.current));
    drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    step(e.key === 'ArrowLeft' ? -1 : 1);
  };

  return (
    <div
      ref={boxRef}
      role="group"
      aria-label="The lab's work along the frequency axis. Use the left and right arrow keys."
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className={`relative ${tour ? 'h-full' : 'h-[820px] sm:h-[860px]'} cursor-grab touch-pan-y select-none overflow-hidden bg-[#020409] text-[#ffffff] outline-none active:cursor-grabbing [&:focus-visible]:outline-2 [&:focus-visible]:-outline-offset-4 [&:focus-visible]:outline-uci-gold`}
    >
      <div className={`absolute inset-x-0 top-0 ${tour ? 'h-[450px] sm:h-[480px]' : 'h-[520px] sm:h-[590px]'}`}>
        <ThreeCanvas
          init={{ cameraPosition: [0, 5.2, 14], target: [0, 2.55, -4], fov: 34, orbit: false, requireGpu: true }}
          onReady={onReady}
          label="Chips standing along a frequency axis in front of the absorption of the atmosphere"
          className="pointer-events-none"
          fallback={
            work.chip ? (
              <div className="absolute inset-0 flex items-center justify-center pt-24">
                <Image src={work.chip.image} alt="" width={work.chip.width} height={work.chip.height} sizes="400px" className="h-auto max-h-56 w-auto rounded" />
              </div>
            ) : null
          }
        />
      </div>
      <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#020409] from-85% to-transparent ${tour ? 'h-[200px]' : 'h-[330px] sm:h-[300px]'}`} />

      <div className="pointer-events-none absolute inset-x-0 top-8 px-4 text-center sm:top-10">
        <p className="readout text-5xl font-semibold tracking-tight sm:text-6xl">{formatFrequency(ghz)}</p>
        <p className="mt-3 text-sm text-[#9fb4cc]">
          <span className="whitespace-nowrap">
            {bandName(ghz)}, wavelength {formatWavelength(ghz)},
          </span>{' '}
          <span className="whitespace-nowrap">clear air absorbs {formatAbsorption(airAbsorption(ghz))}</span>
        </p>
      </div>

      {tour && runtime && !still && (
        <button type="button" onClick={() => setTouring((on) => !on)} className="absolute right-4 top-4 rounded-md px-3 py-2 text-sm font-medium text-[#ffffff]/80 hover:text-[#ffffff] focus-visible:outline-2 focus-visible:outline-uci-gold sm:right-6">
          {touring ? 'Pause' : 'Play'}
          <span className="sr-only"> the tour along the frequency axis</span>
        </button>
      )}

      <div
        onPointerEnter={(e) => (held.current = e.pointerType === 'mouse')}
        onPointerLeave={() => (held.current = false)}
        onFocus={() => (held.current = true)}
        onBlur={() => (held.current = false)}
        className={`absolute inset-x-0 bottom-0 mx-auto flex max-w-6xl flex-col px-4 pb-6 sm:px-6 ${tour ? 'gap-8' : 'gap-7'}`}
      >
        <div className="flex items-center justify-between gap-3">
          <Arrow dir="left" onClick={() => step(-1)} disabled={active === 0} />
          {tour ? (
            <div className="flex min-h-[5.5rem] min-w-0 flex-1 flex-col justify-end text-center" aria-live={touring ? 'off' : 'polite'}>
              <p className="font-mono text-sm font-medium text-uci-gold">{bandText(work.bands)}</p>
              <p className="mt-1.5 text-xl font-semibold leading-snug sm:text-2xl">
                {work.chip ? (
                  <Link href={`/chip-gallery/${work.chip.slug}`} className="underline decoration-current/30 underline-offset-4 hover:decoration-current">
                    {work.name}
                  </Link>
                ) : (
                  work.name
                )}
              </p>
            </div>
          ) : (
            <div className="min-h-[13.5rem] min-w-0 max-w-2xl flex-1 text-center sm:min-h-[9rem]" aria-live="polite">
              <p className="font-mono text-sm font-medium text-uci-gold">{bandText(work.bands)}</p>
              <h2 className="mt-1.5 text-xl font-semibold leading-snug sm:text-2xl">{work.name}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#ffffff]/80 sm:text-base">{work.text}</p>
              <p className="mt-3 flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm font-semibold">
                {work.chip && (
                  <Link href={`/chip-gallery/${work.chip.slug}`} className="underline decoration-current/40 underline-offset-4 hover:decoration-current">
                    See the chip
                  </Link>
                )}
                {work.papers.map((p) => (
                  <a key={p.id} href={p.link} target="_blank" rel="noopener noreferrer" className="underline decoration-current/40 underline-offset-4 hover:decoration-current">
                    {p.venue}, {p.year}
                    <span className="sr-only">: {p.title} (opens in a new tab)</span>
                  </a>
                ))}
              </p>
            </div>
          )}
          <Arrow dir="right" onClick={() => step(1)} disabled={active === last} />
        </div>
        <SpectrumMap works={works} active={active} axis={axis} onPick={go} />
      </div>
    </div>
  );
}
