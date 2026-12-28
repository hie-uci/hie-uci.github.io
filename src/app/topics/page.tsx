import type { Metadata } from 'next';
import Image from 'next/image';
import Link from '@/components/Link';
import PageHero from '@/components/PageHero';
import PageWrapper from '@/components/PageWrapper';
import TopicFigure from '@/components/TopicFigure';
import { chips } from '@/data/chips';
import { CHAPTERS, STEPS, type ExploreStep } from '@/data/explore';
import { findTopic, topicPath, type Topic } from '@/data/topics';
import { createPageMetadata, serializeJsonLd, SITE_URL } from '@/lib/metadata';

export const metadata: Metadata = createPageMetadata({
  title: 'Explore: How mm-Wave and Terahertz Chips Work',
  description: 'Eleven small experiments in the browser, from the first wave to the finished circuit: oscillators, power amplifiers, antennas, radar, terahertz imaging and more. No formulas needed.',
  path: '/topics/',
});

const topicOf = ({ topic }: ExploreStep): Topic => {
  const found = findTopic(topic);
  if (!found) throw new Error(`No topic has the slug "${topic}"; fix src/data/explore.ts.`);
  return found;
};

/** All experiments at a glance: a picture and a step each, and a door to the calculators for those who want the formulas. */
function Contents() {
  return (
    <ol className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-6 lg:gap-x-5">
      {STEPS.map((step, i) => (
        <li key={step.topic}>
          <a href={`#${step.topic}`} className="group block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-uci-blue-light">
            <span className="block overflow-hidden rounded-lg bg-[#090e17]">
              <Image src={`/images/topics/${step.topic}.png`} alt="" width={960} height={600} sizes="(min-width: 1024px) 190px, 45vw" className="h-auto w-full transition-transform duration-700 ease-out group-hover:scale-105" />
            </span>
            <span className="mt-2 block text-[15px] font-semibold leading-snug text-eng-blue underline-offset-4 group-hover:underline">
              <span className="mr-1.5 tabular-nums text-gray-500">{i + 1}</span>
              {step.title}
            </span>
          </a>
        </li>
      ))}
      <li>
        <Link href="/rf-toolbox" className="group block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-uci-blue-light">
          <span className="grid aspect-[8/5] place-items-center rounded-lg border border-panel-line text-2xl font-semibold text-eng-blue">Z₀ = 50 Ω</span>
          <span className="mt-2 block text-[15px] font-semibold leading-snug text-eng-blue underline-offset-4 group-hover:underline">For engineers: the RF Toolbox</span>
        </Link>
      </li>
    </ol>
  );
}

function Step({ step, number }: { step: ExploreStep; number: number }) {
  const topic = topicOf(step);
  const shown = topic.chips.map((slug) => chips.find((c) => c.slug === slug)).filter((c) => c !== undefined);
  return (
    <section id={step.topic} aria-labelledby={`${step.topic}-title`} className="scroll-mt-32">
      <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-3 px-4 sm:px-6 lg:grid-cols-[5fr_7fr] lg:items-end">
        <h3 id={`${step.topic}-title`} className="text-3xl font-semibold leading-tight text-eng-blue lg:text-4xl">
          <span className="mr-3 tabular-nums text-gray-500">{number}</span>
          {step.title}
        </h3>
        <p className="text-lg leading-relaxed text-gray-700">{step.text}</p>
      </div>
      <div className="mx-auto mt-7 max-w-6xl px-2 sm:px-6">
        <TopicFigure slug={step.topic} title={`Experiment ${number}: ${step.title}`} />
      </div>
      <p className="mx-auto mt-4 flex max-w-6xl flex-wrap gap-x-7 gap-y-2 px-4 text-[15px] sm:px-6">
        <Link href={topicPath(topic.slug)} className="link-more">{topic.question}</Link>
        {shown.slice(0, 2).map((chip) => <Link key={chip.slug} href={`/chip-gallery/${chip.slug}`} className="link-more">Our chip: {chip.name}</Link>)}
      </p>
    </section>
  );
}

/** Eleven playable experiments told as one story, for readers who have never heard of a mm-wave chip. */
export default function ExplorePage() {
  return (
    <PageWrapper>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: 'Eleven small experiments on mm-wave and terahertz chips',
            itemListElement: STEPS.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: topicOf(s).question, url: `${SITE_URL}${topicPath(s.topic)}` })),
          }),
        }}
      />
      <PageHero title="Eleven Small Experiments" subtitle="How our chips work, from the first wave to the finished circuit. Each takes about a minute, and none needs a formula." />
      <div className="mx-auto max-w-6xl px-4 pt-14 sm:px-6"><Contents /></div>
      {CHAPTERS.map((chapter) => (
        <div key={chapter.title} className="pt-24">
          <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
            <h2 className="text-2xl font-semibold text-eng-blue">{chapter.title}</h2>
            <p className="mt-2 text-lg text-gray-600">{chapter.text}</p>
          </div>
          <div className="mt-14 space-y-24">
            {chapter.steps.map((step) => <Step key={step.topic} step={step} number={STEPS.indexOf(step) + 1} />)}
          </div>
        </div>
      ))}
      <p className="mx-auto max-w-3xl px-4 pb-20 pt-24 text-center text-lg text-gray-700 sm:px-6">
        That is how a chip is thought up. <Link href="/chip-gallery" className="link-more">See the real ones, part by part</Link>
      </p>
    </PageWrapper>
  );
}
