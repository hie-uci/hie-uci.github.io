'use client';

import { powerLevels, type PowerUnit } from '@/lib/rfCalculators';
import { numberText, oneOf } from '@/lib/urlParams';
import { useUrlState } from '@/lib/useUrlState';
import { Invalid, NumberField, Results, Row, SelectField, Workbench } from '../ui';

const SCHEMA = {
  unit: oneOf<PowerUnit>('dBm', ['dBm', 'W', 'mW']),
  value: numberText('30'),
};

export default function PowerTool() {
  // Watts and milliwatts must be positive; a link that says otherwise gets the default value.
  const [v, set] = useUrlState(SCHEMA, ({ unit, value }) => (unit !== 'dBm' && !(parseFloat(value) > 0) ? { value: SCHEMA.value.def } : {}));
  const value = parseFloat(v.value);
  const results = !Number.isFinite(value) || (v.unit !== 'dBm' && value <= 0) ? null : powerLevels(value, v.unit);

  return (
    <Workbench
      inputs={
        <>
          <SelectField
            label="Input Unit"
            value={v.unit}
            onChange={(unit) => set({ unit })}
            options={[
              { value: 'dBm', label: 'dBm' },
              { value: 'W', label: 'Watts (W)' },
              { value: 'mW', label: 'Milliwatts (mW)' },
            ]}
          />
          <NumberField label="Value" value={v.value} onChange={(next) => set({ value: next })} />
        </>
      }
      results={
        <Results title="Calculated Results">
          {results ? (
            <>
              <Row label="dBm" value={`${results.dBm.toFixed(4)} dBm`} />
              <Row label="dBW" value={`${results.dBW.toFixed(4)} dBW`} />
              <Row label="Milliwatts" value={`${results.mW.toFixed(6)} mW`} />
              <Row label="Watts" value={`${results.W.toExponential(4)} W`} />
            </>
          ) : (
            <Invalid>Invalid input</Invalid>
          )}
        </Results>
      }
    />
  );
}
