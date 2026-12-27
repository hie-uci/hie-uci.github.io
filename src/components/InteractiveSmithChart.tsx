'use client';

import React, { useRef, useState, useCallback, useMemo } from 'react';
import { listOf, matchOp, type MatchOp } from '@/lib/urlParams';
import { useUrlState } from '@/lib/useUrlState';

const MAX_OPERATIONS = 32;
const SCHEMA = { ops: listOf<MatchOp>([], matchOp, MAX_OPERATIONS) };

// --- Math Helpers ---
const zToGamma = (r: number, x: number) => {
  const den = (r + 1) * (r + 1) + x * x;
  const gRe = (r * r + x * x - 1) / den;
  const gIm = (2 * x) / den;
  return { x: gRe, y: -gIm }; // Invert Y for SVG
};

const gammaToZ = (gx: number, gy: number) => {
  const gIm = -gy; // Un-invert Y
  const den = (1 - gx) * (1 - gx) + gIm * gIm;
  if (den < 1e-6) return { r: 9999, x: 0 };
  const r = (1 - gx * gx - gIm * gIm) / den;
  const x = (2 * gIm) / den;
  return { r, x };
};

const zToY = (r: number, x: number) => {
  const den = r * r + x * x;
  if (den < 1e-6) return { g: 9999, b: 0 };
  return { g: r / den, b: -x / den };
};

/** The component an element stands for at the design frequency. */
function componentLabel({ type, value }: MatchOp, omega: number): string {
  if (type === 'series') {
    if (value > 0) return `L = ${((value / omega) * 1e9).toFixed(2)} nH`;
    if (value < 0) return `C = ${((-1 / (omega * value)) * 1e12).toFixed(2)} pF`;
    return '0 Ω';
  }
  if (value > 0) return `C = ${((value / omega) * 1e12).toFixed(2)} pF`;
  if (value < 0) return `L = ${((-1 / (omega * value)) * 1e9).toFixed(2)} nH`;
  return '0 S';
}

interface OperationListProps {
  operations: MatchOp[];
  omega: number;
  activeIndex?: number;
  onChange: (operations: MatchOp[]) => void;
}

/** The matching elements in order from the load, with buttons to add and remove them. */
function OperationList({ operations, omega, activeIndex, onChange }: OperationListProps) {
  const full = operations.length >= MAX_OPERATIONS;
  return (
    <div className="flex-1 p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="kicker">Matching Operations</h2>
        {operations.length > 0 && (
          <button type="button" onClick={() => onChange([])} className="text-xs font-semibold text-alert underline-offset-4 hover:underline">
            Clear All
          </button>
        )}
      </div>

      <div className="mb-4 flex gap-2">
        <button type="button" disabled={full} onClick={() => onChange([...operations, { type: 'series', value: 0 }])} className="btn-icon flex-1 text-sm disabled:opacity-50">
          + Series
        </button>
        <button type="button" disabled={full} onClick={() => onChange([...operations, { type: 'shunt', value: 0 }])} className="btn-icon flex-1 text-sm disabled:opacity-50">
          + Shunt
        </button>
      </div>

      <div className="max-h-80 divide-y divide-line overflow-y-auto">
        {operations.map((op, i) => (
          <div key={i} className={`flex items-center justify-between border-l-2 py-2.5 pl-3 transition-colors ${activeIndex === i ? 'border-marker bg-surface-2' : 'border-transparent'}`}>
            <div>
              <div className={`text-xs font-bold uppercase ${op.type === 'series' ? 'text-accent-ink' : 'text-alert'}`}>{op.type}</div>
              <div className="readout text-sm text-ink">{componentLabel(op, omega)}</div>
            </div>
            <button
              type="button"
              aria-label={`Remove ${op.type} element ${i + 1}`}
              onClick={() => onChange(operations.filter((_, idx) => idx !== i))}
              className="grid size-8 place-items-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-alert"
            >
              ×
            </button>
          </div>
        ))}
        {operations.length === 0 && (
          <p className="rounded-lg border border-dashed border-line-strong px-3 py-6 text-center text-sm text-ink-3">
            Add an operation and drag the node on the Smith Chart.
          </p>
        )}
      </div>
    </div>
  );
}

