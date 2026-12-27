'use client';

import dynamic from 'next/dynamic';
import { skinDepth } from '@/lib/rfCalculators';
import { numberText, oneOf } from '@/lib/urlParams';
import { useUrlState } from '@/lib/useUrlState';
import { stageLoading } from '../Stage';
import { Invalid, Note, NumberField, Results, Row, SelectField, Workbench } from '../ui';

const SkinDepthStage = dynamic(() => import('../three/SkinDepthStage'), { ssr: false, loading: stageLoading });

// Resistivity in Ω·m at 20 °C.
const CONDUCTORS = [
  { value: '1.68e-8', label: 'Copper (1.68×10⁻⁸ Ω·m)' },
  { value: '2.65e-8', label: 'Aluminum (2.65×10⁻⁸ Ω·m)' },
  { value: '2.44e-8', label: 'Gold (2.44×10⁻⁸ Ω·m)' },
  { value: '1.59e-8', label: 'Silver (1.59×10⁻⁸ Ω·m)' },
];

const SCHEMA = {
  rho: oneOf('1.68e-8', CONDUCTORS.map((c) => c.value)),
  freq: numberText('2.45', { above: 0 }), // GHz
};

export default function SkinDepthTool() {
  const [v, set] = useUrlState(SCHEMA);
  const rho = parseFloat(v.rho);
  const fGHz = parseFloat(v.freq);
  const valid = Number.isFinite(rho) && Number.isFinite(fGHz) && rho > 0 && fGHz > 0;
  const results = valid ? skinDepth(rho, fGHz * 1e9) : null;
  const depthUm = results ? results.depthM * 1e6 : 0;

  return (
    <Workbench
      inputs={
        <>
          <SelectField label="Conductor Material" value={v.rho} onChange={(next) => set({ rho: next })} options={CONDUCTORS} />
          <NumberField label="Frequency (GHz)" step="0.1" value={v.freq} onChange={(freq) => set({ freq })} />
        </>
      }
      results={
        <Results>
          {results ? (
            <>
              <Row label="Skin Depth (δ)" value={`${depthUm.toFixed(3)} μm`} tone="accent" large />
              <Row label="Surface Resistance (Rs)" value={`${results.surfaceResistanceOhm.toFixed(5)} Ω/sq`} />
              <Note className="pt-3">Good-conductor formulas δ = √(2ρ/ωμ₀) and Rs = ρ/δ for a flat conductor much thicker than δ, with μr = 1 and 20 °C bulk resistivity; against the exact propagation constant the error is below 10⁻⁷ for metals up to 100 GHz. Temperature, alloys and plating, surface roughness, and the anomalous skin effect are excluded.</Note>
            </>
          ) : (
            <Invalid />
          )}
        </Results>
      }
      stage={
        results && <SkinDepthStage depthUm={depthUm} frequencyGHz={fGHz} label={`Current density in a conductor at ${v.freq} GHz, decaying with a skin depth of ${depthUm.toFixed(2)} micrometres`} />
      }
    />
  );
}
