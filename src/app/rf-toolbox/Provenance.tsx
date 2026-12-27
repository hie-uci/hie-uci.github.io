const RF_TOOLBOX_MODEL_REVISION = '2026.07-r2';
const SOURCE_REVISION = process.env.NEXT_PUBLIC_GIT_SHA?.slice(0, 8) ?? 'local';

function Reference({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a className="text-accent-ink underline underline-offset-2" href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

/** What the models rest on and which build is showing; on the directory and every tool page. */
export default function Provenance() {
  return (
    <aside className="rounded-xl border border-line bg-surface/70 p-5 text-xs leading-relaxed text-ink-2">
      <h2 className="mb-2 text-sm font-semibold text-ink">Model provenance & engineering use</h2>
      <p>
        Every calculator is labeled as an identity, closed-form approximation, rule of thumb, or simulation-dependent model. Results are design aids, not sign-off data. Principal references include the{' '}
        <Reference href="https://qucs.sourceforge.net/tech/node75.html">Hammerstad–Jensen / Kirschning–Jansen equations</Reference>, Pozar&apos;s <i>Microwave Engineering</i> (matching, noise, waveguides), Balanis&apos;s <i>Antenna Theory</i> (arrays, patches), Simons&apos;s <i>Coplanar Waveguide Circuits</i>, the{' '}
        <Reference href="https://qucs.sourceforge.net/tech/node83.html">Goldfarb–Pucel via-hole model</Reference>, Banerjee&apos;s <i>PLL Performance, Simulation and Design</i>, the official{' '}
        <Reference href="https://ibis.org/touchstone_ver2.0/touchstone_ver2_0.pdf">Touchstone 2.0 specification</Reference>,{' '}
        <Reference href="https://www.rogerscorp.com/advanced-electronics-solutions/ro4000-series-laminates/ro4003c-laminates">Rogers laminate data</Reference>, and{' '}
        <Reference href="https://www.itu.int/en/ITU-R/study-groups/rcpm/Pages/wrc-27-studies.aspx">ITU-R WRC-27 study material</Reference>. Every model was cross-checked against an independent implementation, and the transmission lines against a 2D field solve. Validate substrate properties, reference planes, calibration, PVT, layout discontinuities, and EM behavior for the actual hardware.
      </p>
      <p className="mt-3 font-mono text-[11px] text-ink-3">
        RF model {RF_TOOLBOX_MODEL_REVISION} · source {SOURCE_REVISION}
      </p>
    </aside>
  );
}
