import type { ComponentProps } from 'react';
import type { Metadata } from 'next';
import Link from '@/components/Link';
import { notFound } from 'next/navigation';
import PageHero from '@/components/PageHero';
import PageWrapper from '@/components/PageWrapper';
import { RFModelBadge } from '@/components/RFModelBadge';
import { createPageMetadata, serializeJsonLd, SITE_URL } from '@/lib/metadata';
import CopyLinkButton from '../CopyLinkButton';
import Provenance from '../Provenance';
import ToolList from '../ToolList';
import ToolNav from '../ToolNav';
import ToolSelect from '../ToolSelect';
import ToolView from '../ToolView';
import { findCategory, findTool, toolPath, toolsIn, TOOLS, type CategoryId, type Tool } from '../tools';

interface ToolPageProps {
  params: Promise<{ tool: string }>;
}

const HERO_PATTERNS: Record<CategoryId, ComponentProps<typeof PageHero>['pattern']> = {
  system_link: 'default',
  radar_sensing: 'radar',
  antennas_matching: 'thz-waves',
  pcb_design: 'ic-layout',
  active_ic: 'ic-layout',
  s_parameter_tools: 'default',
  fundamentals_refs: 'default',
};

export const dynamicParams = false;

export function generateStaticParams() {
  return TOOLS.map((tool) => ({ tool: tool.slug }));
}

export async function generateMetadata({ params }: ToolPageProps): Promise<Metadata> {
  const tool = findTool((await params).tool);
  if (!tool) return {};
  return createPageMetadata({ title: tool.searchName ?? tool.name, description: tool.description, path: toolPath(tool.slug) });
}

/** The tool itself, with its model label and, for all but the file viewer, a link to share. */
function ToolPanel({ tool }: { tool: Tool }) {
  const share = tool.slug !== 's-parameter-viewer';
  return (
    <div data-tool-panel={tool.slug} className="rounded-2xl glass-ios flex flex-col gap-4 p-3 sm:p-6">
      {(tool.model || share) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {tool.model && <RFModelBadge level={tool.model.level} detail={tool.model.detail} />}
          {share && <CopyLinkButton />}
        </div>
      )}
      <ToolView key={tool.slug} slug={tool.slug} />
    </div>
  );
}

export default async function ToolPage({ params }: ToolPageProps) {
  const tool = findTool((await params).tool);
  if (!tool) notFound();
  const category = findCategory(tool.category);
  const related = toolsIn(tool.category).filter((other) => other.slug !== tool.slug);

  return (
    <PageWrapper>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            '@context': 'https://schema.org',
            '@type': 'WebApplication',
            name: tool.searchName ?? tool.name,
            description: tool.description,
            url: `${SITE_URL}${toolPath(tool.slug)}`,
            applicationCategory: 'EngineeringApplication',
            operatingSystem: 'Any (runs in the browser)',
            isAccessibleForFree: true,
            provider: { '@id': `${SITE_URL}/#organization` },
          }),
        }}
      />
      <PageHero compact title={tool.name} subtitle={tool.description} pattern={HERO_PATTERNS[tool.category]}>
        <p className="-mt-8 text-center text-sm text-white/80">
          <Link href="/rf-toolbox/" className="underline underline-offset-4">RF Toolbox</Link>
          <span aria-hidden="true" className="mx-2">/</span>
          <Link href={`/rf-toolbox/#${category.id}`} className="underline underline-offset-4">{category.name}</Link>
        </p>
      </PageHero>

      <section className="py-6 sm:py-8">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:items-start lg:gap-8 lg:px-8">
          <aside className="hidden lg:block">
            <ToolNav current={tool} />
          </aside>
          <div className="flex min-w-0 flex-col gap-8">
            <div className="lg:hidden">
              <ToolSelect current={tool.slug} />
            </div>
            <ToolPanel tool={tool} />
            {related.length > 0 && (
              <div>
                <h2 className="mb-3 text-lg font-semibold text-eng-blue dark:text-blue-300">Related tools</h2>
                <ToolList tools={related} />
              </div>
            )}
            <Provenance />
          </div>
        </div>
      </section>
    </PageWrapper>
  );
}
