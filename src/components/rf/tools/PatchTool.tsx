'use client';

import dynamic from 'next/dynamic';
import { designRectangularPatch } from '@/lib/patchAntenna';
import { numberText } from '@/lib/urlParams';
import { useUrlState } from '@/lib/useUrlState';
import { stageLoading } from '../Stage';
import { Invalid, Note, NumberField, Results, Row, Workbench } from '../ui';

const PatchStage = dynamic(() => import('../three/PatchStage'), { ssr: false, loading: stageLoading });

const SCHEMA = {
  er: numberText('4.4', { min: 1 }),
  height: numberText('1.6', { above: 0 }), // mm
  freq: numberText('2.45', { above: 0 }), // GHz
};

export default function PatchTool() {
  const [v, set] = useUrlState(SCHEMA);
  const erVal = parseFloat(v.er);
  const heightVal = parseFloat(v.height);
  const freqVal = parseFloat(v.freq);
  const valid = [erVal, heightVal, freqVal].every(Number.isFinite) && erVal >= 1 && heightVal > 0 && freqVal > 0;
  // Balanis gives the model for substrates up to about 0.05 wavelengths; far beyond that it returns lengths near zero or below.
  const thickness = (heightVal * freqVal) / 299.792458;
  const results = valid && thickness <= 0.1 ? designRectangularPatch({ er: erVal, heightMm: heightVal, frequencyGHz: freqVal }) : null;

  return (
    <Workbench
      inputs={
        <div className="grid grid-cols-2 gap-4">
          <NumberField label="Dielectric Constant (εr)" step="0.1" value={v.er} onChange={(er) => set({ er })} />
          <NumberField label="Substrate Height (mm)" step="0.1" value={v.height} onChange={(height) => set({ height })} />
          <NumberField label="Target Frequency (GHz)" step="0.1" value={v.freq} onChange={(freq) => set({ freq })} className="col-span-2" />
        </div>
      }
      results={
        <Results title="Physical Dimensions">
          {results ? (
            <>
              <Row label="Patch Width (W)" value={`${results.widthMm.toFixed(2)} mm`} tone="accent" large />
              <Row label="Patch Length (L)" value={`${results.lengthMm.toFixed(2)} mm`} tone="accent" large />
              <Row label="Effective Permittivity (εeff)" value={results.effectivePermittivity.toFixed(3)} />
              <Row label="Edge Resistance at Resonance" value={`${results.edgeResistanceOhm.toFixed(1)} Ω`} />
              <Row label="Directivity" value={`${results.directivityDbi.toFixed(2)} dBi`} tone="good" />
              {thickness > 0.05 && <Note tone="warn" className="pt-3">The substrate is {thickness.toFixed(3)} wavelengths thick, more than the 0.05 the model is meant for. Take these sizes as a rough start only.</Note>}
              <Note className="pt-3">First-order models from Balanis, <i>Antenna Theory</i>, ch. 14, for the TM₀₁₀ mode on a thin substrate over an infinite ground plane. W, εeff, the fringing extension ΔL and L come from the transmission-line model. The edge resistance is 1 / (2(G₁ + G₁₂)), with the slot conductance G₁ and the mutual conductance G₁₂ between the two radiating slots integrated numerically. The directivity integrates the two-slot cavity-model pattern that the 3D view draws. Feed geometry, finite ground, conductor and dielectric loss, surface waves, fabrication tolerance, and bandwidth need full-wave EM.</Note>
            </>
          ) : (
            <Invalid>{valid ? `This substrate is ${thickness.toFixed(2)} free-space wavelengths thick. The model holds up to about 0.05: use a thinner substrate or a lower frequency.` : undefined}</Invalid>
          )}
        </Results>
      }
      stage={
        results && (
          <PatchStage
            widthMm={results.widthMm}
            lengthMm={results.lengthMm}
            effectiveLengthMm={results.effectiveLengthMm}
            heightMm={heightVal}
            freqGHz={freqVal}
            label={`Rectangular patch ${results.widthMm.toFixed(1)} by ${results.lengthMm.toFixed(1)} mm on a ${v.height} mm substrate, with its broadside pattern`}
          />
        )
      }
    />
  );
}
