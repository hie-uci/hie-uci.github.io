import type { CSSProperties, ReactNode } from 'react';
import { justifiedRows } from '@/lib/justifiedRows';

interface JustifiedRowsProps<T> {
  items: T[];
  /** Width over height of an item's picture. */
  ratio: (item: T) => number;
  itemKey: (item: T) => string;
  children: (item: T) => ReactNode;
  /** Sum of the ratios in a full row from sm up: a larger number makes smaller pictures. */
  perRow: number;
  /** Vertical and horizontal gaps, and the row height on phones as `[--row:112px]`. */
  className: string;
  rowClassName: string;
}

/**
 * Pictures of any shape in rows that fill the line at one height, uncropped: widths grow in proportion
 * to the aspect ratio. From sm up the rows are chosen by justifiedRows; phones wrap at a fixed height.
 */
export default function JustifiedRows<T>({ items, ratio, itemKey, children, perRow, className, rowClassName }: JustifiedRowsProps<T>) {
  const ratios = items.map(ratio);
  const starts = justifiedRows(ratios, perRow);
  return (
    <div className={`flex flex-wrap sm:flex-col sm:flex-nowrap ${className}`}>
      {starts.map((start, row) => (
        <ul key={itemKey(items[start])} className={`contents sm:flex ${rowClassName}`}>
          {items.slice(start, starts[row + 1]).map((item, i) => {
            const r = ratios[start + i];
            const style = { '--ratio': r.toFixed(4) } as CSSProperties;
            return (
              <li key={itemKey(item)} style={style} className="min-w-0 grow-[var(--ratio)] basis-[calc(var(--row)*var(--ratio))] sm:basis-0">
                {children(item)}
              </li>
            );
          })}
        </ul>
      ))}
      {/* On phones this takes the slack of the last row, so its pictures stay at the row height. */}
      <div aria-hidden="true" className="h-0 grow-[1000] sm:hidden" />
    </div>
  );
}
