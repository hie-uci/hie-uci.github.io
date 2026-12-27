'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import Image from 'next/image';
import { useMotionValueEvent, useScroll } from 'framer-motion';
import Link from '@/components/Link';
import ThreeCanvas from '@/components/rf/three/ThreeCanvas';
import type { StageRuntime } from '@/components/rf/three/stageRuntime';
import { axisAlong, bandText, type SpectrumWork } from '@/data/spectrumWorks';
import { airAbsorption, bandName, formatAbsorption, formatFrequency, formatWavelength, ghzAt } from '@/lib/spectrum';
import { useMotionMode } from '@/lib/useMotionMode';
import { CorridorScene } from './corridorScene';
import SpectrumMap from './SpectrumMap';

/** Half of the way between two chips the scene rests, so each one faces the visitor for a while. */
function rest(u: number): number {
  const i = Math.floor(u);
  const f = Math.min(1, Math.max(0, (u - i - 0.25) * 2));
  return i + f * f * (3 - 2 * f);
}

interface RideStageProps {
  works: SpectrumWork[];
  /** The tall box whose scrolling drives the ride. */
  track: RefObject<HTMLDivElement | null>;
}

export default function RideStage({ works, track }: RideStageProps) {
  const last = works.length - 1;
  const still = useMotionMode() === 'reduced';
  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] });
  const [runtime, setRuntime] = useState<StageRuntime | null>(null);
  const onReady = useCallback((rt: StageRuntime | null) => setRuntime(rt), []);
  const sceneRef = useRef<CorridorScene | null>(null);
  /** Position between chips as shown, and where the scrolling puts it. */
  const at = useRef(0);
  const goal = useRef(0);
  const [shown, setShown] = useState(0);

  const follow = useCallback(
    (progress: number) => {
      const u = progress * last;
      goal.current = still ? Math.round(u) : rest(u);
      if (!still && runtime) return;
      at.current = goal.current;
      setShown(at.current);
      sceneRef.current?.show(at.current);
      runtime?.invalidate();
    },
    [last, runtime, still],
  );
  useMotionValueEvent(scrollYProgress, 'change', follow);

  useEffect(() => {
    if (!runtime) return;
    const scene = new CorridorScene(runtime, works);
    sceneRef.current = scene;
    scene.show(at.current);
    const stop = runtime.onFrame((_, dt) => {
      const gap = goal.current - at.current;
      if (Math.abs(gap) < 0.0005) return;
      at.current += gap * (1 - Math.exp(-dt * 9));
      setShown(at.current);
      scene.show(at.current);
    });
    return () => {
      stop();
      scene.dispose();
      sceneRef.current = null;
    };
  }, [runtime, works]);

  const scrollTo = (i: number) => {
    const box = track.current;
    if (!box) return;
    const top = box.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (i / last) * (box.offsetHeight - window.innerHeight), behavior: still ? 'instant' : 'smooth' });
  };

  const active = Math.round(shown);
  const work = works[active];
  const axis = axisAlong(works, shown);
  const ghz = ghzAt(axis);

  return (
    <>
      <div className="absolute inset-x-0 top-20 bottom-[13rem] sm:bottom-[12.5rem] lg:top-28 [@media(max-height:760px)]:top-28">
        <ThreeCanvas
          init={{ cameraPosition: [0, 5.2, 14], target: [0, 2.55, -4], fov: 34, orbit: false, requireGpu: true }}
          onReady={onReady}
          label="Chips standing along a frequency axis in front of the absorption of the atmosphere"
          className="pointer-events-none"
          fallback={
            work.chip ? (
              <div className="absolute inset-0 flex items-center justify-center pt-28">
                <Image src={work.chip.image} alt="" width={work.chip.width} height={work.chip.height} sizes="400px" className="h-auto max-h-56 w-auto rounded" />
              </div>
            ) : null
          }
        />
      </div>

      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-[#020409] from-70% to-transparent lg:h-64 [@media(max-height:760px)]:h-52" />
      <div className="pointer-events-none absolute inset-x-0 top-24 px-4 text-center lg:top-32 [@media(max-height:760px)]:top-[4.75rem] lg:[@media(max-height:760px)]:top-[7.5rem]">
        <p className="readout text-5xl font-semibold tracking-tight sm:text-6xl [@media(max-height:760px)]:text-4xl">{formatFrequency(ghz)}</p>
        <p className="mt-3 text-sm text-[#9fb4cc] [@media(max-height:760px)]:mt-1.5">
          <span className="whitespace-nowrap">
            {bandName(ghz)}, wavelength {formatWavelength(ghz)},
          </span>{' '}
          <span className="whitespace-nowrap">clear air absorbs {formatAbsorption(airAbsorption(ghz))}</span>
        </p>
      </div>

      <div className="absolute inset-x-0 bottom-0 mx-auto max-w-6xl px-4 pb-6 sm:px-6">
        <div className="mb-9 text-center">
          <p className="font-mono text-sm font-medium text-uci-gold">{bandText(work.bands)}</p>
          {work.chip && (
            <Link href={`/chip-gallery/${work.chip.slug}`} className="mt-1.5 inline-block text-xl font-semibold leading-snug underline decoration-current/30 underline-offset-4 hover:decoration-current sm:text-2xl">
              {work.name}
            </Link>
          )}
        </div>
        <SpectrumMap works={works} active={active} axis={axis} onPick={scrollTo} />
      </div>
    </>
  );
}
