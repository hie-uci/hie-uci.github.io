import type { Metadata } from 'next';
import Link from '@/components/Link';
import PageWrapper from '@/components/PageWrapper';
import PageHero from '@/components/PageHero';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false } };

const destinations = [
  { href: '/research', name: 'Research', note: 'Five research thrusts, from radar to emerging devices' },
  { href: '/publications', name: 'Publications', note: 'Journal and conference papers, searchable' },
  { href: '/chip-gallery', name: 'Chip Gallery', note: 'Die photographs of the chips we have fabricated' },
  { href: '/rf-toolbox', name: 'RF Toolbox', note: 'Calculators for RF and microwave design' },
];

export default function NotFound() {
  return (
    <PageWrapper>
      <PageHero title="Page not found" subtitle="This address does not match any page. It may have moved, or the link may be mistyped." />
      <section className="bg-slate-warm py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <ul className="glass-ios divide-y divide-panel-line rounded-2xl">
            {destinations.map((d) => (
              <li key={d.href}>
                <Link href={d.href} className="group grid gap-x-6 px-5 py-4 sm:grid-cols-[10rem_1fr] sm:px-6">
                  <span className="font-semibold text-eng-blue underline-offset-4 group-hover:underline">{d.name}</span>
                  <span className="text-sm leading-6 text-gray-600">{d.note}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-10 text-center">
            <Link href="/" className="btn btn-primary">Back to the home page</Link>
          </p>
        </div>
      </section>
    </PageWrapper>
  );
}
