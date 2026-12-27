'use client';

import { useEffect, useMemo, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import type { SpectrumSummary } from '@/lib/ditheredArray';

/** Farthest range drawn, in metres: the paper's coverage with both bands (Table I). */
export const MAX_RANGE = 3.4;
/** Half the opening of the fan, in degrees. */
export const FAN = 60;
/** The paper's effective field of view, where the reflectors may stand. */
const MAX_ANGLE = 33;
const RANGE = { min: 0.7, max: 3.1 };
/** Radial size of an echo as drawn, in metres; the real one (1.6 cm) would be a hairline. */
const BLOB = 0.085;
/** Echoes weaker than this are not drawn, in dB. */
const FLOOR_DB = -24;

const W = 1000;
const H = 560;
const ORIGIN = { x: W / 2, y: H - 22 };
const SCALE = (H - 62) / MAX_RANGE;
const RAD = Math.PI / 180;

export interface Reflector {
  deg: number;
  range: number;
}

export interface Echoes {
  reflector: Reflector;
  /** Normalized response over the fan, −FAN to FAN in even steps. */
  p: Float64Array;
  summary: SpectrumSummary;
}

const place = (deg: number, range: number) => ({ x: ORIGIN.x + Math.sin(deg * RAD) * range * SCALE, y: ORIGIN.y - Math.cos(deg * RAD) * range * SCALE });
const arc = (range: number) => {
  const [a, b] = [place(-FAN, range), place(FAN, range)];
  return `M${a.x} ${a.y}A${range * SCALE} ${range * SCALE} 0 0 1 ${b.x} ${b.y}`;
};
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Range and angle of every pixel, worked out once: only the echoes change from frame to frame. */
function polarGrid(w: number, h: number, samples: number) {
  const range = new Float32Array(w * h);
  const index = new Int32Array(w * h).fill(-1);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const dx = ((i + 0.5) / w) * W - ORIGIN.x;
      const dy = ORIGIN.y - ((j + 0.5) / h) * H;
      const r = Math.hypot(dx, dy) / SCALE;
      const deg = Math.atan2(dx, dy) / RAD;
      if (dy <= 0 || r > MAX_RANGE || Math.abs(deg) > FAN) continue;
      range[j * w + i] = r;
      index[j * w + i] = Math.round(((deg + FAN) / (2 * FAN)) * (samples - 1));
    }
  }
  return { range, index };
}

interface RadarFanProps {
  echoes: Echoes[];
  /** Colour of the echoes as [r, g, b], 0 to 255. */
  colour: [number, number, number];
  onMove: (i: number, to: Reflector) => void;
}

