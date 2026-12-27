'use client';

import { thermalNoise } from '@/lib/rfCalculators';
import { numberText } from '@/lib/urlParams';
import { useUrlState } from '@/lib/useUrlState';
import { Invalid, NumberField, Results, Row, Workbench } from '../ui';

const SCHEMA = {
  temp: numberText('290', { above: 0 }), // K
  bw: numberText('1000', { above: 0 }), // MHz
};

export default function ThermalNoiseTool() {
  const [v, set] = useUrlState(SCHEMA);
  const temperature = parseFloat(v.temp);
  const bandwidthHz = parseFloat(v.bw) * 1e6;
  const valid = Number.isFinite(temperature) && Number.isFinite(bandwidthHz) && temperature > 0 && bandwidthHz > 0;
  const noise = valid ? thermalNoise(temperature, bandwidthHz) : null;

  return (
    <Workbench
      inputs={
        <>
          <NumberField label="Temperature (K)" step="1" value={v.temp} onChange={(temp) => set({ temp })} />
          <NumberField label="Bandwidth (MHz)" step="1" value={v.bw} onChange={(bw) => set({ bw })} />
        </>
      }
      results={
        <Results>
          {noise ? (
            <>
              <Row label="Noise Density" value={`${noise.densityDbmPerHz.toFixed(1)} dBm/Hz`} tone="accent" large />
              <Row label="Total Noise Power" value={`${noise.powerDbm.toFixed(1)} dBm`} />
            </>
          ) : (
            <Invalid>Invalid input</Invalid>
          )}
        </Results>
      }
    />
  );
}
