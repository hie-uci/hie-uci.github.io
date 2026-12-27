import React from 'react';

export type RFModelLevel = 'identity' | 'closed-form' | 'rule-of-thumb' | 'simulation';

const LEVELS: Record<RFModelLevel, { label: string; dot: string }> = {
  identity: { label: 'Exact identity', dot: 'bg-emerald-600 dark:bg-emerald-400' },
  'closed-form': { label: 'Closed-form approximation', dot: 'bg-trace' },
  'rule-of-thumb': { label: 'Rule of thumb', dot: 'bg-amber-600 dark:bg-amber-400' },
  simulation: { label: 'Requires simulation', dot: 'bg-violet-600 dark:bg-violet-400' },
};

/** How far to trust a model: a coloured dot and the level's name. */
export function RFModelBadge({ level, detail }: { level: RFModelLevel; detail?: string }) {
  const config = LEVELS[level];
  return (
    <span title={detail} className="inline-flex w-fit items-center gap-2 text-xs font-semibold text-ink-2">
      <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}
