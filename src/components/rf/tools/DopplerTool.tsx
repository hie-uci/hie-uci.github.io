'use client';

import { dopplerShiftHz } from '@/lib/rfCalculators';
import { numberText } from '@/lib/urlParams';
import { useUrlState } from '@/lib/useUrlState';
import { Invalid, Note, NumberField, Results, Row, Workbench } from '../ui';

const SCHEMA = {
  freq: numberText('60', { above: 0 }), // GHz
  vel: numberText('30'), // m/s
};

export default function DopplerTool() {
  const [v, set] = useUrlState(SCHEMA);
  const fGHz = parseFloat(v.freq);
  const velocity = parseFloat(v.vel);
  const valid = Number.isFinite(fGHz) && Number.isFinite(velocity) && fGHz > 0;
  const shiftKHz = valid ? dopplerShiftHz(fGHz * 1e9, velocity) / 1000 : null;

  return (
    <Workbench
      inputs={
        <>
          <NumberField label="Carrier Frequency (GHz)" step="0.1" value={v.freq} onChange={(freq) => set({ freq })} />
          <NumberField label="Radial Velocity (m/s, + approaching)" step="1" value={v.vel} onChange={(vel) => set({ vel })} />
        </>
      }
      results={
        <Results>
          {shiftKHz !== null ? <Row label="Doppler Shift (fd)" value={`${shiftKHz.toFixed(2)} kHz`} tone="accent" large /> : <Invalid />}
          <Note className="pt-3">Monostatic, narrowband, direct line-of-sight approximation fd=2v/λ. Positive velocity is defined here as approaching, so positive fd is an upshift.</Note>
        </Results>
      }
    />
  );
}
