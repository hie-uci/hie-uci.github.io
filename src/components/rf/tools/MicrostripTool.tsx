'use client';

import dynamic from 'next/dynamic';
import { calculateMicrostrip } from '@/lib/rfMath';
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
  thickness: numberText('0.035', { min: 0 }),
  width: numberText('3.0', { above: 0 }),
  freq: numberText('2.45', { above: 0 }),
};

export default function MicrostripTool() {
  const [v, set] = useUrlState(SCHEMA);

  const calcMicrostrip = () => {
    const [w, h, e, t, fGHz] = [v.width, v.height, v.er, v.thickness, v.freq].map(parseFloat);
    if ([w, h, e, t, fGHz].some(Number.isNaN) || w <= 0 || h <= 0 || e < 1 || t < 0 || t >= h || t >= w / 2 || fGHz <= 0) return null;
    return calculateMicrostrip({ widthMm: w, heightMm: h, thicknessMm: t, er: e, frequencyGHz: fGHz });
  };
  const results = calcMicrostrip();

  return (
    <Workbench
      inputs={
        <>
          <SubstrateSelector value={v} onChange={set} />
          <div className="grid grid-cols-2 gap-4">
            <NumberField label="Trace Width (mm)" step="0.1" value={v.width} onChange={(width) => set({ width })} />
            <NumberField label="Frequency (GHz)" step="0.1" value={v.freq} onChange={(freq) => set({ freq })} />
          </div>
        </>
      }
      results={
        <Results title="Results (with Dispersion)">
          {results ? (
            <>
              <Row label={`Z₀ @ ${v.freq} GHz`} value={`${results.z0.toFixed(2)} Ω`} tone="accent" large />
              <Row label={`εeff @ ${v.freq} GHz`} value={results.effectivePermittivity.toFixed(4)} />
              <Row label="Z₀ (quasi-static)" value={`${results.staticZ0.toFixed(2)} Ω`} />
              <Row label="εeff (quasi-static)" value={results.staticEffectivePermittivity.toFixed(4)} />
              <div className="flex flex-col gap-2 pt-3">
                {results.warnings.map((warning) => (
                  <Note key={warning} tone="warn">{warning}</Note>
                ))}
                <Note>Closed-form approximation: full Hammerstad–Jensen quasi-static model with finite conductor thickness and Kirschning–Jansen dispersion. Conductor/dielectric loss, roughness, solder mask, and enclosure effects are excluded; verify final geometry with a 2.5D/3D EM solver.</Note>
              </div>
            </>
          ) : (
            <Invalid />
          )}
        </Results>
      }
      stage={
        <TLineStage
          geometry={{ kind: 'microstrip', widthMm: parseFloat(v.width), heightMm: parseFloat(v.height), thicknessMm: parseFloat(v.thickness) }}
          label={`Microstrip cross-section, ${v.width} mm trace on ${v.height} mm substrate, with quasi-TEM field lines`}
          caption={results ? `λg = c / (f √εeff) = ${(299.792458 / parseFloat(v.freq) / Math.sqrt(results.effectivePermittivity)).toFixed(1)} mm at ${v.freq} GHz. The field lines are a qualitative quasi-TEM sketch, not a field solution; the travelling wave is drawn compressed to two cycles and slowed down.` : undefined}
        />
      }
    />
  );
}
