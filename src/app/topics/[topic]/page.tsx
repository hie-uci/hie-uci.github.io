import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import Link from '@/components/Link';
import PageHero from '@/components/PageHero';
import PageWrapper from '@/components/PageWrapper';
import PaperList from '@/components/PaperList';
import TopicFigure from '@/components/TopicFigure';
import { findTool, toolPath } from '@/app/rf-toolbox/tools';
import { chips } from '@/data/chips';
import { papersOn } from '@/data/papers';
import { findTopic, topicPath, TOPICS, type Topic } from '@/data/topics';
import { chipSocialImage, createPageMetadata } from '@/lib/metadata';

export const dynamicParams = false;

interface TopicPageProps {
  params: Promise<{ topic: string }>;
}

export function generateStaticParams() {
  return TOPICS.map(({ slug }) => ({ topic: slug }));
}

export async function generateMetadata({ params }: TopicPageProps): Promise<Metadata> {
  const topic = findTopic((await params).topic);
  if (!topic) notFound();
  return createPageMetadata({ title: topic.name, description: topic.ours, path: topicPath(topic.slug), image: topic.chips[0] && chipSocialImage(topic.chips[0]) });
}

function TopicChips({ topic }: { topic: Topic }) {
  const shown = topic.chips.map((slug) => {
    const chip = chips.find((c) => c.slug === slug);
    if (!chip) throw new Error(`No chip has the slug "${slug}"; fix the topic "${topic.slug}" in src/data/topics.ts.`);
    return chip;
  });
  return (
    <section>
      <h2 className="mb-5 text-xl font-semibold text-eng-blue">{shown.length > 1 ? 'Our chips' : 'Our chip'}</h2>
      <ul className="grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-4">
        {shown.map((chip) => (
          <li key={chip.slug}>
            <Link href={`/chip-gallery/${chip.slug}`} className="group block">
              <Image src={chip.image} alt="" width={chip.width} height={chip.height} sizes="(max-width: 640px) 45vw, 180px" className="aspect-[4/3] w-full rounded-lg object-cover" />
              <span className="mt-2 block text-sm font-semibold leading-snug text-eng-blue underline-offset-4 group-hover:underline">{chip.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A topic in plain words, and everything the lab has on it. */
export default async function TopicPage({ params }: TopicPageProps) {
  const topic = findTopic((await params).topic);
  if (!topic) notFound();
  const tools = topic.tools.map(findTool).filter((t) => t !== undefined);
  return (
    <PageWrapper>
      <PageHero compact title={topic.name} subtitle="A topic at the HIE Lab, UC Irvine.">
        <p className="-mt-8 text-center text-sm">
          <Link href="/publications" className="text-white/80 underline decoration-current/40 underline-offset-4 hover:text-white hover:decoration-current">All topics and publications</Link>
        </p>
      </PageHero>
      <section className="mx-auto max-w-3xl px-4 pt-14 sm:px-6">
        <h2 className="text-2xl font-semibold text-eng-blue">{topic.question}</h2>
        <p className="mt-4 text-lg leading-relaxed text-gray-700">{topic.answer}</p>
      </section>
      <div className="mx-auto mt-10 max-w-6xl px-2 sm:px-6">
        <TopicFigure slug={topic.slug} title={`Try it: ${topic.question}`} />
      </div>
      <div className="mx-auto max-w-3xl space-y-14 px-4 py-14 sm:px-6">
        <section>
          <h2 className="text-xl font-semibold text-eng-blue">What we have done</h2>
          <p className="mt-3 text-lg leading-relaxed text-gray-700">{topic.ours}</p>
        </section>
        {topic.chips.length > 0 && <TopicChips topic={topic} />}
        <section>
          <h2 className="mb-3 text-xl font-semibold text-eng-blue">Papers</h2>
          <PaperList papers={papersOn(topic.slug)} />
        </section>
        {tools.length > 0 && (
          <section>
            <h2 className="text-xl font-semibold text-eng-blue">Calculators for this topic</h2>
            <p className="mt-3 flex flex-wrap gap-x-7 gap-y-2">
              {tools.map((tool) => (
                <Link key={tool.slug} href={toolPath(tool.slug)} className="link-more">{tool.searchName ?? tool.name}</Link>
              ))}
            </p>
          </section>
        )}
      </div>
    </PageWrapper>
  );
}
