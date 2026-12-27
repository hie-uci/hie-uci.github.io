'use client';

import { useState, useMemo } from 'react';
import Link from '@/components/Link';
import { TOPICS, topicPath } from '@/data/topics';
import PageWrapper from '@/components/PageWrapper';
import PageHero from '@/components/PageHero';
import { publications, type Publication, type PubType } from '@/data/publications';


const publicationCounts: Record<PubType, number> = { journal: 0, conference: 0, preprint: 0, patent: 0, talk: 0 };
for (const publication of publications) publicationCounts[publication.type] += 1;

// --------------- helpers ---------------

const filterTabs: { label: string; value: PubType | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Journal', value: 'journal' },
  { label: 'Conference', value: 'conference' },
  { label: 'Preprint', value: 'preprint' },
  { label: 'Patent', value: 'patent' },
  { label: 'Talks', value: 'talk' },
];

const countOf = (value: PubType | 'all') =>
  value === 'all' ? publications.length : publicationCounts[value];

const typeLabel: Record<PubType, string> = {
  journal: 'Journal',
  conference: 'Conference',
  preprint: 'Preprint',
  patent: 'Patent',
  talk: 'Invited talk',
};

const typeTone: Record<PubType, string> = {
  journal: 'text-uci-blue dark:text-sky-300',
  conference: 'text-teal-700 dark:text-teal-300',
  preprint: 'text-slate-600 dark:text-slate-300',
  patent: 'text-amber-700 dark:text-uci-gold',
  talk: 'text-violet-700 dark:text-violet-300',
};

/** One entry, set like a reference: title, authors, venue in italics, then any honour. */
function PublicationRow({ pub, summary }: { pub: Publication; summary?: string }) {
  const status = pub.status && pub.status !== 'Published' ? pub.status : undefined;
  const details = [pub.highlight, status].filter(Boolean).join(', ');
  return (
    <li className="grid gap-x-6 px-5 py-4 sm:grid-cols-[1fr_7rem] sm:px-6">
      <div className="min-w-0">
        <h3 className="font-sans text-[15px] font-semibold leading-snug text-eng-blue [text-wrap:wrap]">
          {pub.link ? (
            <a href={pub.link} target="_blank" rel="noopener noreferrer" className="hover:text-uci-blue hover:underline underline-offset-4">
              {pub.title}
              <svg aria-hidden="true" className="ml-1 inline-block w-3.5 h-3.5 -translate-y-px text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : (
            pub.title
          )}
        </h3>
        <p className="mt-1 text-sm text-gray-500">{pub.authors}</p>
        {(pub.venue || details) && (
          <p className="mt-1 text-sm">
            {pub.venue && <span className="italic text-gray-700">{pub.venue}</span>}
            {pub.venue && details && <span className="text-gray-500">, </span>}
            {details && <span className="font-medium text-amber-700 dark:text-uci-gold">{details}</span>}
            {summary && (
              <Link href={summary} className="ml-4 font-medium text-uci-blue underline decoration-current/40 underline-offset-4 hover:decoration-current dark:text-sky-300">
                In short
                <span className="sr-only">: {pub.title}</span>
              </Link>
            )}
          </p>
        )}
      </div>
      <span className={`mt-2 inline-flex items-center gap-1.5 self-start text-xs font-medium sm:mt-1 ${typeTone[pub.type]}`}>
        <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
        {typeLabel[pub.type]}
      </span>
    </li>
  );
}

// --------------- page ---------------

/** A paper's own page and the words it can be found by, by publication id. */
export type PaperIndex = Record<string, { path: string; words: string }>;

