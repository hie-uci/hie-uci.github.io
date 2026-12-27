'use client';

import { FormulaCard, FormulaGrid } from '../FormulaCard';
import { Note } from '../ui';

export default function CoaxTool() {
  return (
    <div className="flex flex-col gap-4">
      <FormulaGrid>
        <FormulaCard title="Characteristic Impedance (Z₀)" math="Z_0 \approx \frac{59.959}{\sqrt{\epsilon_r}} \ln\left(\frac{b}{a}\right)" />
        <FormulaCard title="Approx. First Higher-Order-Mode Cutoff" level="closed-form" math="f_c = \frac{c}{\pi (a + b) \sqrt{\mu_r \epsilon_r}}" />
        <FormulaCard title="Capacitance per Unit Length (C)" math="C = \frac{2 \pi \epsilon_0 \epsilon_r}{\ln(b/a)}" />
        <FormulaCard title="Inductance per Unit Length (L)" math="L = \frac{\mu_0 \mu_r}{2 \pi} \ln\left(\frac{b}{a}\right)" />
      </FormulaGrid>
      <div className="readout-panel text-sm text-ink">
        <p><strong>a:</strong> Inner conductor outer radius (m)</p>
        <p><strong>b:</strong> Outer conductor inner radius (m)</p>
        <p><strong>ε_r:</strong> Relative permittivity of the dielectric</p>
        <Note className="mt-2">The TEM mode has no cutoff. The displayed cutoff is a common approximation for the lowest higher-order coaxial mode; exact modal cutoff depends on the conductor-radius ratio and should be solved numerically for precision work.</Note>
      </div>
    </div>
  );
}
