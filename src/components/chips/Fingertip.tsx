'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from '@/components/Link';
import { chips } from '@/data/chips';
import { FINGERTIP } from '@/data/fingertip';
import { BASE_PATH } from '@/lib/basePath';
import { imageVariant } from '@/lib/imageLoader';
import { useMotionMode } from '@/lib/useMotionMode';
import { FingertipScene, type FingertipDie } from './fingertipScene';

const DIES: FingertipDie[] = FINGERTIP.map((f) => {
  const chip = chips.find((c) => c.slug === f.slug);
  if (!chip) throw new Error(`No chip has the slug "${f.slug}"; fix src/data/fingertip.ts.`);
  return { ...f, src: imageVariant(chip.image, 1600), ratio: chip.height / chip.width, blocks: chip.blocks };
});
const BUTTON = 'min-h-11 rounded-md border border-[#ffffff]/30 bg-[#060a12]/50 px-4 text-sm font-semibold text-[#ffffff] hover:border-[#ffffff]';

/** All dies of known size on one fingertip. It opens inside a coil and pulls back; a die can be flown to and read. */
export default function Fingertip() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handle = useRef<FingertipScene | null>(null);
  const [chosen, setChosen] = useState(-1);
  /** The canvas shows once its first picture stands; without WebGL a plain picture takes its place. */
  const [stage, setStage] = useState<'dark' | 'drawn' | 'flat'>('dark');
  const still = useMotionMode() === 'reduced';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const scene = FingertipScene.on(canvas, {
      dies: DIES,
      print: `${BASE_PATH}/fingertip/print.webp`,
      still,
      onChoose: setChosen,
      onReady: () => setStage('drawn'),
    });
    if (!scene) {
      const later = setTimeout(() => setStage('flat'));
      return () => clearTimeout(later);
    }
    handle.current = scene;
    return () => {
      handle.current = null;
      scene.dispose();
    };
  }, [still]);

  const go = (i: number) => {
    setChosen(i);
    handle.current?.choose(i);
  };
  const die = chosen < 0 ? null : DIES[chosen];

  return (
    <section aria-labelledby="fingertip" className="relative isolate overflow-hidden border-b border-[#ffffff]/10 bg-[#060a12] text-[#f1f5f9] lg:h-[min(calc(100svh-7rem),860px)] lg:min-h-[600px]">
      <div className="relative z-10 px-5 pt-12 lg:absolute lg:left-[max(5vw,1.25rem)] lg:top-1/2 lg:w-[min(27vw,380px)] lg:-translate-y-1/2 lg:p-0">
        <h2 id="fingertip" className="text-3xl font-semibold leading-tight text-[#ffffff] lg:text-[2.75rem]">Eleven chips, one fingertip</h2>
        <p className="mt-4 text-[17px] leading-relaxed text-[#b6c2d3]">Every chip at the same scale, on a fingerprint with its ridges half a millimeter apart. Choose one to fly in.</p>
        <div className="mt-5 lg:min-h-40" aria-live="polite">
          {die && (
            <>
              <h3 className="text-xl font-semibold text-uci-gold">{die.label[0].toUpperCase() + die.label.slice(1)}</h3>
              <p className="mt-1 tabular-nums text-[#b6c2d3]">{die.size}</p>
              <p className="mt-2 text-[17px]">{die.fact}</p>
              <p className="mt-2">
                <Link href={`/chip-gallery/${die.slug}`} className="font-semibold text-[#ffffff] underline decoration-current/40 underline-offset-4 hover:decoration-current">Open its page</Link>
              </p>
            </>
          )}
        </div>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <button type="button" className={BUTTON} onClick={() => go((chosen + 1) % DIES.length)}>Next chip</button>
          {die ? (
            <button type="button" className={BUTTON} onClick={() => go(-1)}>Back to the fingertip</button>
          ) : (
            <button type="button" className={BUTTON} onClick={() => handle.current?.pullBack()}>Play the zoom</button>
          )}
        </div>
      </div>
      {stage === 'flat' && <Image src="/fingertip/still.webp" alt="" fill unoptimized className="object-cover" />}
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Eleven chips drawn at one scale on a fingerprint"
        className={`block h-[118vw] max-h-[620px] w-full touch-pan-y transition-opacity duration-700 lg:absolute lg:inset-0 lg:h-full lg:max-h-none ${stage === 'drawn' ? '' : 'opacity-0'}`}
      />
      {/* Keeps the words readable while a coil fills the picture. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 hidden w-[54%] bg-[linear-gradient(90deg,rgba(6,10,18,.97)_40%,rgba(6,10,18,.7)_68%,transparent)] lg:block" />
    </section>
  );
}
