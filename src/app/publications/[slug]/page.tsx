import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from '@/components/Link';
import PageHero from '@/components/PageHero';
import PageWrapper from '@/components/PageWrapper';
import PaperList from '@/components/PaperList';
import { chips } from '@/data/chips';
import { bibtex, findPaper, paperPath, papers, type Paper } from '@/data/papers';
import { findTopic, topicPath } from '@/data/topics';
import { articleJsonLd, chipSocialImage, createPageMetadata, serializeJsonLd, SITE_URL } from '@/lib/metadata';

export const dynamicParams = false;

interface PaperPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return papers.map(({ slug }) => ({ slug }));
}

const chipsOf = (paper: Paper) => chips.filter((c) => c.papers.some((id) => id === paper.id));

/** Tags Google Scholar reads: https://scholar.google.com/intl/en/scholar/inclusion.html */
function scholarTags({ authors, doi, keywords, slug, publication: { title, venue, year, type } }: Paper): Record<string, string | string[]> {
  const where = type === 'journal' ? 'citation_journal_title' : type === 'conference' ? 'citation_conference_title' : 'citation_technical_report_institution';
  return {
    citation_title: title,
    citation_author: authors,
    citation_publication_date: String(year),
    [where]: venue,
    citation_doi: doi,
    citation_keywords: keywords.join('; '),
    citation_abstract_html_url: `${SITE_URL}${paperPath(slug)}`,
  };
}

export async function generateMetadata({ params }: PaperPageProps): Promise<Metadata> {
  const paper = findPaper((await params).slug);
  if (!paper) notFound();
  const [chip] = chipsOf(paper);
  const base = createPageMetadata({ title: paper.publication.title, description: paper.plain, path: paperPath(paper.slug), image: chip && chipSocialImage(chip.slug) });
  return { ...base, keywords: paper.keywords, other: scholarTags(paper) };
}

export default async function PaperPage({ params }: PaperPageProps) {
  const paper = findPaper((await params).slug);
  if (!paper) notFound();
  const { publication, plain, keywords, authors, abstract, doi, erratum } = paper;
  const topics = paper.topics.map(findTopic).filter((t) => t !== undefined);
  const shared = (p: Paper) => p.topics.filter((t) => paper.topics.includes(t)).length;
  const related = papers.filter((p) => p !== paper && shared(p) > 0).sort((a, b) => shared(b) - shared(a)).slice(0, 4);
  return (
    <PageWrapper>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd({ '@context': 'https://schema.org', ...articleJsonLd(publication), author: authors.map((name) => ({ '@type': 'Person', name })), description: plain, keywords, sameAs: `https://doi.org/${doi}` }) }}
      />
      <PageHero compact title={publication.title} subtitle={`${publication.venue}, ${publication.year}`}>
        <p className="-mt-8 text-center text-sm">
          <Link href="/publications" className="text-white/80 underline decoration-current/40 underline-offset-4 hover:text-white hover:decoration-current">All publications</Link>
        </p>
      </PageHero>

      <article className="mx-auto max-w-3xl space-y-12 px-4 py-14 sm:px-6">
        <div>
          <p className="text-lg leading-relaxed text-gray-700">{plain}</p>
          <p className="mt-5 text-sm leading-relaxed text-gray-600">{authors.join(', ')}</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-4">
            <a href={publication.link ?? `https://doi.org/${doi}`} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              Read the paper
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            {chipsOf(paper).map((chip) => (
              <Link key={chip.slug} href={`/chip-gallery/${chip.slug}`} className="link-more">See the chip</Link>
            ))}
          </div>
        </div>

        {abstract && (
          <section>
            <h2 className="text-xl font-semibold text-eng-blue">Abstract</h2>
            <p className="mt-3 leading-relaxed text-gray-700">{abstract}</p>
            <p className="mt-3 text-sm text-gray-500">
              As published{publication.link?.includes('ieee') || doi.startsWith('10.1109') ? ', © IEEE' : ''}. DOI{' '}
              <a href={`https://doi.org/${doi}`} target="_blank" rel="noopener noreferrer" className="underline decoration-current/40 underline-offset-4 hover:decoration-current">{doi}</a>
            </p>
            {erratum && (
              <p className="mt-3 border-l-2 border-uci-gold pl-4 leading-relaxed text-gray-700">
                {erratum.text}{' '}
                <a href={`https://doi.org/${erratum.doi}`} target="_blank" rel="noopener noreferrer" className="underline decoration-current/40 underline-offset-4 hover:decoration-current">Errata, {erratum.doi}</a>
              </p>
            )}
          </section>
        )}

        <section>
          <h2 className="text-xl font-semibold text-eng-blue">Keywords</h2>
          <p className="mt-3 leading-relaxed text-gray-700">{keywords.join(', ')}</p>
          {topics.length > 0 && (
            <p className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
              {topics.map((t) => (
                <Link key={t.slug} href={topicPath(t.slug)} className="link-more">{t.name}</Link>
              ))}
            </p>
          )}
        </section>

        <section>
          <h2 className="text-xl font-semibold text-eng-blue">Cite it</h2>
          <pre className="mt-3 overflow-x-auto rounded-xl border border-panel-line bg-[#ffffff] p-4 font-mono text-xs leading-relaxed text-gray-700 dark:bg-[#0b1220]">{bibtex(paper)}</pre>
        </section>

        {related.length > 0 && (
          <section>
            <h2 className="mb-3 text-xl font-semibold text-eng-blue">Related papers</h2>
            <PaperList papers={related} />
          </section>
        )}
      </article>
    </PageWrapper>
  );
}
