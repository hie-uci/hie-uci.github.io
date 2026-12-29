import Image from 'next/image';
import Link from '@/components/Link';
import { chips, type Chip } from '@/data/chips';

const half = Math.ceil(chips.length / 2);
const rows = [
  { chips: chips.slice(0, half), animation: 'marquee-left 30s linear infinite' },
  { chips: chips.slice(half), animation: 'marquee-right 30s linear infinite' },
];

/** `copy` marks the second run of the loop, which repeats the first and is hidden from keyboards and readers. */
function ChipCard({ chip, copy }: { chip: Chip; copy: boolean }) {
  return (
    <Link
      href={`/chip-gallery/${chip.slug}`}
      aria-hidden={copy || undefined}
      tabIndex={copy ? -1 : undefined}
      className="group relative h-[120px] w-[160px] shrink-0 overflow-hidden rounded-lg border border-panel-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uci-blue-light"
    >
      {/* The photo fills the card's height: a wide one has to be fetched wider than the card to be sharp. */}
      <Image src={chip.image} alt={chip.name} width={Math.max(160, Math.round((120 * chip.width) / chip.height))} height={120} className="h-full w-full object-cover" />
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 truncate bg-eng-blue/85 px-2 py-1 text-[11px] font-medium text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
        {chip.name}
      </span>
    </Link>
  );
}

/** Two rows of die photos drifting in opposite directions; each opens its chip's page. `still`: they wait while something beside them moves. */
export default function ChipMarquee({ still = false }: { still?: boolean }) {
  return (
    <div className="relative w-full space-y-4 overflow-hidden rounded-xl py-4 sm:py-5">
      {rows.map((row) => (
        <div key={row.animation} className="chip-marquee-row">
          <div className="chip-marquee-track flex w-max gap-4 focus-within:[animation-play-state:paused] hover:[animation-play-state:paused]" style={{ animation: row.animation, ...(still && { animationPlayState: 'paused' }) }}>
            {[false, true].flatMap((copy) => row.chips.map((chip) => <ChipCard key={`${chip.slug}-${copy}`} chip={chip} copy={copy} />))}
          </div>
        </div>
      ))}
    </div>
  );
}
