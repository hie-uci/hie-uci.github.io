'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { SKY_KINDS, SKY_PAPERS, type SkyPaper } from '@/data/paperSky';
import { BASE_PATH } from '@/lib/basePath';
import { useMotionMode } from '@/lib/useMotionMode';
import { createPaperSky, FIRST_YEAR, LAST_YEAR, type PaperSkyHandle, type SkyHit } from './paperSkyScene';

const BUTTON = 'min-h-11 rounded-md border px-4 text-sm font-semibold text-[#ffffff]';
const TIP_WIDTH = 292;

/** Everybody's papers by year and frequency, with the lab's own as gold stars. Plays once, then waits for a hand. */
export default function PaperSky() {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const yearRef = useRef<HTMLElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const sliderRef = useRef<HTMLInputElement>(null);
  const sky = useRef<PaperSkyHandle | null>(null);
  const near = useInView(boxRef, { once: true, margin: '600px 0px' });
  const still = useMotionMode() === 'reduced';
  const [hit, setHit] = useState<SkyHit | null>(null);
  const [kind, setKind] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !near) return;
    let gone = false;
    const scene = createPaperSky(canvas, {
      still,
      onHit: setHit,
      onTime(year, papers) {
        const shown = String(Math.min(LAST_YEAR - 1, Math.floor(year)));
        if (yearRef.current) yearRef.current.textContent = shown;
        if (countRef.current) countRef.current.textContent = papers.toLocaleString('en-US');
        if (!sliderRef.current) return;
        sliderRef.current.value = String(year);
        sliderRef.current.setAttribute('aria-valuetext', shown);
      },
    });
    sky.current = scene;
    fetch(`${BASE_PATH}/data/paper-sky.json`)
      .then((r) => (r.ok ? (r.json() as Promise<SkyPaper[]>) : Promise.reject(new Error(`paper-sky.json: ${r.status}`))))
      .then((papers) => !gone && scene.setPapers(papers))
      .catch((error) => {
        console.error('Paper sky:', error);
        if (!gone) setFailed(true);
      });
    return () => {
      gone = true;
      sky.current = null;
      scene.dispose();
    };
  }, [near, still]);

  const choose = (k: number) => {
    const next = kind === k ? 0 : k;
    setKind(next);
    sky.current?.filter(next);
  };

  return (
    <section aria-labelledby="paper-sky" className="bg-[radial-gradient(120%_80%_at_70%_0,#0b1a30,#04070d_70%)] px-4 pb-9 pt-16 text-[#f1f5f9] sm:px-[4vw]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="paper-sky" className="text-3xl font-semibold leading-tight text-[#ffffff] lg:text-[2.75rem]">The climb to a terahertz</h2>
          <p className="mt-3 max-w-2xl text-[17px] text-[#b6c2d3]">Each dot is a paper, at the frequency in its title. The gold stars are our chips.</p>
        </div>
        <p className="flex items-baseline gap-3 leading-none sm:block sm:text-right">
          <b ref={yearRef} className="font-[family-name:var(--font-montserrat)] text-4xl font-semibold tabular-nums text-[#ffffff] lg:text-6xl">2026</b>
          <span className="mt-2 block tabular-nums text-[#b6c2d3]"><span ref={countRef}>0</span> papers</span>
        </p>
      </div>
      <div ref={boxRef} className="relative mt-5">
        <canvas ref={canvasRef} role="img" aria-label="Papers by year, 1995 to 2026, and by the frequency in their titles, 1 GHz to above 1 THz" className="block h-[min(64svh,640px)] w-full cursor-crosshair touch-pan-y" />
        {failed && <p className="absolute inset-0 grid place-items-center text-[#b6c2d3]">The list of papers did not load. Please reload the page.</p>}
        {hit && (
          <p
            className="pointer-events-none absolute z-10 rounded-lg border border-[#ffffff]/20 bg-[#0c1422]/95 px-3.5 py-2.5 text-sm leading-snug"
            style={{ width: TIP_WIDTH, left: `clamp(8px, ${(hit.x - TIP_WIDTH / 2).toFixed(0)}px, calc(100% - ${TIP_WIDTH + 8}px))`, top: hit.y > 300 ? hit.y - 16 : hit.y + 16, transform: hit.y > 300 ? 'translateY(-100%)' : undefined }}
          >
            <b className="block font-semibold text-[#ffffff]">{hit.title}</b>
            <span className="text-[#b6c2d3]">{hit.source}</span>
          </p>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        {!still && <button type="button" onClick={() => sky.current?.play()} className={`${BUTTON} border-[#ffffff]/30 hover:border-[#ffffff]`}>Play</button>}
        <input ref={sliderRef} type="range" min={FIRST_YEAR} max={LAST_YEAR} step={0.05} defaultValue={LAST_YEAR} aria-label="Year" onInput={(e) => sky.current?.seek(Number(e.currentTarget.value))} className="h-11 min-w-48 flex-1 accent-uci-gold" />
        {SKY_KINDS.map((name, k) => k > 0 && (
          <button key={name} type="button" aria-pressed={kind === k} onClick={() => choose(k)} className={`${BUTTON} ${kind === k ? 'border-[#0064a4] bg-[#0064a4]' : 'border-[#ffffff]/30 hover:border-[#ffffff]'}`}>{name}</button>
        ))}
      </div>
      <p className="mt-5 max-w-4xl text-sm leading-relaxed text-[#9fb0c6]">
        {SKY_PAPERS.toLocaleString('en-US')} papers since 1995 from JSSC, ISSCC, RFIC, TMTT and other journals and conferences on circuits and microwaves: those whose titles name the frequency at which the circuit works. A
        range stands at its middle, and the place within a year is random. Few papers from before 2003 are included, so the early years look emptier than they were.
      </p>
    </section>
  );
}
