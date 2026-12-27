'use client';

import dynamic from 'next/dynamic';
import { calculateSymmetricStripline } from '@/lib/rfMath';
import { numberText, oneOf } from '@/lib/urlParams';
import { useUrlState } from '@/lib/useUrlState';
import { stageLoading } from '../Stage';
import { DEFAULT_MATERIAL, MATERIAL_IDS, SubstrateSelector } from '../SubstrateSelector';
import { Invalid, Note, NumberField, Results, Row, Workbench } from '../ui';

const TLineStage = dynamic(() => import('../three/TLineStage'), { ssr: false, loading: stageLoading });

const SCHEMA = {
  mat: oneOf(DEFAULT_MATERIAL, MATERIAL_IDS),
  er: numberText('4.4', { min: 1 }),
  height: numberText('3.2', { above: 0 }), // ground spacing b
  thickness: numberText('0.035', { min: 0 }),
  width: numberText('1.5', { above: 0 }),
};

export default function StriplineTool() {
  const [v, set] = useUrlState(SCHEMA);

  const calcStripline = () => {
    const [e, bVal, w, t] = [v.er, v.height, v.width, v.thickness].map(parseFloat);
    if ([e, bVal, w, t].some(Number.isNaN) || w <= 0 || bVal <= 0 || e < 1 || t < 0 || t >= bVal) return null;
    return calculateSymmetricStripline({ widthMm: w, groundSpacingMm: bVal, thicknessMm: t, er: e });
  };
  const results = calcStripline();

  return (
    <Workbench
      inputs={
        <>
          <SubstrateSelector value={v} onChange={set} heightLabel="Ground Spacing (b)" />
          <NumberField label="Trace Width (mm)" step="0.1" value={v.width} onChange={(width) => set({ width })} />
        </>
      }
      results={
        <Results>
          {results ? (
            <>
              <Row label="Characteristic Impedance (Z₀)" value={`${results.z0.toFixed(2)} Ω`} tone="accent" large />
              <Row label="TEM Permittivity" value={results.effectivePermittivity.toFixed(4)} />
              <div className="flex flex-col gap-2 pt-3">
                {results.warnings.map((warning) => (
                  <Note key={warning} tone="warn">{warning}</Note>
                ))}
                <Note>Closed-form approximation for a symmetric, homogeneous stripline with the trace centered between infinite ground planes. Loss, surface roughness, sidewalls, and trace offset require field simulation.</Note>
              </div>
            </>
          ) : (
            <Invalid />
          )}
        </Results>
      }
      stage={
        <TLineStage
          geometry={{ kind: 'stripline', widthMm: parseFloat(v.width), heightMm: parseFloat(v.height), thicknessMm: parseFloat(v.thickness) }}
          label={`Stripline cross-section, ${v.width} mm trace centered between ground planes ${v.height} mm apart`}
          caption="Upper ground drawn translucent. The field lines are a qualitative TEM sketch, not a field solution; the travelling wave is schematic."
        />
      }
    />
  );
}
