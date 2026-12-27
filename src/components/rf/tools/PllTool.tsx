'use client';

import { passiveLoopFilter2 } from '@/lib/rfCalculators';
import { numberText } from '@/lib/urlParams';
import { useUrlState } from '@/lib/useUrlState';
import { Invalid, Note, NumberField, Results, Row, Workbench } from '../ui';

const SCHEMA = {
  fc: numberText('100', { above: 0 }), // kHz
  pm: numberText('45', { above: 0, below: 90 }), // degrees
  kvco: numberText('50', { above: 0 }), // MHz/V
  icp: numberText('5', { above: 0 }), // mA
  n: numberText('100', { above: 0 }), // divider
};

const capacitance = (farads: number) => `${(farads * 1e12 > 1000 ? farads * 1e9 : farads * 1e12).toFixed(2)} ${farads * 1e12 > 1000 ? 'nF' : 'pF'}`;

export default function PllTool() {
  const [v, set] = useUrlState(SCHEMA);

  const calcPLL = () => {
    const [fcKHz, pmDeg, kvcoMHz, icpMA, nDiv] = [v.fc, v.pm, v.kvco, v.icp, v.n].map(parseFloat);
    if (![fcKHz, pmDeg, kvcoMHz, icpMA, nDiv].every(Number.isFinite) || fcKHz <= 0 || pmDeg <= 0 || pmDeg >= 90 || kvcoMHz <= 0 || icpMA <= 0 || nDiv <= 0) return null;
    const f = passiveLoopFilter2({ crossoverHz: fcKHz * 1e3, phaseMarginDeg: pmDeg, kvcoHzPerV: kvcoMHz * 1e6, chargePumpA: icpMA * 1e-3, divider: nDiv });
    return { C1: f.c1F, C2: f.c2F, R2: f.r2Ohm };
  };
  const results = calcPLL();

  return (
    <Workbench
      inputs={
        <div className="grid grid-cols-2 gap-4">
          <NumberField label="Target Unity-Gain Crossover (kHz)" value={v.fc} onChange={(fc) => set({ fc })} />
          <NumberField label="Phase Margin (Degrees)" value={v.pm} onChange={(pm) => set({ pm })} />
          <NumberField label="VCO Gain (MHz/V)" value={v.kvco} onChange={(kvco) => set({ kvco })} />
          <NumberField label="Charge Pump Current (mA)" value={v.icp} onChange={(icp) => set({ icp })} />
          <NumberField label="Feedback Divider Ratio (N)" step="1" value={v.n} onChange={(n) => set({ n })} className="col-span-2" />
        </div>
      }
      results={
        <Results title="Filter Components">
          {results ? (
            <>
              <Row label="Shunt Capacitor (C1)" value={capacitance(results.C1)} tone="accent" large />
              <Row label="Series Capacitor (C2)" value={capacitance(results.C2)} tone="accent" large />
              <Row label="Series Resistor (R2)" value={`${(results.R2 > 1000 ? results.R2 / 1e3 : results.R2).toFixed(2)} ${results.R2 > 1000 ? 'kΩ' : 'Ω'}`} tone="good" large />
            </>
          ) : (
            <Invalid />
          )}
          <Note className="pt-3">
            Ideal Type-II, second-order charge-pump PLL synthesis using Kpd=Icp/(2π), Kvco in Hz/V, no extra pole, and the entered crossover/phase margin. Charge-pump output resistance, VCO input capacitance, leakage, delay, reference spurs, discrete component choices, and PVT are excluded; verify the implemented loop in a PLL simulator before tapeout or hardware release.
          </Note>
        </Results>
      }
    />
  );
}