export default function PublicationList({ index }: { index: PaperIndex }) {
  const [filter, setFilter] = useState<PubType | 'all'>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    let list = publications;
    if (filter !== 'all') list = list.filter((p) => p.type === filter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.authors.toLowerCase().includes(q) ||
          p.venue.toLowerCase().includes(q) ||
          (p.id !== undefined && index[p.id]?.words.includes(q)),
      );
    }
    return list;
  }, [filter, search, index]);

  // Group by year, newest first; within each year: journals → conferences → preprints → patents → talks
  const grouped = useMemo(() => {
    const typeOrder: Record<PubType, number> = { journal: 0, conference: 1, preprint: 2, patent: 3, talk: 4 };
    const map = new Map<number, Publication[]>();
    for (const p of filtered) {
      const arr = map.get(p.year) ?? [];
      arr.push(p);
      map.set(p.year, arr);
    }
    const entries = Array.from(map.entries()).sort((a, b) => b[0] - a[0]);
    for (const [, pubs] of entries) {
      pubs.sort((a, b) => typeOrder[a.type] - typeOrder[b.type]);
    }
    return entries;
  }, [filtered]);

  return (
    <PageWrapper>
      {/* Hero */}
      <PageHero title="Publications" subtitle="Peer-reviewed research in mm-wave, THz electronics, and machine-learning-driven IC design.">
        <p className="pb-6 text-center">
          <Link href="/spectrum" className="text-sm font-medium text-white/80 underline decoration-current/40 underline-offset-4 transition-colors hover:text-white hover:decoration-current">
            See the work along the frequency axis, from 1 GHz to 1 THz
          </Link>
        </p>
      </PageHero>

      {/* Controls: search, and tabs that carry each type's count */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 -mt-8 relative z-20">
        <div className="rounded-2xl bg-[#ffffff] dark:bg-[#0b1220] border border-panel-line px-4 sm:px-5 flex flex-col md:flex-row md:items-center gap-x-6">
          <div className="relative flex-1 w-full pt-4 md:py-3">
            <svg aria-hidden="true" className="absolute left-3 top-1/2 translate-y-[0.125rem] md:-translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="search"
              aria-label="Search publications"
              placeholder="Search by title, author, venue or topic"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-md border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-uci-blue/30 focus:border-uci-blue transition-colors"
            />
          </div>
          <div role="group" aria-label="Filter by type" className="flex flex-wrap gap-x-5">
            {filterTabs.map((tab) => {
              const active = filter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setFilter(tab.value)}
                  aria-pressed={active}
                  className={`-mb-px border-b-2 py-4 text-sm font-medium transition-colors ${
                    active
                      ? 'border-uci-blue text-slate-900 dark:border-uci-gold dark:text-white'
                      : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                  <span className="ml-1.5 tabular-nums text-slate-500 dark:text-slate-400">{countOf(tab.value)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <nav aria-label="Topics" className="mx-auto max-w-5xl px-4 pt-12 sm:px-6">
        <h2 className="text-center text-xl font-semibold text-eng-blue">By topic</h2>
        <ul className="mt-4 flex flex-wrap justify-center gap-x-7 gap-y-3 text-[15px]">
          {TOPICS.map((topic) => (
            <li key={topic.slug}>
              <Link href={topicPath(topic.slug)} className="font-medium text-uci-blue underline decoration-current/40 underline-offset-4 hover:decoration-current dark:text-sky-300">
                {topic.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* One panel per year */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
        {grouped.length === 0 && (
          <p className="text-center text-gray-400 py-20">No publications match your search.</p>
        )}

        {grouped.map(([year, pubs]) => (
          <div key={year} className="mb-12 last:mb-0">
            <h2 className="mb-4 text-2xl font-bold tabular-nums text-eng-blue dark:text-white">{year}</h2>
            <ul className="glass-ios rounded-2xl divide-y divide-panel-line">
              {pubs.map((pub) => (
                <PublicationRow key={`${pub.venue}-${pub.title}`} pub={pub} summary={pub.id && index[pub.id]?.path} />
              ))}
            </ul>
          </div>
        ))}
      </section>
    </PageWrapper>
  );
}
