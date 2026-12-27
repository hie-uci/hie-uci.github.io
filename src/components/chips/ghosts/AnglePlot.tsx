import { FAN } from './RadarFan';

const W = 1000;
const H = 210;
const FLOOR = -30;
const x = (deg: number) => ((deg + FAN) / (2 * FAN)) * W;
const y = (db: number) => (Math.max(FLOOR, db) / FLOOR) * H;

function line(p: Float64Array): string {
  let d = '';
  for (let i = 0; i < p.length; i++) {
    d += `${i ? 'L' : 'M'}${((i / (p.length - 1)) * W).toFixed(1)} ${y(10 * Math.log10(Math.max(1e-9, p[i]))).toFixed(1)}`;
  }
  return d;
}

interface AnglePlotProps {
  /** The combined result, and each band alone when both are on. */
  result: Float64Array;
  low?: Float64Array;
  high?: Float64Array;
  stroke: string;
  targetDeg: number;
}

/** Power against angle for one reflector, the way the paper plots it. */
export default function AnglePlot({ result, low, high, stroke, targetDeg }: AnglePlotProps) {
  return (
    <div className="grid grid-cols-[2.25rem_1fr] gap-2 font-mono text-[11px] text-ink-3">
      <div className="flex flex-col justify-between text-right" aria-hidden="true">
        {[0, -10, -20, -30].map((db) => <span key={db}>{String(db).replace('-', '−')}</span>)}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-[150px] w-full sm:h-[190px]" role="img" aria-label={`Received power against angle for the reflector at ${targetDeg.toFixed(1)} degrees`}>
        <g stroke="var(--line)" vectorEffect="non-scaling-stroke">
          {[-10, -20].map((db) => <path key={db} d={`M0 ${y(db)}H${W}`} vectorEffect="non-scaling-stroke" />)}
          {[-30, 0, 30].map((deg) => <path key={deg} d={`M${x(deg)} 0V${H}`} vectorEffect="non-scaling-stroke" />)}
        </g>
        <path d={`M0 ${y(-3)}H${W}`} stroke="var(--ink-3)" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />
        {low && <path d={line(low)} fill="none" stroke="var(--trace)" strokeOpacity={0.55} vectorEffect="non-scaling-stroke" />}
        {high && <path d={line(high)} fill="none" stroke="var(--marker-ink)" strokeOpacity={0.6} vectorEffect="non-scaling-stroke" />}
        <path d={line(result)} fill="none" stroke={stroke} strokeWidth={2.4} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span />
      <div className="flex justify-between" aria-hidden="true">
        {[-60, -30, 0, 30, 60].map((deg) => <span key={deg}>{String(deg).replace('-', '−')}°</span>)}
      </div>
    </div>
  );
}
