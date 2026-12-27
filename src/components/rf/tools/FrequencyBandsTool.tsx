'use client';

import { freqBandsTable } from '@/app/rf-toolbox/data';
import { DataTable, Note } from '../ui';

export default function FrequencyBandsTool() {
  return (
    <div>
      <DataTable
        columns={[
          { label: 'Band Name', className: 'font-medium text-accent-ink' },
          { label: 'Frequency Range', className: 'readout text-ink' },
          { label: 'Wavelength', className: 'text-ink-2' },
          { label: 'Typical Applications' },
        ]}
        rows={freqBandsTable.map((r) => [r.band, r.freq, r.wavelength, r.applications])}
      />
      <Note className="mt-3">“FR3” has no single globally allocated 7.125–15.35 GHz block. The entries below identify separate WRC-27 study ranges and label them as study candidates, not existing mobile allocations. “Sub-THz” and “THz” overlap near 0.3 THz in common engineering usage.</Note>
    </div>
  );
}
