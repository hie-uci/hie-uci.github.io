'use client';

import { FormulaCard, FormulaGrid } from '../FormulaCard';
import { SubHeading } from '../ui';

function MismatchFormulas() {
  return (
    <div>
      <SubHeading>Reflection & Mismatch Formulas</SubHeading>
      <FormulaGrid>
        <FormulaCard title="Reflection Coefficient (Γ)" math="\Gamma = \frac{Z_L - Z_0}{Z_L + Z_0}" />
        <FormulaCard title="Voltage Standing Wave Ratio (VSWR)" math="VSWR = \frac{1 + |\Gamma|}{1 - |\Gamma|}" />
        <FormulaCard title="Return Loss (RL)" math="RL (dB) = -20 \log_{10} |\Gamma|" />
        <FormulaCard title="Mismatch Loss (ML)" math="ML (dB) = -10 \log_{10} \left( 1 - |\Gamma|^2 \right)" />
        <FormulaCard
          title="Total Mismatch Loss (Both Ends)"
          note="Power-wave mismatch factor for the stated common reference plane; ΓS and ΓL are complex and the phase in the denominator matters."
          math="ML = -10 \log_{10} \left[ \frac{(1 - |\Gamma_S|^2)(1 - |\Gamma_L|^2)}{|1 - \Gamma_S \Gamma_L|^2} \right]"
        />
        <FormulaCard
          title="Wavelength & Phase"
          note="Homogeneous, isotropic, nondispersive medium; phase is shown in degrees with f in Hz and delay in seconds."
          math="\lambda = \frac{c}{f \sqrt{\epsilon_r \mu_r}}, \quad \phi[{}^\circ] = -360^\circ f[\mathrm{Hz}] T_D[\mathrm{s}]"
        />
      </FormulaGrid>
    </div>
  );
}

export default function FormulaReferenceTool() {
  return (
    <div className="flex flex-col gap-10">
      <MismatchFormulas />
      <div>
        <SubHeading>Component Reactance Formulas</SubHeading>
        <FormulaGrid>
          <FormulaCard title="Parallel Plate Capacitance" math="C_{pp} = \frac{A \epsilon_r \epsilon_0}{h}" />
          <FormulaCard title="Equivalent Parallel Capacitance" note="Valid for positive capacitive susceptance B under the e^{jωt} convention." math="Y=G+jB, \quad C_p = \frac{B}{\omega}" />
          <FormulaCard title="Inductive Reactance (X_L)" math="X_L = 2\pi f L = 6.28 \cdot f_{GHz} \cdot L_{nH}" />
          <FormulaCard title="Capacitive Reactance (X_C)" math="|X_C| = \frac{1}{2\pi f C} \approx \frac{159.155}{f_{GHz} \cdot C_{pF}}\ \Omega" />
        </FormulaGrid>
      </div>
      <div>
        <SubHeading>Attenuator Formulas</SubHeading>
        <FormulaGrid>
          <FormulaCard title="Attenuator Power Dissipation" math="P_d = P_{in} \left( 1 - 10^{\frac{-dB}{10}} \right)" />
          <FormulaCard title="T-Pad Attenuator (N = 10^{dB/10})" math="R_1 = Z \frac{\sqrt{N}-1}{\sqrt{N}+1}, \ R_3 = \frac{2Z\sqrt{N}}{N-1}" />
        </FormulaGrid>
      </div>
    </div>
  );
}
