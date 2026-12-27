'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Readout, Segmented, Slider } from '@/components/rf/controls';
import { angleGrid, spectrum, summarize, type Weights } from '@/lib/ditheredArray';
import { useMotionMode } from '@/lib/useMotionMode';
import AnglePlot from './AnglePlot';
import RadarFan, { FAN, type Reflector } from './RadarFan';

type Mode = 'low' | 'high' | 'both' | 'two' | 'three';

const MODES: Record<Mode, { label: string; shots: number; weights: Weights; text: string }> = {
  low: { label: '25 GHz', shots: 1, weights: { low: 1, high: 0, plain: 1, dithered: 0 }, text: 'One band, two receive antennas 2.7 wavelengths apart. The beam is narrow, but it repeats: every reflector shows up at several angles, all equally strong.' },
  high: { label: '75 GHz', shots: 1, weights: { low: 0, high: 1, plain: 1, dithered: 0 }, text: 'The other band has its antennas 1.8 wavelengths apart, so its copies fall at other angles. It cannot tell the real reflector from the copies either.' },
  both: { label: 'Both', shots: 1, weights: { low: 1, high: 1, plain: 1, dithered: 0 }, text: 'Multiply the two. Only the angles on which both bands agree survive: the reflector, and a few weakened ghosts.' },
  two: { label: '2 shots', shots: 2, weights: { low: 1, high: 1, plain: 0, dithered: 1 }, text: 'Measure twice with the phase of the 75 GHz band shifted a little each way, and multiply again. The ghosts move between the shots; the reflector does not.' },
  three: { label: '3 shots', shots: 3, weights: { low: 1, high: 1, plain: 1, dithered: 1 }, text: 'A third shot without the shift. The ghosts sink to 15 dB below the reflector, and the peak is narrower too, with no antenna added.' },
};
const BEST_STEP = { two: 6, three: 7.2 };
const ANGLES = angleGrid(FAN, 0.1);

const BLUE: [number, number, number] = [0, 119, 194];
const GOLD: [number, number, number] = [224, 158, 0];
const TEAL: [number, number, number] = [20, 160, 140];
const KEYS = ['low', 'high', 'plain', 'dithered'] as const;

/** Follows `target` over about half a second, so ghosts fade instead of vanishing. */
function useSettling(target: Weights, instant: boolean): Weights {
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    if (instant) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const k = 1 - Math.exp(-(now - last) / 150);
      last = now;
      const next = { ...current.current };
      let left = 0;
      for (const key of KEYS) {
        next[key] += (target[key] - next[key]) * k;
        left = Math.max(left, Math.abs(target[key] - next[key]));
      }
      const done = left < 0.004;
      current.current = done ? target : next;
      setShown(current.current);
      if (!done) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, instant]);
  return instant ? target : shown;
}

const ghostText = (db: number) => (db > -0.05 ? '0' : db.toFixed(1).replace('-', '−'));

/**
 * The angle measurement of the 25/75 GHz radar as an experiment: two reflectors to drag, and the paper's
 * steps to switch on one after another.
 */
export default function GhostTargets() {
  const [mode, setMode] = useState<Mode>('low');
  const [steps, setSteps] = useState(BEST_STEP);
  // The paper's own test: two corner reflectors at −5.1° and 7.3° (Fig. 31b). The ranges are ours.
  const [reflectors, setReflectors] = useState<Reflector[]>([{ deg: -5.1, range: 2.55 }, { deg: 7.3, range: 1.55 }]);
  const [picked, setPicked] = useState(0);
  const weights = useSettling(MODES[mode].weights, useMotionMode() === 'reduced');
  const step = mode === 'two' || mode === 'three' ? steps[mode] : BEST_STEP.three;

  const echoes = useMemo(
    () =>
      reflectors.map((reflector) => {
        const deg = Math.round(reflector.deg * 10) / 10;
        const p = spectrum(ANGLES, deg, step, weights);
        return { reflector, p, summary: summarize(ANGLES, p, deg) };
      }),
    [reflectors, step, weights],
  );
  const { deg } = reflectors[picked];
  const single = useMemo(() => {
    const alone = (w: Weights) => spectrum(ANGLES, deg, 0, w);
    return { low: alone(MODES.low.weights), high: alone(MODES.high.weights) };
  }, [deg]);

  const colour = useMemo<[number, number, number]>(() => {
    const both = weights.low * weights.high;
    const base = BLUE.map((c, i) => (c * weights.low + GOLD[i] * weights.high) / Math.max(1e-6, weights.low + weights.high));
    return base.map((c, i) => Math.round(c * (1 - both) + TEAL[i] * both)) as [number, number, number];
  }, [weights]);
  const { widthDeg, ghostDb } = echoes[picked].summary;

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="bg-bg-raised p-3 sm:p-5">
          <RadarFan
            echoes={echoes}
            colour={colour}
            onMove={(i, to) => {
              setPicked(i);
              setReflectors((all) => all.map((r, k) => (k === i ? to : r)));
            }}
          />
        </div>
        <div className="flex flex-col gap-6 border-t border-line p-5 lg:border-l lg:border-t-0">
          <Segmented label="Measure with" value={mode} onChange={setMode} options={(Object.keys(MODES) as Mode[]).map((value) => ({ value, label: <span className="-mx-1.5 whitespace-nowrap">{MODES[value].label}</span> }))} />
          <p className="min-h-[7.5rem] text-sm leading-relaxed text-ink-2" aria-live="polite">{MODES[mode].text}</p>
          <div className="grid grid-cols-2 gap-5">
            <Readout label="Resolution" value={widthDeg.toFixed(1)} unit="°" tone="accent" />
            <Readout label="Strongest ghost" value={ghostText(ghostDb)} unit="dB" tone={ghostDb > -3 ? 'alert' : ghostDb > -9 ? 'warn' : 'good'} />
          </div>
          {(mode === 'two' || mode === 'three') && (
            <Slider label="Phase step" value={step} min={0} max={12} step={0.1} format={(v) => `±${v.toFixed(1)}°`} onChange={(v) => setSteps((s) => ({ ...s, [mode]: v }))} accent />
          )}
        </div>
      </div>
      <div className="border-t border-line p-5">
        <p className="kicker mb-3 text-[11px]">Received power in dB against angle, reflector at {deg.toFixed(1).replace('-', '−')}°</p>
        <AnglePlot result={echoes[picked].p} low={weights.high > 0.5 && weights.low > 0.5 ? single.low : undefined} high={weights.high > 0.5 && weights.low > 0.5 ? single.high : undefined} stroke={`rgb(${colour.join(' ')})`} targetDeg={deg} />
      </div>
      <p className="border-t border-line px-5 py-4 text-xs leading-relaxed text-ink-3">
        Computed from the paper&apos;s array factors (Sec. II, antennas 2.7 and 1.8 wavelengths apart), with ideal antennas and no noise. The paper measured 8.8° with both
        bands, 6.1° with two shots and 5.1° with three, and ghosts 10.5 dB down for two reflectors at −5.1° and 7.3°. The phase step is scaled so that the best steps fall
        where the paper finds them, at 6° and 7.2°. Beyond about 14° a copy at full strength enters the fan from the other side; at 33.5° it mirrors the reflector, which is the
        paper&apos;s field-of-view limit. Echoes are drawn longer in range than the radar&apos;s 1.6 cm.
      </p>
    </div>
  );
}
