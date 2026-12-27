import type { ComponentProps, ReactNode } from 'react';
import CircuitBackground from './CircuitBackground';
import SectionHeader from './SectionHeader';

interface PageHeroProps {
  title: string;
  subtitle: string;
  /** Which circuit pattern the canvas behind the title draws. */
  pattern?: ComponentProps<typeof CircuitBackground>['variant'];
  /** Anything under the subtitle: jump links, a count, a back link. */
  children?: ReactNode;
}

/**
 * The banner at the top of every subpage. It must be the page's first <section>: the light-mode
 * colours come from the `section:first-of-type` rule in globals.css.
 */
export default function PageHero({ title, subtitle, pattern = 'default', children }: PageHeroProps) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-eng-blue via-navy to-uci-blue-dark py-20 text-white">
      <CircuitBackground density={30} variant={pattern} />
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeader as="h1" title={title} subtitle={subtitle} light />
        {children}
      </div>
    </section>
  );
}
