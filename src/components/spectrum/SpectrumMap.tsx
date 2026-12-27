import type { CSSProperties } from 'react';
import atmosphere from '@/data/atmosphere.json';
import type { SpectrumWork } from '@/data/spectrumWorks';
import { axisOf } from '@/lib/spectrum';

const W = 1000;
const H = 96;
const AIR_H = 66;
const y = (hundredths: number) => AIR_H - Math.max(0, (hundredths / 100 + 3) / 7.23) * (AIR_H - 4);
/** Percent on the axis, rounded: the server and the browser can disagree in the last digit of a logarithm. */
const percent = (axis: number) => `${(axis * 100).toFixed(2)}%`;
const AIR = atmosphere.logDbPerKm[0].map((v, i) => `${i ? 'L' : 'M'}${(axisOf(atmosphere.ghz[i]) * W).toFixed(1)} ${y(v).toFixed(1)}`).join('');
const GASES: { ghz: number; name: string; wide?: boolean }[] = [
  { ghz: 60, name: 'oxygen, 60 GHz' },
  { ghz: 183, name: 'water, 183', wide: true },
  { ghz: 557, name: 'water, 557' },
];

interface SpectrumMapProps {
  works: SpectrumWork[];
  /** Index of the work in focus. */
  active: number;
  /** Place of the camera on the axis, 0 to 1. */
  axis: number;
  onPick: (i: number) => void;
}

/** The whole axis at a glance: sea-level absorption, and every work's band; a click goes there. */
export default function SpectrumMap({ works, active, axis, onPick }: SpectrumMapProps) {
  return (
    <div className="relative" style={{ '--at': percent(axis) } as CSSProperties}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block h-[84px] w-full" aria-hidden="true">
        <path d={`${AIR}L${W} ${AIR_H}L0 ${AIR_H}Z`} fill="#2f9be6" fillOpacity={0.14} />
        <path d={AIR} fill="none" stroke="#2f9be6" strokeOpacity={0.75} vectorEffect="non-scaling-stroke" />
        {works.map((w, i) =>
          w.bands.map(([lo, hi]) => {
            const x = Math.round(axisOf(Math.max(1, lo)) * W * 10) / 10;
            const width = Math.max(4, Math.round((axisOf(hi) * W - x) * 10) / 10);
            return (
              <g key={`${w.id}-${lo}`} onClick={() => onPick(i)} className="cursor-pointer">
                <rect x={x - 4} y={AIR_H} width={width + 8} height={H - AIR_H} fill="transparent" />
                <rect x={x} y={AIR_H + 7 + (i % 3) * 7} width={width} height={4} rx={1} fill={i === active ? '#ffd200' : '#7fa6cc'} fillOpacity={i === active ? 1 : 0.6} />
              </g>
            );
          }),
        )}
      </svg>
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-[var(--at)] w-px bg-uci-gold" />
      {GASES.map((g) => (
        <span key={g.ghz} aria-hidden="true" className={`pointer-events-none absolute -top-4 -translate-x-1/2 whitespace-nowrap text-[11px] text-[#9fb4cc] ${g.wide ? 'hidden sm:block' : ''}`} style={{ left: percent(axisOf(g.ghz)) }}>
          {g.name}
        </span>
      ))}
      <div className="mt-1 flex justify-between font-mono text-[11px] text-[#9fb4cc]" aria-hidden="true">
        <span>1 GHz</span>
        <span>10 GHz</span>
        <span>100 GHz</span>
        <span>1 THz</span>
      </div>
    </div>
  );
}
