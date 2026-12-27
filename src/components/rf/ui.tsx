// The instrument parts the toolbox's calculators, tables and references are built from.
import { useId, type ReactNode } from 'react';

/** A labelled numeric text box. The value stays the typed string so partial input survives. */
export function NumberField({
  label,
  value,
  onChange,
  step = 'any',
  min,
  placeholder,
  suffix,
  className = '',
}: {
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  step?: string;
  min?: string;
  placeholder?: string;
  suffix?: string;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={`flex flex-col justify-end ${className}`}>
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="flex items-center gap-2">
        <input id={id} type="number" step={step} min={min} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} className="rf-input font-mono" />
        {suffix && <span className="text-xs text-ink-3">{suffix}</span>}
      </div>
    </div>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  className = '',
}: {
  label: ReactNode;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)} className="rf-input">
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  );
}

/**
 * The calculator frame: inputs and results in one hairline grid. With a `stage` (a 3D view) or a
 * `figure` (a chart) the results sit under the inputs and the picture takes the other column.
 */
export function Workbench({ inputs, results, stage, figure }: { inputs: ReactNode; results: ReactNode; stage?: ReactNode; figure?: ReactNode }) {
  const picture = stage !== undefined || figure !== undefined;
  return (
    <div className="@container">
      <div className="grid overflow-hidden rounded-xl border border-line @2xl:grid-cols-2">
        {picture ? (
          <>
            <div className="flex min-w-0 flex-col">
              <div className="flex flex-col gap-4 p-5">{inputs}</div>
              <div className="grow border-t border-line bg-bg-raised p-5">{results}</div>
            </div>
            <div className={`min-w-0 border-t border-line bg-bg-raised @2xl:border-l @2xl:border-t-0 ${stage !== undefined ? 'graph-grid' : ''}`}>
              {/* A fixed height: stretched to a tall input column, the 3D camera would crop the model. */}
              {stage !== undefined ? <div className="relative h-[320px] overflow-hidden @2xl:h-[460px]">{stage}</div> : figure}
            </div>
          </>
        ) : (
          <>
            <div className="flex min-w-0 flex-col gap-4 p-5">{inputs}</div>
            <div className="min-w-0 border-t border-line bg-bg-raised p-5 @2xl:border-l @2xl:border-t-0">{results}</div>
          </>
        )}
      </div>
    </div>
  );
}

/** The results half of a calculator: a kicker heading over ruled rows and notes. */
export function Results({ title = 'Results', children }: { title?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="kicker">{title}</h2>
      <div className="flex flex-col divide-y divide-line">{children}</div>
    </div>
  );
}

const TONES = { ink: 'text-ink', accent: 'text-accent-ink', good: 'text-trace-2-ink', alert: 'text-alert', warn: 'text-marker-ink' };

/** One result: its name on the left, the figure on the right. */
export function Row({ label, value, tone = 'ink', large = false }: { label: ReactNode; value: ReactNode; tone?: keyof typeof TONES; large?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <span className="text-sm text-ink-2">{label}</span>
      <span className={`readout shrink-0 text-right ${large ? 'text-lg font-semibold' : 'text-sm'} ${TONES[tone]}`}>{value}</span>
    </div>
  );
}

export function Invalid({ children = 'Invalid input values' }: { children?: ReactNode }) {
  return <p className="py-2 text-sm text-ink-3">{children}</p>;
}

/** Assumptions and limits of a model, in small print. */
export function Note({ children, tone = 'muted', className = '' }: { children: ReactNode; tone?: 'muted' | 'warn'; className?: string }) {
  return <p className={`text-xs leading-relaxed ${tone === 'warn' ? 'text-marker-ink' : 'text-ink-3'} ${className}`}>{children}</p>;
}

/** A section heading inside a tool that holds more than one table or formula set. */
export function SubHeading({ children }: { children: ReactNode }) {
  return <h2 className="mb-4 text-lg font-semibold text-ink">{children}</h2>;
}

export interface Column {
  label: string;
  /** Classes for the body cells of this column. */
  className?: string;
}

export function DataTable({ columns, rows }: { columns: Column[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line bg-bg-raised">
          <tr>
            {columns.map((column) => (
              <th key={column.label} scope="col" className="kicker px-4 py-3 align-bottom text-[11px]">{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line bg-surface">
          {rows.map((cells, i) => (
            <tr key={i} className="transition-colors hover:bg-bg-raised">
              {cells.map((cell, k) => (
                <td key={columns[k].label} className={`px-4 py-2.5 ${columns[k].className ?? 'text-ink'}`}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
