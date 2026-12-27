'use client';

import { freeSpacePathLossDb, radarMaxRangeM } from '@/lib/rfCalculators';
import { numberText } from '@/lib/urlParams';
import { useUrlState } from '@/lib/useUrlState';
import { Invalid, Note, NumberField, Results, Row, Workbench } from '../ui';

const SCHEMA = {
  pt: numberText('10'), // dBm
  pmin: numberText('-90'), // dBm, minimum detectable signal
  gt: numberText('15'), // dBi
  gr: numberText('15'), // dBi
  freq: numberText('60', { above: 0 }), // GHz
  rcs: numberText('10', { above: 0 }), // m^2
  loss: numberText('3', { min: 0 }), // dB
};

export default function RadarRangeTool() {
  const [v, set] = useUrlState(SCHEMA);

  const calcRadar = () => {
    const [txPowerDbm, txGainDbi, rxGainDbi, fGHz, rcsM2, minSignalDbm, lossDb] = [v.pt, v.gt, v.gr, v.freq, v.rcs, v.pmin, v.loss].map(parseFloat);
    if (![txPowerDbm, txGainDbi, rxGainDbi, fGHz, rcsM2, minSignalDbm, lossDb].every(Number.isFinite) || fGHz <= 0 || rcsM2 <= 0 || lossDb < 0) return null;
    const frequencyHz = fGHz * 1e9;
    return {
      R_max: radarMaxRangeM({ txPowerDbm, txGainDbi, rxGainDbi, frequencyHz, rcsM2, minSignalDbm, lossDb }),
      FSPL_100m: freeSpacePathLossDb(100, frequencyHz),
    };
  };
  const results = calcRadar();

  return (
    <Workbench
      inputs={
        <div className="grid grid-cols-2 gap-4">
          <NumberField label="Tx Power (dBm)" step="0.1" value={v.pt} onChange={(pt) => set({ pt })} />
          <NumberField label="Min Det. Signal (dBm)" step="0.1" value={v.pmin} onChange={(pmin) => set({ pmin })} />
          <NumberField label="Tx Ant. Gain (dBi)" step="0.1" value={v.gt} onChange={(gt) => set({ gt })} />
          <NumberField label="Rx Ant. Gain (dBi)" step="0.1" value={v.gr} onChange={(gr) => set({ gr })} />
          <NumberField label="Frequency (GHz)" step="0.1" value={v.freq} onChange={(freq) => set({ freq })} />
          <NumberField label="RCS σ (m²)" step="0.1" value={v.rcs} onChange={(rcs) => set({ rcs })} />
          <NumberField label="Aggregate System / Propagation Loss (dB)" min="0" step="0.1" value={v.loss} onChange={(loss) => set({ loss })} className="col-span-2" />
        </div>
      }
      results={
        <Results>
          {results ? (
            <>
              <Row label="Max Radar Range" value={`${results.R_max.toFixed(1)} m`} tone="accent" large />
              <Row label="FSPL @ 100m" value={`${results.FSPL_100m.toFixed(1)} dB`} />
            </>
          ) : (
            <Invalid />
          )}
          <Note className="pt-3">
            Closed-form monostatic radar range equation using the entered aggregate loss. Gains, RCS, loss, and minimum detectable power are assumed constant and mutually consistent; real detection probability also depends on waveform integration, target fluctuation, clutter, noise figure, CFAR threshold, polarization, and atmospheric/weather loss.
          </Note>
        </Results>
      }
    />
  );
}
