'use client';

import dynamic from 'next/dynamic';
import { calculateCoplanarWaveguide } from '@/lib/rfMath';
import { numberText, oneOf } from '@/lib/urlParams';
import { useUrlState } from '@/lib/useUrlState';
import { stageLoading } from '../Stage';
import { DEFAULT_MATERIAL, MATERIAL_IDS, SubstrateSelector } from '../SubstrateSelector';
import { Invalid, Note, NumberField, Results, Row, Workbench } from '../ui';

const TLineStage = dynamic(() => import('../three/TLineStage'), { ssr: false, loading: stageLoading });

const SCHEMA = {
  mat: oneOf(DEFAULT_MATERIAL, MATERIAL_IDS),
  er: numberText('4.4', { min: 1 }),
  height: numberText('1.6', { above: 0 }),
  width: numberText('2.0', { above: 0 }),
  gap: numberText('0.2', { above: 0 }),
};

export default function CpwTool() {
  const [v, set] = useUrlState(SCHEMA);

  const calcCPW = () => {
    const [e, h, w, s] = [v.er, v.height, v.width, v.gap].map(parseFloat);
    if (![e, h, w, s].every(Number.isFinite) || w <= 0 || s <= 0 || h <= 0 || e < 1) return null;
    const line = calculateCoplanarWaveguide({ widthMm: w, gapMm: s, heightMm: h, er: e });
    return { z0: line.z0, eEff: line.effectivePermittivity };
  };
  const results = calcCPW();

  return (
    <Workbench
      inputs={
        <>
          <SubstrateSelector value={v} onChange={set} />
          <div className="grid grid-cols-2 gap-4">
            <NumberField label="Center Trace Width (mm)" step="0.1" value={v.width} onChange={(width) => set({ width })} />
            <NumberField label="Gap (mm)" step="0.01" value={v.gap} onChange={(gap) => set({ gap })} />
          </div>
        </>
      }
      results={
        <Results>
          {results ? (
            <>
              <Row label="Characteristic Impedance (Z₀)" value={`${results.z0.toFixed(2)} Ω`} tone="accent" large />
              <Row label="Effective Permittivity (εeff)" value={results.eEff.toFixed(4)} />
              <Note className="pt-3">Quasi-static conformal map for an unbacked CPW on a finite-height substrate (Simons, 2001), with exact elliptic integrals, infinitely wide grounds, zero conductor thickness, and no conductor or dielectric loss. Grounded CPW, solder mask, finite ground width, and discontinuities require an EM solver.</Note>
            </>
          ) : (
            <Invalid />
          )}
        </Results>
      }
      stage={
        <TLineStage
          geometry={{ kind: 'cpw', widthMm: parseFloat(v.width), heightMm: parseFloat(v.height), thicknessMm: 0.035, gapMm: parseFloat(v.gap) }}
          label={`Coplanar waveguide cross-section, ${v.width} mm center strip with ${v.gap} mm slots on ${v.height} mm substrate`}
          caption="Unbacked CPW: the field fringes across both slots, above and inside the substrate. The field lines are a qualitative sketch and the travelling wave is schematic."
        />
      }
    />
  );
}
