'use client';

import { spotJitterDensity } from '@/lib/rfCalculators';
import { numberText } from '@/lib/urlParams';
import { useUrlState } from '@/lib/useUrlState';
import { Invalid, Note, NumberField, Results, Row, Workbench } from '../ui';

const SCHEMA = {
  pn: numberText('-100'), // dBc/Hz
  fc: numberText('10', { above: 0 }), // GHz
  offset: numberText('1', { above: 0 }), // MHz
};

export default function PhaseNoiseTool() {
  const [v, set] = useUrlState(SCHEMA);

  // Spot jitter density from one phase-noise value (IEEE Std 1139: S_phi(f) = 2 L(f)).
  const calcJitter = () => {
    const L_dBc = parseFloat(v.pn);
    const f_c = parseFloat(v.fc) * 1e9;
    const f_offset = parseFloat(v.offset) * 1e6;
    if (![L_dBc, f_c, f_offset].every(Number.isFinite) || f_c <= 0 || f_offset <= 0) return null;
    return { time_jitter_fs: spotJitterDensity(L_dBc, f_c) * 1e15, offsetMHz: f_offset / 1e6 };
  };
  const results = calcJitter();

  return (
    <Workbench
      inputs={
        <>
          <NumberField label="Phase Noise L(f) (dBc/Hz)" step="1" value={v.pn} onChange={(pn) => set({ pn })} />
          <NumberField label="Carrier Frequency (GHz)" step="0.1" value={v.fc} onChange={(fc) => set({ fc })} />
          <NumberField label="Offset Frequency (MHz)" step="0.1" value={v.offset} onChange={(offset) => set({ offset })} />
        </>
      }
      results={
        <Results>
          {results ? (
            <Row label={`Spot Jitter Density @ ${results.offsetMHz.toFixed(3)} MHz`} value={`${results.time_jitter_fs.toFixed(3)} fs/√Hz`} tone="accent" large />
          ) : (
            <Invalid />
          )}
          <Note className="pt-3">Note: Spot jitter provides the timing jitter density. Total RMS jitter requires integrating L(f) over an offset bandwidth.</Note>
        </Results>
      }
    />
  );
}