/** The scene from above: echoes as light on a range-angle fan, and the two reflectors, which can be dragged. */
export default function RadarFan({ echoes, colour, onMove }: RadarFanProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const samples = echoes[0].p.length;
  const grid = useMemo(() => polarGrid(W / 2, H / 2, samples), [samples]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const image = ctx.createImageData(canvas.width, canvas.height);
    const { range, index } = grid;
    for (let k = 0; k < index.length; k++) {
      if (index[k] < 0) continue;
      let power = 0;
      for (const { reflector, p } of echoes) {
        const d = (range[k] - reflector.range) / BLOB;
        if (d > -2.6 && d < 2.6) power += Math.exp(-d * d) * p[index[k]];
      }
      const level = power > 0 ? clamp(1 - (10 * Math.log10(power)) / FLOOR_DB, 0, 1) : 0;
      image.data[4 * k] = colour[0];
      image.data[4 * k + 1] = colour[1];
      image.data[4 * k + 2] = colour[2];
      image.data[4 * k + 3] = 255 * level ** 1.7;
    }
    ctx.putImageData(image, 0, 0);
  }, [echoes, colour, grid]);

  const drag = (i: number) => (e: PointerEvent<SVGGElement>) => {
    const svg = svgRef.current;
    if (!svg || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = svg.getBoundingClientRect();
    const dx = ((e.clientX - box.left) / box.width) * W - ORIGIN.x;
    const dy = ORIGIN.y - ((e.clientY - box.top) / box.height) * H;
    onMove(i, { deg: clamp(Math.atan2(dx, dy) / RAD, -MAX_ANGLE, MAX_ANGLE), range: clamp(Math.hypot(dx, dy) / SCALE, RANGE.min, RANGE.max) });
  };
  const nudge = (i: number) => (e: KeyboardEvent<SVGGElement>) => {
    const by = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
    if (!by) return;
    e.preventDefault();
    const { deg, range } = echoes[i].reflector;
    onMove(i, { deg: clamp(deg + by[0], -MAX_ANGLE, MAX_ANGLE), range: clamp(range + by[1], RANGE.min, RANGE.max) });
  };

  return (
    <div className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
      <canvas ref={canvasRef} width={W / 2} height={H / 2} className="absolute inset-0 h-full w-full" aria-hidden="true" />
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full select-none">
        <g fill="none" stroke="var(--line-strong)" strokeWidth={1}>
          {[1, 2, 3].map((r) => <path key={r} d={arc(r)} />)}
          {[-60, -30, 0, 30, 60].map((deg) => {
            const [a, b] = [place(deg, 0.12), place(deg, MAX_RANGE)];
            return <path key={deg} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} strokeDasharray={Math.abs(deg) === FAN ? undefined : '3 7'} />;
          })}
        </g>
        <g fill="var(--ink-3)" className="font-mono text-[28px] sm:text-[15px]">
          {[1, 2, 3].map((r) => {
            const at = place(FAN, r);
            return <text key={r} x={at.x + 8} y={at.y + 14}>{r} m</text>;
          })}
          {[-30, 0, 30].map((deg) => {
            const at = place(deg, MAX_RANGE + 0.09);
            return <text key={deg} x={at.x} y={at.y} textAnchor="middle">{deg}°</text>;
          })}
        </g>

        {echoes.map(({ reflector, summary }, i) => {
          const strength = clamp((summary.ghostDb + 18) / 12, 0, 1);
          if (Math.abs(summary.ghostDeg) > FAN - 2 || strength === 0) return null;
          const at = place(summary.ghostDeg, reflector.range);
          return (
            <g key={i} opacity={strength} fill="none" stroke="var(--ink-2)">
              <circle cx={at.x} cy={at.y} r={27} strokeDasharray="4 5" strokeWidth={1.4} />
              <text x={at.x} y={at.y - 36} textAnchor="middle" fill="var(--ink-2)" stroke="none" className="text-[28px] sm:text-[15px]">ghost</text>
            </g>
          );
        })}

        <path d={`M${ORIGIN.x - 16} ${ORIGIN.y + 8}h32l-6 -13h-20z`} fill="var(--ink)" />
        {echoes.map(({ reflector }, i) => {
          const at = place(reflector.deg, reflector.range);
          return (
            <g
              key={i}
              role="button"
              tabIndex={0}
              aria-label={`Reflector ${i + 1}: ${reflector.deg.toFixed(1)} degrees, ${reflector.range.toFixed(1)} metres. Drag it, or use the arrow keys.`}
              transform={`translate(${at.x} ${at.y})`}
              onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
              onPointerMove={drag(i)}
              onKeyDown={nudge(i)}
              className="cursor-grab touch-none outline-none active:cursor-grabbing [&:focus-visible>circle]:stroke-[var(--ink)]"
            >
              <circle r={24} fill="transparent" stroke="transparent" strokeWidth={2} className="max-sm:scale-[2]" />
              {/* A corner reflector seen from above: two plates meeting behind the opening. */}
              <path d="M-13 9L0 -9L13 9" fill="none" stroke="var(--ink)" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" className="max-sm:scale-150" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
