'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from '@/components/Link';
import PageWrapper from '@/components/PageWrapper';
import Contained from '@/components/Contained';
import PageHero from '@/components/PageHero';
import JustifiedRows from '@/components/JustifiedRows';
import { chips, type Chip } from '@/data/chips';

/** A picture drawn by script only; the list of all chips below does not need it. */
const Fingertip = dynamic(() => import('@/components/chips/Fingertip'), { ssr: false, loading: () => <div className="h-[min(calc(100svh-7rem),860px)] min-h-[600px] bg-[#060a12]" /> });

const categories = ['All', ...new Set(chips.map((c) => c.category))];
const inCategory = (category: string) => (category === 'All' ? chips : chips.filter((c) => c.category === category));

function ChipCard({ chip }: { chip: Chip }) {
  return (
    <Link href={`/chip-gallery/${chip.slug}`} className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-uci-blue-light">
      <div className="overflow-hidden rounded-xl border border-panel-line">
        <Image
          src={chip.image}
          alt=""
          width={chip.width}
          height={chip.height}
          sizes="(min-width: 640px) 560px, 100vw"
          className="h-auto w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
      </div>
      <div className="mt-3 w-0 min-w-full">
        <h2 className="text-lg font-semibold leading-snug text-eng-blue underline-offset-4 group-hover:underline">{chip.name}</h2>
        <p className="mt-1 text-sm text-gray-600">{chip.process}, {chip.frequency}</p>
      </div>
    </Link>
  );
}

export default function ChipGalleryPage() {
  const [filter, setFilter] = useState('All');

  return (
    <PageWrapper>
      <PageHero title="Chip Gallery" subtitle="Die photographs of integrated circuits designed and fabricated by the HIE Lab" pattern="ic-layout">
        <p className="mb-3 text-center text-base text-white/90">Choose a chip to look closer. Most of them stand up in 3D, with every part explained.</p>
        <p className="text-center">
          <Link href="/spectrum" className="text-sm font-medium text-white/80 underline decoration-current/40 underline-offset-4 transition-colors hover:text-white hover:decoration-current">
            See them along the frequency axis, from 1 GHz to 1 THz
          </Link>
        </p>
      </PageHero>

      <Contained><Fingertip /></Contained>

      <section className="sticky top-16 lg:top-20 z-30 bg-white/80 backdrop-blur-lg border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div role="group" aria-label="Filter chips by category" className="flex flex-wrap gap-x-7 justify-center">
            {categories.map((cat) => {
              const active = filter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  aria-pressed={active}
                  className={`-mb-px border-b-2 py-3 text-sm font-medium transition-colors ${
                    active
                      ? 'border-uci-blue text-slate-900 dark:border-uci-gold dark:text-white'
                      : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {cat}
                  <span className="ml-1.5 tabular-nums text-slate-500 dark:text-slate-400">{inCategory(cat).length}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="min-h-screen bg-slate-warm py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <motion.div key={filter} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }}>
            <JustifiedRows items={inCategory(filter)} ratio={(c) => c.width / c.height} itemKey={(c) => c.slug} perRow={4} className="gap-x-6 gap-y-10 [--row:400px]" rowClassName="gap-x-6">
              {(chip) => <ChipCard chip={chip} />}
            </JustifiedRows>
          </motion.div>
        </div>
      </section>
    </PageWrapper>
  );
}
