'use client';

import dynamic from 'next/dynamic';
import { viaParasitics } from '@/lib/rfCalculators';
import { numberText, oneOf } from '@/lib/urlParams';
import { useUrlState } from '@/lib/useUrlState';
import { stageLoading } from '../Stage';
import { DEFAULT_MATERIAL, MATERIAL_IDS, SubstrateSelector } from '../SubstrateSelector';
import { Invalid, NumberField, Results, Row, Workbench } from '../ui';

const ViaStage = dynamic(() => import('../three/ViaStage'), { ssr: false, loading: stageLoading });

const SCHEMA = {
  mat: oneOf(DEFAULT_MATERIAL, MATERIAL_IDS),
  er: numberText('4.4', { min: 1 }),
  height: numberText('1.6', { above: 0 }), // mm
  drill: numberText('0.2', { above: 0 }), // mm
  pad: numberText('0.4', { above: 0 }), // mm
  antipad: numberText('0.6', { above: 0 }), // mm
};

/** The formulas behind the figures, and the one that is not used. */
function ViaModels() {
  return (
    <p className="mt-3 border-l-2 border-marker pl-3 text-xs leading-relaxed text-ink-2">
      <strong className="text-ink">Models:</strong>{' '}L = (μ₀/2π)[h ln((h + √(r² + h²))/r) + 1.5(r − √(r² + h²))] for a via hole to ground (Goldfarb &amp; Pucel, IEEE MGWL 1991), validated for h &lt; 0.03 λ₀. C = 1.41 εr T D₁/(D₂ − D₁) pF with inch dimensions is the empirical pad-to-plane rule of Johnson &amp; Graham (1993). The often-quoted 5.08 h[ln(4h/d) + 1] nH is not used: its +1 overstates even an isolated rod&apos;s partial inductance, about 5.08 h[ln(4h/d) − 1] nH, by roughly 2×. √(L/C) is only an impedance scale and 1/(2π√LC) a lumped corner, not the via&apos;s distributed Z₀ or a guaranteed resonance; return vias, planes, stubs and pads need 3D EM.
    </p>
  );
}

export default function ViaTool() {
  const [v, set] = useUrlState(SCHEMA);

  const calcVia = () => {
    const [dDrill, dPad, dAnti, h, e] = [v.drill, v.pad, v.antipad, v.height, v.er].map(parseFloat);
    if (![dDrill, dPad, dAnti, h, e].every(Number.isFinite)) return null;
    if (dDrill <= 0 || dPad <= dDrill || dAnti <= dPad || h <= 0 || e < 1) return null;
    const via = viaParasitics({ drillMm: dDrill, padMm: dPad, antipadMm: dAnti, heightMm: h, er: e });
    return {
      L_nH: via.inductanceH * 1e9,
      C_pF: via.capacitanceF * 1e12,
      Z_ohms: via.impedanceScaleOhm,
      fres_GHz: via.lcCornerHz / 1e9,
      // Goldfarb & Pucel validated the inductance for h < 0.03 lambda0.
      fMaxGHz: (via.heightOverWavelengthLimit * 299.792458) / h,
    };
  };
  const results = calcVia();

  return (
    <Workbench
      inputs={
        <>
          <SubstrateSelector value={v} onChange={set} />
          <div className="grid grid-cols-2 gap-4">
            <NumberField label="Drill Diameter (mm)" step="0.05" value={v.drill} onChange={(drill) => set({ drill })} />
            <NumberField label="Pad Diameter (mm)" step="0.05" value={v.pad} onChange={(pad) => set({ pad })} />
            <NumberField label="Anti-pad Diameter (Clearance, mm)" step="0.05" value={v.antipad} onChange={(antipad) => set({ antipad })} className="col-span-2" />
          </div>
        </>
      }
      results={
        <Results>
          {results ? (
            <>
              <Row label="Via-to-Ground Inductance (L)" value={`${results.L_nH.toFixed(4)} nH`} />
              <Row label="Pad-to-Plane Capacitance (C)" value={`${results.C_pF.toFixed(4)} pF`} />
              <Row label="LC Impedance Scale √(L/C)" value={`${results.Z_ohms.toFixed(2)} Ω`} tone="accent" large />
              <Row label="Lumped LC Corner Estimate" value={`${results.fres_GHz.toFixed(2)} GHz`} />
              <Row label="Inductance model valid below" value={`${results.fMaxGHz.toFixed(1)} GHz`} />
            </>
          ) : (
            <Invalid>Invalid input values (Ensure Anti-pad &gt; Pad)</Invalid>
          )}
          <ViaModels />
        </Results>
      }
      stage={
        results && (
          <ViaStage
            drillMm={parseFloat(v.drill)}
            padMm={parseFloat(v.pad)}
            antipadMm={parseFloat(v.antipad)}
            heightMm={parseFloat(v.height)}
            label={`Plated via, ${v.drill} mm drill with ${v.pad} mm pads and ${v.antipad} mm antipad through a ${v.height} mm board`}
          />
        )
      }
    />
  );
}
