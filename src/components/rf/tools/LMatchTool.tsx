'use client';

import { lMatchSolutions } from '@/lib/rfCalculators';
import { numberText } from '@/lib/urlParams';
import { useUrlState } from '@/lib/useUrlState';
import { SmithChart } from '../../SmithChart';
import { Invalid, NumberField, Results, Row, Workbench } from '../ui';

const SCHEMA = {
  rs: numberText('10', { above: 0 }), // Ω
  xs: numberText('-15'),
  rl: numberText('50', { above: 0 }),
  xl: numberText('0'),
  freq: numberText('2.45', { above: 0 }), // GHz
};

const Z0 = 50; // the chart's reference impedance, Ω

interface LMatch {
  type: string;
  series: string;
  shunt: string;
  shuntPos: 'Load Side' | 'Source Side';
  seriesX: number;
  shuntB: number;
}

function formatSeriesReactance(reactance: number, omega: number): string {
  if (Math.abs(reactance) < 1e-12) return '0 Ω (wire)';
  return reactance > 0
    ? `L = ${(reactance / omega * 1e9).toFixed(2)} nH`
    : `C = ${(-1 / (omega * reactance) * 1e12).toFixed(2)} pF`;
}

function formatShuntSusceptance(susceptance: number, omega: number): string {
  if (Math.abs(susceptance) < 1e-15) return '0 S (open)';
  return susceptance > 0
    ? `C = ${(susceptance / omega * 1e12).toFixed(2)} pF`
    : `L = ${(-1 / (omega * susceptance) * 1e9).toFixed(2)} nH`;
}

function solve(Rs: number, Xs: number, Rl: number, Xl: number, fGHz: number): LMatch[] {
  if (![Rs, Xs, Rl, Xl, fGHz].every(Number.isFinite) || Rs <= 0 || Rl <= 0 || fGHz <= 0) return [];
  const omega = 2.0 * Math.PI * (fGHz * 1e9);
  const counters = { 'shunt-at-load': 0, 'shunt-at-source': 0 };
  return lMatchSolutions(Rs, Xs, Rl, Xl).map((sol) => {
    const atLoad = sol.topology === 'shunt-at-load';
    counters[sol.topology] += 1;
    return {
      type: `Sol ${atLoad ? 'A' : 'B'}${counters[sol.topology]} (Shunt at ${atLoad ? 'Load' : 'Source'})`,
      series: formatSeriesReactance(sol.seriesX, omega),
      shunt: formatShuntSusceptance(sol.shuntB, omega),
      shuntPos: atLoad ? 'Load Side' : 'Source Side',
      seriesX: sol.seriesX,
      shuntB: sol.shuntB,
    };
  });
}

const toGamma = (r: number, x: number) => {
  const den = (r + 1) ** 2 + x * x;
  return { real: (r * r + x * x - 1) / den, imag: (2 * x) / den };
};

const fromGamma = ({ real, imag }: { real: number; imag: number }) => ({
  r: (1 - real ** 2 - imag ** 2) / ((1 - real) ** 2 + imag ** 2),
  x: (2 * imag) / ((1 - real) ** 2 + imag ** 2),
});

const seriesArc = (r: number, x0: number, x1: number) => Array.from({ length: 65 }, (_, k) => toGamma(r, x0 + ((x1 - x0) * k) / 64));

const shuntArc = (r: number, x: number, deltaB: number) => {
  const den = r * r + x * x;
  const [g, b0] = [r / den, -x / den];
  return Array.from({ length: 65 }, (_, k) => {
    const b = b0 + (deltaB * k) / 64;
    const d = g * g + b * b;
    return toGamma(g / d, -b / d);
  });
};

/**
 * The first solution's path from the load: a shunt element moves along a constant-conductance
 * circle and a series element along a constant-resistance circle, so both legs are arcs.
 */
