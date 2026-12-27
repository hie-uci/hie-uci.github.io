'use client';

import 'katex/dist/katex.min.css';
import { BlockMath } from 'react-katex';
import { RFModelBadge, type RFModelLevel } from '@/components/RFModelBadge';

/** A named formula with its model level, typeset by KaTeX. */
export function FormulaCard({ title, math, level = 'identity', note }: { title: string; math: string; level?: RFModelLevel; note?: string }) {
  return (
    <div className="panel flex min-w-0 flex-col gap-3 p-5">
      <h3 className="kicker">{title}</h3>
      <RFModelBadge level={level} />
      <div className="overflow-x-auto py-2 text-lg text-ink">
        <BlockMath math={math} />
      </div>
      {note && <p className="text-xs leading-relaxed text-ink-3">{note}</p>}
    </div>
  );
}

export function FormulaGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="@container">
      <div className="grid grid-cols-1 gap-4 @xl:grid-cols-2">{children}</div>
    </div>
  );
}
