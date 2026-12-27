'use client';

import { dielectricsTable } from '@/app/rf-toolbox/data';
import { DataTable, Note } from '../ui';

export default function SubstrateMaterialsTool() {
  return (
    <div>
      <DataTable
        columns={[
          { label: 'Material / Product', className: 'font-medium text-ink' },
          { label: 'Dielectric Const (εr)', className: 'readout text-accent-ink' },
          { label: 'Loss Tangent (tan δ)', className: 'readout text-trace-2-ink' },
          { label: 'Common Thicknesses', className: 'text-ink-2' },
        ]}
        rows={dielectricsTable.map((r) => [r.name, r.er, r.tand, r.thickness])}
      />
      <Note className="mt-3">Rogers rows give the process Dk and the dissipation factor at 10 GHz, 23 °C, from the manufacturer&apos;s data sheets; calculator presets use the design Dk where Rogers publishes one (RO4003C 3.55, RO4350B 3.66). Ceramic rows are typical values, and the GaAs loss tangent is the measured 5.6 × 10⁻⁴ at 9.4 GHz (Applied Physics Letters, 1967). Dk is method- and frequency-dependent; always use the laminate vendor&apos;s value appropriate to the intended field solver and stackup.</Note>
    </div>
  );
}
