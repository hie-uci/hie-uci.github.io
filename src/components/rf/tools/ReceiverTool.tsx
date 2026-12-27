'use client';

import { receiverBudget } from '@/lib/rfCalculators';
import { numberText } from '@/lib/urlParams';
import { useUrlState } from '@/lib/useUrlState';
import { Invalid, Note, NumberField, Results, Row, Workbench } from '../ui';

const SCHEMA = {
  bw: numberText('20', { above: 0 }), // MHz
  nf: numberText('3.5', { min: 0 }), // dB
  iip3: numberText('-5.0'), // dBm
  snr: numberText('10.0'), // dB
  loss: numberText('2.0', { min: 0 }), // dB
};

export default function ReceiverTool() {
  const [v, set] = useUrlState(SCHEMA);

  const calcReceiver = () => {
    const [bandwidthMHz, noiseFigureDb, iip3Dbm, requiredSnrDb, implementationLossDb] = [v.bw, v.nf, v.iip3, v.snr, v.loss].map(parseFloat);
    if (![bandwidthMHz, noiseFigureDb, iip3Dbm, requiredSnrDb, implementationLossDb].every(Number.isFinite) || bandwidthMHz <= 0 || noiseFigureDb < 0 || implementationLossDb < 0) return null; // no receiver is quieter than kT0B
    const r = receiverBudget({ bandwidthHz: bandwidthMHz * 1e6, noiseFigureDb, iip3Dbm, requiredSnrDb, implementationLossDb });
    return { noiseFloor: r.noiseFloorDbm, sfdr: r.sfdrDb, sensitivity: r.sensitivityDbm };
  };
  const results = calcReceiver();

  return (
    <Workbench
      inputs={
        <div className="grid grid-cols-2 gap-4">
          <NumberField label="Bandwidth (MHz)" value={v.bw} onChange={(bw) => set({ bw })} />
          <NumberField label="System NF (dB)" step="0.1" value={v.nf} onChange={(nf) => set({ nf })} />
          <NumberField label="System IIP3 (dBm)" step="0.1" value={v.iip3} onChange={(iip3) => set({ iip3 })} />
          <NumberField label="Required SNR (dB)" step="0.1" value={v.snr} onChange={(snr) => set({ snr })} />
          <NumberField label="Implementation Loss (dB)" step="0.1" value={v.loss} onChange={(loss) => set({ loss })} className="col-span-2" />
        </div>
      }
      results={
        <Results title="Performance Metrics">
          {results ? (
            <>
              <Row label="Input-Referred Receiver Noise" value={`${results.noiseFloor.toFixed(2)} dBm`} />
              <Row label="Spurious-Free Dynamic Range (SFDR)" value={`${results.sfdr.toFixed(2)} dB`} tone="accent" />
              <Row label="Receiver Sensitivity" value={`${results.sensitivity.toFixed(2)} dBm`} tone="good" large />
              <Note className="pt-3">Uses −174 dBm/Hz at 290 K plus bandwidth and NF. SFDR = (2/3)(IIP3 − N), with N the noise floor integrated over the stated bandwidth, is the range at which two equal in-band tones produce third-order products just at the floor; blockers, reciprocal mixing, compression, quantization, and phase-noise limits are excluded. Sensitivity adds the required SNR and the implementation loss to N.</Note>
            </>
          ) : (
            <Invalid />
          )}
        </Results>
      }
    />
  );
}
