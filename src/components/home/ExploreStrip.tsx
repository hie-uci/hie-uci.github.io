import Image from 'next/image';
import Link from '@/components/Link';
import { STEPS } from '@/data/explore';

const SHOWN = ['antenna', 'mm-wave-radar', 'terahertz', 'vco', '6g'] as const;

/** A row of pictures that leads newcomers to the eleven experiments. */
export default function ExploreStrip() {
  return (
    <section aria-labelledby="explore" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <h2 id="explore" className="text-2xl font-semibold text-eng-blue dark:text-white">New to all this? Play with it</h2>
        <Link href="/topics" className="link-more">All eleven experiments</Link>
      </div>
      <ul className="mt-6 flex snap-x gap-4 overflow-x-auto [scrollbar-width:none] sm:grid sm:grid-cols-5 sm:overflow-visible">
        {SHOWN.map((topic) => {
          const step = STEPS.find((s) => s.topic === topic);
          return step && (
            <li key={topic} className="min-w-[62vw] snap-start sm:min-w-0">
              <Link href={`/topics#${topic}`} className="group block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-uci-blue-light">
                <span className="block overflow-hidden rounded-lg bg-[#090e17]">
                  <Image src={`/images/topics/${topic}.png`} alt="" width={960} height={600} sizes="(min-width: 640px) 220px, 62vw" className="h-auto w-full transition-transform duration-700 ease-out group-hover:scale-105" />
                </span>
                <span className="mt-2 block text-[15px] font-semibold leading-snug text-eng-blue underline-offset-4 dark:text-slate-200 group-hover:underline">{step.title}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