export function InteractiveSmithChart({
  initialLoad = { r: 1, x: 0 },
  freqGHz = 2.45,
  z0 = 50
}: {
  initialLoad?: { r: number, x: number },
  freqGHz?: number,
  z0?: number
}) {
  const svgRef = useRef<SVGSVGElement>(null);

  const [{ ops: operations }, set] = useUrlState(SCHEMA);
  const setOperations = useCallback((ops: MatchOp[]) => set({ ops }), [set]);
  const [activeDrag, setActiveDrag] = useState<{ index: number, type: 'series' | 'shunt' } | null>(null);

  // --- Calculations ---
  const omega = 2 * Math.PI * freqGHz * 1e9;
  
  const points = useMemo(() => {
    const pts = [{ r: initialLoad.r, x: initialLoad.x }];
    operations.forEach(op => {
      const lastPt = pts[pts.length - 1];
      if (op.type === 'series') {
        const unnormX = lastPt.x * z0 + op.value;
        pts.push({ r: lastPt.r, x: unnormX / z0 });
      } else {
        const y = zToY(lastPt.r, lastPt.x);
        const unnormY = { g: y.g / z0, b: y.b / z0 };
        unnormY.b += op.value;
        const newYNorm = { g: unnormY.g * z0, b: unnormY.b * z0 };
        
        const den = newYNorm.g * newYNorm.g + newYNorm.b * newYNorm.b;
        if (den < 1e-6) {
          pts.push({ r: 9999, x: 0 });
        } else {
          pts.push({ r: newYNorm.g / den, x: -newYNorm.b / den });
        }
      }
    });
    return pts;
  }, [initialLoad, operations, z0]);

  // --- Drag Handling ---
  const getMouseGamma = (e: React.PointerEvent | PointerEvent) => {
    if (!svgRef.current) return { gx: 0, gy: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    const gx = -1.05 + relX * 2.1;
    const gy = -1.05 + relY * 2.1;
    const mag = Math.sqrt(gx * gx + gy * gy);
    if (mag > 1) {
      return { gx: gx / mag, gy: gy / mag };
    }
    return { gx, gy };
  };

  const onPointerDown = (e: React.PointerEvent, index: number, type: 'series' | 'shunt') => {
    e.stopPropagation();
    e.preventDefault();
    (e.target as Element).setPointerCapture(e.pointerId);
    setActiveDrag({ index, type });
  };

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!activeDrag) return;
    
    const { gx, gy } = getMouseGamma(e);
    const targetZ = gammaToZ(gx, gy);
    const startZ = points[activeDrag.index];
    
    const value = activeDrag.type === 'series'
      ? (targetZ.x - startZ.x) * z0
      : (zToY(targetZ.r, targetZ.x).b - zToY(startZ.r, startZ.x).b) / z0;
    setOperations(operations.map((op, i) => (i === activeDrag.index ? { ...op, value } : op)));
  }, [activeDrag, points, z0, operations, setOperations]);

  const onPointerUp = useCallback((e: React.PointerEvent) => {
    if (activeDrag) {
      (e.target as Element).releasePointerCapture(e.pointerId);
      setActiveDrag(null);
    }
  }, [activeDrag]);

  // --- Rendering Helpers ---
  const drawRCircle = (r: number) => {
    const cx = r / (1 + r);
    const radius = 1 / (1 + r);
    return <circle key={`r-${r}`} cx={cx} cy={0} r={radius} fill="none" stroke="currentColor" strokeWidth="0.005" className="text-slate-300 dark:text-slate-700" />;
  };

  const drawXArc = (x: number) => {
    if (x === 0) return <line key="x-0" x1="-1" y1="0" x2="1" y2="0" stroke="currentColor" strokeWidth="0.005" className="text-slate-300 dark:text-slate-700" />;
    const cx = 1;
    const cy = -1 / x;
    const radius = Math.abs(1 / x);
    return <circle key={`x-${x}`} cx={cx} cy={cy} r={radius} fill="none" stroke="currentColor" strokeWidth="0.005" className="text-slate-300 dark:text-slate-700" />;
  };

  const drawGCircle = (g: number) => {
    const cx = -g / (1 + g);
    const radius = 1 / (1 + g);
    return <circle key={`g-${g}`} cx={cx} cy={0} r={radius} fill="none" stroke="currentColor" strokeWidth="0.005" className="text-slate-200 dark:text-slate-800" strokeDasharray="0.02, 0.02" />;
  };

  const rValues = [0, 0.2, 0.5, 1, 2, 5];
  const xValues = [0.2, 0.5, 1, 2, 5, -0.2, -0.5, -1, -2, -5];

  return (
    <div className="@container">
    <div className="grid overflow-hidden rounded-xl border border-line @2xl:grid-cols-[minmax(0,1fr)_280px]">
      <div className="graph-grid flex items-center justify-center bg-bg-raised p-3 text-ink">
      <div className="relative aspect-square w-full max-w-lg">
        <svg 
          ref={svgRef}
          viewBox="-1.05 -1.05 2.1 2.1" 
          className="w-full h-full cursor-crosshair touch-none"
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
        >
          <defs>
            <clipPath id="smith-clip">
              <circle cx="0" cy="0" r="1" />
            </clipPath>
          </defs>

          <circle cx="0" cy="0" r="1" fill="transparent" stroke="currentColor" strokeWidth="0.01" className="text-slate-400 dark:text-slate-500" />
          
          <g clipPath="url(#smith-clip)">
            {rValues.map(drawRCircle)}
            {xValues.map(drawXArc)}
            {drawXArc(0)}
            
            {activeDrag?.type === 'shunt' && rValues.map(drawGCircle)}

            {operations.map((op, i) => {
              const startZ = points[i];
              const endZ = points[i+1];
              
              const startG = zToGamma(startZ.r, startZ.x);
              const endG = zToGamma(endZ.r, endZ.x);

              if (op.type === 'series') {
                const r = startZ.r;
                const radius = 1 / (1 + r);
                const sweep = endZ.x > startZ.x ? 0 : 1; 
                
                return (
                  <path 
                    key={`path-${i}`}
                    d={`M ${startG.x} ${startG.y} A ${radius} ${radius} 0 0 ${sweep} ${endG.x} ${endG.y}`}
                    fill="none"
                    stroke="#0064a4"
                    strokeWidth="0.015"
                  />
                );
              } else {
                const yStart = zToY(startZ.r, startZ.x);
                const g = yStart.g;
                const radius = 1 / (1 + g);
                
                const yEnd = zToY(endZ.r, endZ.x);
                const sweep = yEnd.b > yStart.b ? 1 : 0; 
                
                return (
                  <path 
                    key={`path-${i}`}
                    d={`M ${startG.x} ${startG.y} A ${radius} ${radius} 0 0 ${sweep} ${endG.x} ${endG.y}`}
                    fill="none"
                    stroke="#e03b24"
                    strokeWidth="0.015"
                  />
                );
              }
            })}
          </g>

          {points.map((pt, i) => {
            const g = zToGamma(pt.r, pt.x);
            const isLast = i === points.length - 1;
            const isFirst = i === 0;
            
            return (
              <g key={`node-${i}`}>
                <circle 
                  cx={g.x} cy={g.y} 
                  r={isLast ? "0.04" : "0.03"} 
                  fill={isFirst ? "#64748b" : (isLast ? "#e03b24" : "#f5a90f")} 
                  className={activeDrag ? "pointer-events-none" : ""}
                />
                
                {i > 0 && (
                  <circle 
                    cx={g.x} cy={g.y} 
                    r="0.15" 
                    fill="transparent" 
                    className="cursor-grab active:cursor-grabbing hover:fill-slate-500/20"
                    onPointerDown={(e) => onPointerDown(e, i - 1, operations[i-1].type)}
                  />
                )}
                
                <text x={g.x + 0.05} y={g.y - 0.05} fontSize="0.08" fill="currentColor" className="text-slate-800 dark:text-slate-200 font-bold pointer-events-none drop-shadow-md">
                  {isFirst ? "Z_L" : (isLast ? `P${i}` : "")}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      </div>

      <div className="flex flex-col border-t border-line @2xl:border-l @2xl:border-t-0">
        <OperationList
          operations={operations}
          omega={omega}
          activeIndex={activeDrag?.index}
          onChange={setOperations}
        />
        <div className="border-t border-line bg-bg-raised p-5">
          <h2 className="kicker">Target Impedance (Z_in)</h2>
          <div className="readout mt-2 text-xl font-semibold text-ink" aria-live="polite">
            {((points[points.length-1].r) * z0).toFixed(1)} {points[points.length-1].x >= 0 ? '+' : '-'} j{Math.abs(points[points.length-1].x * z0).toFixed(1)} Ω
          </div>
        </div>
      </div>
    </div>
    </div>
  );
}
