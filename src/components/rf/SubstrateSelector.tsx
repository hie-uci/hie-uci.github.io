'use client';

import { NumberField } from './ui';

/* PCBWay material specifications */
const MATERIALS = [
  { id: 'custom', name: 'Custom Substrate', epsilonR: 4.4, thicknesses: [] as number[] },
  { id: 'fr4_tg130', name: 'FR-4 TG130-140', epsilonR: 4.4, thicknesses: [0.2, 0.3, 0.4, 0.6, 0.8, 1.0, 1.2, 1.6, 2.0, 2.4, 2.6, 2.8, 3.0, 3.2] },
  { id: 'fr4_tg155', name: 'FR-4 TG155', epsilonR: 4.4, thicknesses: [0.2, 0.3, 0.4, 0.6, 0.8, 1.0, 1.2, 1.6, 2.0, 2.4, 2.6, 2.8, 3.0, 3.2] },
  { id: 'ro4003c', name: 'Rogers RO4003C', epsilonR: 3.55, thicknesses: [0.203, 0.305, 0.406, 0.508, 0.813, 1.524] },
  { id: 'ro4350b', name: 'Rogers RO4350B', epsilonR: 3.66, thicknesses: [0.101, 0.168, 0.254, 0.338, 0.422, 0.508, 0.762, 1.524] },
  { id: 'rt5880', name: 'Rogers RT5880', epsilonR: 2.2, thicknesses: [0.127, 0.254, 0.508, 0.787, 1.575, 3.175] },
];

export const MATERIAL_IDS = MATERIALS.map((material) => material.id);
export const DEFAULT_MATERIAL = 'fr4_tg130';

const COPPER_WEIGHTS = [
  { id: '0.5oz', label: '0.5 oz (18 μm)', thickness_mm: 0.018 },
  { id: '1oz', label: '1 oz (35 μm)', thickness_mm: 0.035 },
  { id: '2oz', label: '2 oz (70 μm)', thickness_mm: 0.07 },
  { id: '3oz', label: '3 oz (105 μm)', thickness_mm: 0.105 },
];

export interface SubstrateValue {
  mat: string;
  er: string;
  height: string;
  /** Copper thickness in mm; leave undefined for tools that do not use it. */
  thickness?: string;
}

interface SubstrateSelectorProps {
  value: SubstrateValue;
  onChange: (patch: Partial<SubstrateValue>) => void;
  heightLabel?: string;
}

/** A preset sets εr and snaps the height to the nearest thickness the laminate is sold in. */
function presetPatch(id: string, height: string): Partial<SubstrateValue> {
  const material = MATERIALS.find((m) => m.id === id);
  if (!material) return { mat: id };
  const patch: Partial<SubstrateValue> = { mat: id, er: material.epsilonR.toString() };
  if (material.thicknesses.length > 0 && !material.thicknesses.includes(parseFloat(height))) {
    const current = parseFloat(height) || 0;
    patch.height = material.thicknesses.reduce((prev, t) => (Math.abs(t - current) < Math.abs(prev - current) ? t : prev)).toString();
  }
  return patch;
}

function HeightField({ value, onChange, heightLabel }: Required<SubstrateSelectorProps>) {
  const material = MATERIALS.find((m) => m.id === value.mat);
  const { height } = value;
  if (!material || material.thicknesses.length === 0) {
    return <NumberField label={heightLabel} step="0.1" value={height} onChange={(h) => onChange({ height: h })} suffix="mm" />;
  }
  const isCustom = !material.thicknesses.some((t) => t.toString() === height);
  return (
    <div>
      <label className="field-label" htmlFor="substrate-height">{heightLabel}</label>
      <select id="substrate-height" value={isCustom ? 'custom' : height} onChange={(e) => onChange({ height: e.target.value === 'custom' ? '' : e.target.value })} className="rf-input font-mono">
        {material.thicknesses.map((t) => (
          <option key={t} value={t}>{t} mm</option>
        ))}
        <option value="custom">Custom (Input below)</option>
      </select>
      {isCustom && (
        <div className="mt-2 flex items-center gap-2">
          <input type="number" min="0" step="0.001" value={height} onChange={(e) => onChange({ height: e.target.value })} className="rf-input font-mono" placeholder="Enter substrate height" aria-label={`${heightLabel}, custom, mm`} />
          <span className="text-xs text-ink-3">mm</span>
        </div>
      )}
    </div>
  );
}

function CopperField({ thickness, onChange }: { thickness: string; onChange: (thickness: string) => void }) {
  const isCustom = !COPPER_WEIGHTS.some((c) => c.thickness_mm.toString() === thickness);
  return (
    <div className="col-span-2">
      <label className="field-label" htmlFor="copper-weight">Copper Weight / Thickness</label>
      <select id="copper-weight" value={isCustom ? 'custom' : thickness} onChange={(e) => onChange(e.target.value === 'custom' ? '' : e.target.value)} className="rf-input font-mono">
        {COPPER_WEIGHTS.map((c) => (
          <option key={c.id} value={c.thickness_mm}>{c.label}</option>
        ))}
        <option value="custom">Custom (Input below)</option>
      </select>
      {isCustom && (
        <input type="number" step="0.001" value={thickness} onChange={(e) => onChange(e.target.value)} className="rf-input mt-2 font-mono" placeholder="Enter thickness in mm" aria-label="Copper thickness, custom, mm" />
      )}
    </div>
  );
}

export function SubstrateSelector({ value, onChange, heightLabel = 'Substrate Height' }: SubstrateSelectorProps) {
  return (
    <div className="flex flex-col gap-4 border-b border-line pb-5">
      <div>
        <label className="field-label" htmlFor="substrate-preset">Substrate Preset</label>
        <select id="substrate-preset" value={value.mat} onChange={(e) => onChange(presetPatch(e.target.value, value.height))} className="rf-input">
          {MATERIALS.map((m) => (
            <option key={m.id} value={m.id}>{m.name} (εr={m.epsilonR})</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 items-start gap-4">
        <NumberField label="Dielectric Const (εr)" step="0.1" value={value.er} onChange={(er) => onChange({ er, mat: 'custom' })} />
        <HeightField value={value} onChange={onChange} heightLabel={heightLabel} />
        {value.thickness !== undefined && <CopperField thickness={value.thickness} onChange={(thickness) => onChange({ thickness })} />}
      </div>
      <p className="text-[11px] leading-relaxed text-ink-3">
        Preset εr values are typical design Dk values; FR-4 varies with resin content, glass weave, frequency, and vendor. Confirm the laminate datasheet and fabrication stackup before release.
      </p>
    </div>
  );
}
