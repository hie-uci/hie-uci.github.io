import Link from '@/components/Link';
import { paperPath, type Paper } from '@/data/papers';

/** Papers by what they are about: title, one plain sentence or two, venue. */
export default function PaperList({ papers }: { papers: Paper[] }) {
  return (
    <ul className="divide-y divide-panel-line border-y border-panel-line">
      {papers.map(({ id, slug, plain, publication: { title, venue, year } }) => (
        <li key={id} className="py-4">
          <Link href={paperPath(slug)} className="text-[15px] font-semibold leading-snug text-eng-blue underline-offset-4 hover:underline">
            {title}
          </Link>
          <p className="mt-1.5 text-sm leading-relaxed text-gray-700">{plain}</p>
          <p className="mt-1 text-sm italic text-gray-500">
            {venue}, {year}
          </p>
        </li>
      ))}
    </ul>
  );
}