function matchPath(first: LMatch, loadR: number, loadX: number) {
  if (first.shuntPos === 'Load Side') {
    const leg1 = shuntArc(loadR, loadX, first.shuntB * Z0);
    const mid = fromGamma(leg1[leg1.length - 1]);
    return [
      { points: leg1, color: '#0064a4', name: 'shunt' },
      { points: seriesArc(mid.r, mid.x, mid.x + first.seriesX / Z0), color: '#e03b24', name: 'series' },
    ];
  }
  const leg1 = seriesArc(loadR, loadX, loadX + first.seriesX / Z0);
  return [
    { points: leg1, color: '#0064a4', name: 'series' },
    { points: shuntArc(loadR, loadX + first.seriesX / Z0, first.shuntB * Z0), color: '#e03b24', name: 'shunt' },
  ];
}

function MatchChart({ source, load, first }: { source: { r: number; x: number }; load: { r: number; x: number }; first?: LMatch }) {
  const valid = [source.r, source.x, load.r, load.x].every(Number.isFinite);
  const trajectories = valid && first ? matchPath(first, load.r, load.x) : [];
  const midGamma = trajectories[0]?.points.at(-1);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 bg-bg-raised p-5 text-ink">
      <h2 className="kicker w-full">Smith Chart Path (Solution 1)</h2>
      {valid ? (
        <SmithChart
          points={[
            { r: source.r, x: source.x, label: 'Z_S', color: '#64748b' },
            { r: load.r, x: load.x, label: 'Z_L', color: '#0064a4' },
            { r: source.r, x: -source.x, label: 'Z_S*', color: '#e03b24' }, // matching targets Z_S conjugate
            ...(midGamma ? [{ ...fromGamma(midGamma), color: '#f5a90f' }] : []),
          ]}
          paths={first ? [] : [{ start: source, end: load, color: '#94a3b8' }]}
          gammaTrajectories={trajectories}
        />
      ) : (
        <p className="text-sm text-ink-3">Waiting for valid inputs to plot.</p>
      )}
      <p className="text-center text-xs leading-relaxed text-ink-3">Blue arc: first element from the load · orange dot: intermediate impedance · red arc: second element, ending on Z_S*. Series elements follow constant-resistance circles, shunt elements constant-conductance circles.</p>
      <p className="text-center text-xs leading-relaxed text-ink-3">Ideal, lossless, single-frequency L match. Component Q, self-resonance, pads/vias, distributed effects, stability, and realizability are not included.</p>
    </div>
  );
}

export default function LMatchTool() {
  const [v, set] = useUrlState(SCHEMA);
  const [rs, xs, rl, xl, freq] = [v.rs, v.xs, v.rl, v.xl, v.freq].map(parseFloat);
  const solutions = solve(rs, xs, rl, xl, freq);

  return (
    <Workbench
      inputs={
        <div className="grid grid-cols-2 gap-4">
          <NumberField label="Source Resistance (Ω)" value={v.rs} onChange={(next) => set({ rs: next })} />
          <NumberField label="Source Reactance (Ω)" value={v.xs} onChange={(next) => set({ xs: next })} />
          <NumberField label="Load Resistance (Ω)" value={v.rl} onChange={(next) => set({ rl: next })} />
          <NumberField label="Load Reactance (Ω)" value={v.xl} onChange={(next) => set({ xl: next })} />
          <NumberField label="Frequency (GHz)" step="0.1" value={v.freq} onChange={(next) => set({ freq: next })} className="col-span-2" />
        </div>
      }
      results={
        <Results title="Synthesized Networks">
          {solutions.length > 0 ? (
            solutions.map((sol, i) => (
              <div key={i} className="py-3">
                <h3 className="text-xs font-bold uppercase tracking-wide text-accent-ink">{sol.type} Solution</h3>
                <div className="flex flex-col">
                  <Row label="Series Component" value={sol.series} />
                  <Row label={`Shunt Component (${sol.shuntPos})`} value={sol.shunt} tone="good" />
                </div>
              </div>
            ))
          ) : (
            <Invalid>No valid L-match solution. Source and Load might be identical or invalid input.</Invalid>
          )}
        </Results>
      }
      figure={<MatchChart source={{ r: rs / Z0, x: xs / Z0 }} load={{ r: rl / Z0, x: xl / Z0 }} first={solutions[0]} />}
    />
  );
}
