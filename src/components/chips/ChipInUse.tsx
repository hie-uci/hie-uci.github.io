'use client';

import type { ComponentType } from 'react';
import VitalSigns from '@/components/home/vignettes/VitalSigns';
import ThzImaging from '@/components/home/vignettes/ThzImaging';
import VcoSpectrum from '@/components/home/vignettes/VcoSpectrum';
import SubThzLink from '@/components/home/vignettes/SubThzLink';
import ThzSpectroscopy from '@/components/home/vignettes/ThzSpectroscopy';
import RobotSafety from '@/components/home/vignettes/RobotSafety';
import BridgeMonitoring from '@/components/home/vignettes/BridgeMonitoring';
import AntennaPattern from '@/components/home/vignettes/AntennaPattern';
import type { ChipUse } from '@/data/chips';

const DRAWINGS: Record<ChipUse, ComponentType> = {
  vitalSigns: VitalSigns,
  thzImaging: ThzImaging,
  vcoSpectrum: VcoSpectrum,
  subThzLink: SubThzLink,
  thzSpectroscopy: ThzSpectroscopy,
  robotSafety: RobotSafety,
  bridgeMonitoring: BridgeMonitoring,
  antennaPattern: AntennaPattern,
};

/** The Home page's line drawings of what a chip is for, set in a row on its own page. */
export default function ChipInUse({ uses }: { uses: ChipUse[] }) {
  return (
    <div className="flex flex-wrap justify-center gap-x-20 gap-y-10">
      {uses.map((use) => {
        const Drawing = DRAWINGS[use];
        return <Drawing key={use} />;
      })}
    </div>
  );
}
