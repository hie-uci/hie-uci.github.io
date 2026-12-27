import Link from '@/components/Link';
import PageWrapper from '@/components/PageWrapper';
import PageHero from '@/components/PageHero';
import Contained from '@/components/Contained';
import PaperSky from '@/components/spectrum/PaperSky';
import SpectrumCorridor from '@/components/spectrum/SpectrumCorridor';
import { bandText, spectrumWorks } from '@/data/spectrumWorks';

export default function SpectrumPage() {
  return (
    <PageWrapper>
      <PageHero title="From 1 GHz to 1 THz" subtitle="Our chips, antennas and radars, each at the frequency where it works." pattern="thz-waves" />
      <SpectrumCorridor works={spectrumWorks} />
      <p className="mx-auto max-w-3xl px-4 pt-6 text-center text-sm leading-relaxed text-gray-600 sm:px-6">
        The landscape is the absorption of clear air by oxygen and water vapour, from the line-by-line model of ITU-R P.676-13: sea level at the back, then one ridge for every
        kilometre up to 15 km in front. Height and frequency are logarithmic. The chips are not to scale.
      </p>

      <div className="mt-16">
        <Contained><PaperSky /></Contained>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <h2 className="mb-6 text-center text-2xl font-semibold text-eng-blue">Everything on the axis</h2>
        <ul className="glass-ios divide-y divide-panel-line rounded-2xl">
          {spectrumWorks.map((w) => (
            <li key={w.id} className="grid gap-x-6 gap-y-1 px-5 py-4 sm:grid-cols-[11rem_1fr] sm:px-6">
              <span className="font-mono text-sm text-gray-600">{bandText(w.bands)}</span>
              <div>
                {w.chip ? (
                  <Link href={`/chip-gallery/${w.chip.slug}`} className="font-semibold text-eng-blue underline-offset-4 hover:underline">{w.name}</Link>
                ) : (
                  <span className="font-semibold text-eng-blue">{w.name}</span>
                )}
                {w.papers.map((p) => (
                  <p key={p.id} className="mt-1 text-sm text-gray-600">
                    <a href={p.link} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
                      {p.title}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                    , <span className="italic">{p.venue}, {p.year}</span>
                  </p>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </PageWrapper>
  );
}
