import type { Metadata } from 'next';
import Link from '@/components/Link';
import { notFound } from 'next/navigation';
import PageWrapper from '@/components/PageWrapper';
import PageHero from '@/components/PageHero';
import FilmBand from '@/components/FilmBand';
import DieExplorer from '@/components/chips/DieExplorer';
import GhostTargets from '@/components/chips/ghosts/GhostTargets';
import ChipInUse from '@/components/chips/ChipInUse';
import { chips, type Chip } from '@/data/chips';
import { paperOf, paperPath } from '@/data/papers';
import { getPublication, type Publication } from '@/data/publications';
import { articleJsonLd, chipSocialImage, createPageMetadata, serializeJsonLd } from '@/lib/metadata';

export const dynamicParams = false;

interface ChipPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return chips.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: ChipPageProps): Promise<Metadata> {
  const { slug } = await params;
  const chip = chips.find((c) => c.slug === slug);
  if (!chip) notFound();
  return createPageMetadata({ title: chip.name, description: chip.summary[0], path: `/chip-gallery/${chip.slug}`, image: chipSocialImage(chip.slug) });
}

/** What was measured, each number as the paper reports it. */
function Results({ chip }: { chip: Chip }) {
  return (
    <section>
      <h2 className="text-xl font-semibold text-eng-blue">Measured results</h2>
      <dl className="mt-3 divide-y divide-panel-line border-y border-panel-line">
        {chip.specs.map((s) => (
          <div key={s.label} className="grid gap-x-6 gap-y-0.5 py-3 sm:grid-cols-[12rem_1fr]">
            <dt className="text-sm text-gray-600">{s.label}</dt>
            <dd>
              <span className="font-semibold text-eng-blue">{s.value}</span>
              {s.note && <span className="ml-2 text-sm text-gray-500">{s.note}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function PaperLink({ publication }: { publication: Publication }) {
  const paper = paperOf(publication);
  if (!paper) return null;
  return (
    <Link href={paperPath(paper.slug)} className="ml-4 font-medium text-uci-blue underline decoration-current/40 underline-offset-4 hover:decoration-current dark:text-sky-300">
      In short
      <span className="sr-only">: {publication.title}</span>
    </Link>
  );
}

function Papers({ chip }: { chip: Chip }) {
  return (
    <section>
      <h2 className="text-xl font-semibold text-eng-blue">{chip.papers.length > 1 ? 'Papers' : 'Paper'}</h2>
      <ul className="mt-3 divide-y divide-panel-line border-y border-panel-line">
        {chip.papers.map(getPublication).map((p) => (
          <li key={p.id} className="py-3">
            <a href={p.link} target="_blank" rel="noopener noreferrer" className="text-[15px] font-semibold leading-snug text-eng-blue underline-offset-4 hover:underline">
              {p.title}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            <p className="mt-1 text-sm text-gray-500">{p.authors}</p>
            <p className="mt-0.5 text-sm text-gray-700">
              <span className="italic">{p.venue}, {p.year}</span>
              <PaperLink publication={p} />
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Neighbours({ chip }: { chip: Chip }) {
  const i = chips.indexOf(chip);
  const prev = chips[(i - 1 + chips.length) % chips.length];
  const next = chips[(i + 1) % chips.length];
  return (
    <nav aria-label="Other chips" className="flex flex-wrap justify-between gap-x-10 gap-y-4 border-t border-panel-line pt-6 text-sm">
      <Link href={`/chip-gallery/${prev.slug}`} className="group">
        <span className="block text-gray-500">Previous chip</span>
        <span className="font-semibold text-eng-blue underline-offset-4 group-hover:underline">{prev.name}</span>
      </Link>
      <Link href={`/chip-gallery/${next.slug}`} className="group ml-auto text-right">
        <span className="block text-gray-500">Next chip</span>
        <span className="font-semibold text-eng-blue underline-offset-4 group-hover:underline">{next.name}</span>
      </Link>
    </nav>
  );
}

export default async function ChipPage({ params }: ChipPageProps) {
  const { slug } = await params;
  const chip = chips.find((c) => c.slug === slug);
  if (!chip) notFound();

  return (
    <PageWrapper>
      {chip.papers.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd({ '@context': 'https://schema.org', '@graph': chip.papers.map((id) => articleJsonLd(getPublication(id))) }) }}
        />
      )}
      <PageHero title={chip.name} subtitle={[chip.process, chip.frequency, chip.dieSize].filter(Boolean).join(', ')} pattern="ic-layout">
        <p className="text-center">
          <Link href="/chip-gallery" className="text-sm font-medium text-white/80 underline decoration-current/40 underline-offset-4 transition-colors hover:text-white hover:decoration-current">
            All chips
          </Link>
        </p>
      </PageHero>

      {chip.film && <FilmBand id={chip.film} />}

      <div className="mx-auto max-w-6xl space-y-16 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-3xl space-y-4 text-center text-lg leading-relaxed text-gray-700">
          {chip.summary.map((sentence) => <p key={sentence}>{sentence}</p>)}
        </div>
        <DieExplorer chip={chip} />
        {chip.experiment === 'ghostTargets' && (
          <section id="ghosts" className="scroll-mt-32">
            <h2 className="text-center text-2xl font-semibold text-eng-blue">Which echoes are real?</h2>
            <p className="mx-auto mb-8 mt-3 max-w-2xl text-center leading-relaxed text-gray-700">
              A radar with few antennas sees every object more than once. Go through the paper&apos;s steps and watch the false ones fade. Drag the two reflectors to try other angles.
            </p>
            <GhostTargets />
          </section>
        )}
        <div className={chip.specs.length > 0 && chip.papers.length > 0 ? 'grid gap-12 lg:grid-cols-2' : 'mx-auto max-w-3xl'}>
          {chip.specs.length > 0 && <Results chip={chip} />}
          {chip.papers.length > 0 && <Papers chip={chip} />}
        </div>
        {chip.uses.length > 0 && (
          <section>
            <h2 className="mb-8 text-center text-xl font-semibold text-eng-blue">What it is for</h2>
            <ChipInUse uses={chip.uses} />
          </section>
        )}
        <Neighbours chip={chip} />
      </div>
    </PageWrapper>
  );
}
