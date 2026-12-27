'use client';

import { useEffect, useRef } from 'react';
import { dopplerShiftHz } from '@/lib/rfCalculators';

const METRES_PER_PX = 0.0254 / 96; // CSS counts 96 pixels to the inch; many screens show more, so the text names the measure
const RADAR_HZ = 76e9;
const TICK_MS = 50;
const POINTS = 400;

/** The page clocks its reader: how fast it was scrolled, and the Doppler shift a 76 GHz radar would see. At rest it does nothing. */
export default function ScrollDoppler() {
  const lineRef = useRef<HTMLParagraphElement>(null);
  const traceRef = useRef<SVGPolylineElement>(null);

  useEffect(() => {
    const speeds = new Array<number>(POINTS).fill(0);
    let [y, t, speed, best, way, ignoreUntil] = [window.scrollY, performance.now(), 0, 0, 0, 0];
    const onClick = () => (ignoreUntil = performance.now() + 1800); // a link or button may scroll the page, which is not the reader's hand
    window.addEventListener('click', onClick, true);
    const timer = window.setInterval(() => {
      const [nextY, now] = [window.scrollY, performance.now()];
      const [metres, seconds] = [(nextY - y) * METRES_PER_PX, (now - t) / 1000];
      [y, t] = [nextY, now];
      if (seconds > 0.4 || now < ignoreUntil) return; // the tab was asleep
      if (metres === 0 && speeds.every((v) => Math.abs(v) < 1e-3)) return;
      way += Math.abs(metres);
      speed = (speed + metres / seconds) / 2;
      best = Math.max(best, Math.abs(speed));
      speeds.push(speed);
      speeds.shift();
      if (way < 0.5 || !lineRef.current || !traceRef.current) return;
      const shift = dopplerShiftHz(RADAR_HZ, best);
      lineRef.current.textContent = `At 96 pixels to the inch you scrolled ${way.toFixed(1)} m of this page, at up to ${best.toFixed(1)} m/s. A 76 GHz radar would see a Doppler shift of ${shift >= 1000 ? `${(shift / 1000).toFixed(1)} kHz` : `${Math.round(shift)} Hz`}.`;
      traceRef.current.setAttribute('points', speeds.map((v, i) => `${i},${(20 + (18 * v) / Math.max(0.3, best)).toFixed(1)}`).join(' '));
    }, TICK_MS);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('click', onClick, true);
    };
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6">
      <svg viewBox={`0 0 ${POINTS} 40`} preserveAspectRatio="none" aria-hidden="true" className="h-12 w-full fill-none">
        <path d={`M0 20H${POINTS}`} className="stroke-slate-300 dark:stroke-white/15" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        <polyline ref={traceRef} className="stroke-amber-500 dark:stroke-uci-gold" strokeWidth={1.8} vectorEffect="non-scaling-stroke" />
      </svg>
      <p ref={lineRef} className="mt-4 min-h-14 text-lg font-medium leading-relaxed text-eng-blue [text-wrap:balance] dark:text-slate-200">Scroll, and this page will clock you.</p>
    </div>
  );
}
