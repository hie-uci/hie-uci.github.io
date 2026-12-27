'use client';

import { IP3_ABOVE_IP1DB_DB, IP3_ABOVE_OP1DB_DB } from '@/lib/rfCalculators';
import { numberText } from '@/lib/urlParams';
import { useUrlState } from '@/lib/useUrlState';
import { Invalid, Note, NumberField, Results, Row, Workbench } from '../ui';

const SCHEMA = { op1db: numberText('10') }; // dBm

export default function LinearityTool() {
  const [v, set] = useUrlState(SCHEMA);
  const p1 = parseFloat(v.op1db);
  const oip3 = Number.isFinite(p1) ? p1 + IP3_ABOVE_OP1DB_DB : null;

  return (
    <Workbench
      inputs={<NumberField label="Output 1 dB Compression Point, OP1dB (dBm)" step="0.1" value={v.op1db} onChange={(op1db) => set({ op1db })} />}
      results={
        <Results>
          {oip3 !== null ? <Row label="Estimated OIP3" value={`${oip3.toFixed(1)} dBm`} tone="accent" large /> : <Invalid>Invalid input</Invalid>}
          <Note className="pt-3">For a memoryless cubic nonlinearity y = a₁x + a₃x³, IIP3 = IP1dB + {IP3_ABOVE_IP1DB_DB.toFixed(2)} dB at the input and OIP3 = OP1dB + {IP3_ABOVE_OP1DB_DB.toFixed(2)} dB at the output, since OP1dB sits 1 dB under the linear extrapolation that defines OIP3. The offset varies substantially by circuit, bias, frequency, matching, thermal effects, and measurement definition; do not use it as a substitute for two-tone characterization.</Note>
        </Results>
      }
    />
  );
}
