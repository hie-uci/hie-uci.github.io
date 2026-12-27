'use client';

import { vswrTable } from '@/app/rf-toolbox/data';
import { vswrMetrics } from '@/lib/rfCalculators';
import { numberText, oneOf } from '@/lib/urlParams';
import { useUrlState } from '@/lib/useUrlState';
import StandingWavePlot from '../StandingWavePlot';
import { DataTable, Invalid, NumberField, Results, Row, SelectField, SubHeading, Workbench } from '../ui';

type InputType = 'vswr' | 'rl' | 'gamma';

const SCHEMA = {
  type: oneOf<InputType>('vswr', ['vswr', 'rl', 'gamma']),
  value: numberText('2.0', { min: 0 }),
};

const inRange = (type: InputType, value: number) => (type === 'vswr' ? value >= 1 : type === 'rl' ? value >= 0 : value >= 0 && value <= 1);

// Identities go infinite at a perfect match or a total reflection.
const finite = (value: number, digits: number) => (Number.isFinite(value) ? value.toFixed(digits) : '∞');

function VswrTableSection() {
  return (
    <div>
      <SubHeading>VSWR & Power Transmission Table</SubHeading>
      <DataTable
        columns={[
          { label: 'VSWR', className: 'readout text-accent-ink' },
          { label: 'Return Loss (dB)', className: 'readout text-ink' },
          { label: 'Trans. Loss (dB)', className: 'readout text-ink' },
          { label: 'Refl. Coeff (Γ)', className: 'readout text-ink' },
          { label: 'Trans. Power (%)', className: 'readout text-ink' },
          { label: 'Refl. Power (%)', className: 'readout text-alert' },
        ]}
        rows={vswrTable.map((r) => [r.vswr, r.rl, r.transLoss, r.reflCoeff, r.transPower, r.reflPower])}
      />
    </div>
  );
}

export default function VswrTool() {
  // The valid range depends on the input type, so it is checked after the link is read.
  const [v, set] = useUrlState(SCHEMA, ({ type, value }) => (value !== SCHEMA.value.def && !inRange(type, parseFloat(value)) ? { value: SCHEMA.value.def } : {}));
  const value = parseFloat(v.value);
  const m = Number.isFinite(value) && inRange(v.type, value) ? vswrMetrics({ kind: v.type === 'rl' ? 'returnLoss' : v.type, value }) : null;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-6">
        <Workbench
          inputs={
            <>
              <SelectField
                label="Input Parameter"
                value={v.type}
                onChange={(type) => set({ type })}
                options={[
                  { value: 'vswr', label: 'VSWR' },
                  { value: 'rl', label: 'Return Loss (dB)' },
                  { value: 'gamma', label: 'Reflection Coefficient (|Γ|)' },
                ]}
              />
              <NumberField label="Value" value={v.value} onChange={(next) => set({ value: next })} />
            </>
          }
          results={
            <Results title="Calculated Results">
              {m ? (
                <>
                  <Row label="VSWR" value={`${finite(m.vswr, 4)} : 1`} />
                  <Row label="Return Loss" value={`${finite(m.returnLossDb, 3)} dB`} />
                  <Row label="|Γ|" value={m.gamma.toFixed(6)} />
                  <Row label="Mismatch Loss" value={`${finite(m.mismatchLossDb, 4)} dB`} />
                  <Row label="Reflected Power" value={`${m.reflectedPercent.toFixed(2)} %`} tone="alert" />
                  <Row label="Transmitted Power" value={`${m.transmittedPercent.toFixed(2)} %`} tone="good" />
                </>
              ) : (
                <Invalid>Invalid input</Invalid>
              )}
            </Results>
          }
        />
        {m && (
          <div className="readout-panel">
            <StandingWavePlot gamma={m.gamma} />
          </div>
        )}
      </div>
      <VswrTableSection />
    </div>
  );
}
