import Image from 'next/image';
import { diePhotoOf, type Chip } from '@/data/chips';
import type { TourPart } from '@/data/chipTours';

interface DiePhotoProps {
  chip: Chip;
  parts: TourPart[];
  /** Index of the part to show, or -1 for the whole die. */
  active: number;
  onChoose: (part: number) => void;
}

const size = ([, , w, h]: TourPart['boxes'][number]) => w * h;

/** The die photograph with its parts: the chosen one stays bright, the rest dims, and every part can be chosen in the picture. */
export default function DiePhoto({ chip, parts, active, onChoose }: DiePhotoProps) {
  const { image, width, height } = diePhotoOf(chip);
  const lit = active < 0 ? [] : parts[active].boxes;
  // A part can lie inside another one (the coil inside its choke): the smaller box has to be on top to be reached.
  const hits = parts.flatMap((p, i) => p.boxes.map((b) => ({ b, i, name: p.name }))).sort((a, b) => size(b.b) - size(a.b));
  return (
    <div className="relative overflow-hidden rounded-md" style={{ aspectRatio: `${width} / ${height}` }}>
      <Image src={image} alt={`Die photograph of the ${chip.name}`} fill sizes="(min-width: 1024px) 62vw, 100vw" className="object-fill" />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${lit.length ? 'opacity-100' : 'opacity-0'}`}>
        <path fillRule="evenodd" fill="rgb(2 6 23 / .66)" d={`M0 0H100V100H0Z${lit.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}Z`).join('')}`} />
        {/* A part of many pieces is clear enough without its outlines. */}
        {lit.length <= 8 && lit.map(([x, y, w, h]) => <rect key={`${x} ${y}`} x={x} y={y} width={w} height={h} fill="none" stroke="#ffd200" strokeWidth={2} vectorEffect="non-scaling-stroke" />)}
      </svg>
      {hits.map(({ b: [x, y, w, h], i, name }) => (
        <button key={`${i} ${x} ${y}`} type="button" tabIndex={-1} aria-hidden="true" title={name} onClick={() => onChoose(i)} className="absolute cursor-pointer" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }} />
      ))}
    </div>
  );
}
