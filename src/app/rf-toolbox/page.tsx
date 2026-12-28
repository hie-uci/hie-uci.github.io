import Link from '@/components/Link';
import PageHero from '@/components/PageHero';
import PageWrapper from '@/components/PageWrapper';
import { createPageMetadata } from '@/lib/metadata';
import LegacyCategoryLink from './LegacyCategoryLink';
import Provenance from './Provenance';
import ToolList from './ToolList';
import { CATEGORIES, toolsIn } from './tools';

// Here rather than in a layout: a layout title would drop the site's title template for the tool pages.
export const metadata = createPageMetadata({
  title: 'RF & Microwave Toolbox',
  description:
    'Interactive RF and microwave calculators for cascade analysis, radar, antennas, transmission lines, oscillator design, and Touchstone S-parameter analysis.',
  path: '/rf-toolbox',
});

export default function RFToolboxPage() {
  return (
    <PageWrapper>
      <PageHero title="RF & Microwave Toolbox" subtitle="Professional calculators and reference formulas for high-frequency hardware design.">
        <nav aria-label="Tool categories" className="-mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-medium">
          {CATEGORIES.map((category) => (
            <a key={category.id} href={`#${category.id}`} className="text-white/80 underline-offset-4 hover:underline">
              {category.name}
            </a>
          ))}
        </nav>
        <p className="mt-5 text-center text-sm text-white/80">
          New to the field? <Link href="/topics" className="font-medium text-white underline decoration-current/40 underline-offset-4 hover:decoration-current">Start with eleven small experiments</Link>
        </p>
      </PageHero>

      <section className="py-10 sm:py-14">
        <LegacyCategoryLink />
        <div className="mx-auto flex max-w-5xl flex-col gap-12 px-4 sm:px-6">
          {CATEGORIES.map((category) => (
            // The seven ids are also the old links' #<id> targets.
            <div key={category.id} id={category.id} className="scroll-mt-24 lg:scroll-mt-32">
              <h2 className="text-xl font-semibold text-eng-blue dark:text-blue-300">{category.name}</h2>
              <p className="mb-4 mt-1 text-sm text-ink-2">{category.description}</p>
              <ToolList tools={toolsIn(category.id)} />
            </div>
          ))}
          <Provenance />
        </div>
      </section>
    </PageWrapper>
  );
}
