'use client';

import dynamic from 'next/dynamic';
import { BlockMath } from 'react-katex';
import 'katex/dist/katex.min.css';
import { waveguideTable } from '@/app/rf-toolbox/data';
import { waveguideTE10 } from '@/lib/rfMath';
import { numberText } from '@/lib/urlParams';
import { useUrlState } from '@/lib/useUrlState';
import { stageLoading } from '../Stage';
import { DataTable, Invalid, Note, NumberField, Results, Row, SubHeading, Workbench } from '../ui';

const WaveguideStage = dynamic(() => import('../three/WaveguideStage'), { ssr: false, loading: stageLoading });

const SCHEMA = {
  a: numberText('22.86', { above: 0 }), // mm, WR90
  freq: numberText('10', { above: 0 }), // GHz
};

function WaveguideTableSection() {
  return (
    <div>
      <SubHeading>Standard Rectangular Waveguides Table</SubHeading>
      <div className="panel mb-4 p-5 text-ink">
        <h3 className="kicker mb-2">Cutoff Frequencies (TE10 Mode)</h3>
        <BlockMath math="f_c = \frac{c}{2a} \approx \frac{149.9}{a} \text{ GHz (for a in mm)}" />
      </div>
      <DataTable
        columns={[
          { label: 'GB/T Model' },
          { label: 'EIA (WR)', className: 'font-medium text-trace-2-ink' },
          { label: 'Frequency (GHz)', className: 'readout text-ink' },
          { label: 'Width a (mm)', className: 'readout text-ink' },
          { label: 'Height b (mm)', className: 'readout text-ink' },
          { label: 'TE₁₀ Cutoff (GHz)', className: 'readout text-ink' },
        ]}
        rows={waveguideTable.map((r) => [r.gb, r.wr, r.freq, r.a, r.b, (299.792458 / (2 * parseFloat(r.a))).toFixed(2)])}
      />
      <Note className="mt-3">Designations, recommended ranges and inside dimensions per IEC 60153-2 (R-numbers, the GB/T BJ series) and EIA WR sizes; the cutoff column is c/2a for an air-filled guide.</Note>
    </div>
  );
}

export default function WaveguideTool() {
  const [v, set] = useUrlState(SCHEMA);
  const aVal = parseFloat(v.a);
  const fVal = parseFloat(v.freq);
  const valid = Number.isFinite(aVal) && Number.isFinite(fVal) && aVal > 0 && fVal > 0;
  const result = valid ? waveguideTE10(aVal, fVal) : null;

  return (
    <div className="flex flex-col gap-10">
      <Workbench
        inputs={
          <div className="grid grid-cols-2 gap-4">
            <NumberField label="Broad Dimension 'a' (mm)" value={v.a} onChange={(a) => set({ a })} />
            <NumberField label="Frequency (GHz)" value={v.freq} onChange={(freq) => set({ freq })} />
          </div>
        }
        results={
          <Results>
            {result ? (
              <>
                <Row label="Cutoff Frequency (fc)" value={`${result.cutoffGHz.toFixed(3)} GHz`} tone="accent" large />
                {result.guideWavelengthMm !== null ? (
                  <Row label="Guide Wavelength (λg)" value={`${result.guideWavelengthMm.toFixed(2)} mm`} />
                ) : (
                  <Row label="Below cutoff · attenuation" value={`${result.attenuationDbPerMm.toFixed(3)} dB/mm`} tone="warn" />
                )}
                <Row label="Free-space Wavelength (λ₀)" value={`${result.lambda0Mm.toFixed(2)} mm`} />
                <Note className="pt-3">Air-filled guide with perfectly conducting walls. The 3D view draws b = a/2, the proportion of standard WR sizes; the TE10 cutoff does not depend on b.</Note>
              </>
            ) : (
              <Invalid />
            )}
          </Results>
        }
        stage={
          result && (
            <WaveguideStage
              aMm={aVal}
              bMm={aVal / 2}
              guideWavelengthMm={result.guideWavelengthMm}
              attenuationDbPerMm={result.attenuationDbPerMm}
              label={`TE10 electric field in a ${v.a} mm waveguide at ${v.freq} GHz, ${result.propagating ? 'propagating' : 'below cutoff'}`}
            />
          )
        }
      />
      <WaveguideTableSection />
    </div>
  );
}
