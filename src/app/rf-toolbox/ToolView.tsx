'use client';

// One chunk per tool: a page downloads only the tool it shows. This has to be a Client
// Component, because a Server Component's dynamic import does not split the client code.
import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import type { ToolSlug } from './tools';

const VIEWS: Record<ToolSlug, ComponentType> = {
  'cascade-builder': dynamic(() => import('@/components/SystemCascadeBuilder')),
  'receiver-sensitivity': dynamic(() => import('@/components/rf/tools/ReceiverTool')),
  'pll-loop-filter': dynamic(() => import('@/components/rf/tools/PllTool')),
  'radar-range': dynamic(() => import('@/components/rf/tools/RadarRangeTool')),
  'fmcw-radar': dynamic(() => import('@/components/rf/fmcw/FmcwScope')),
  'doppler-shift': dynamic(() => import('@/components/rf/tools/DopplerTool')),
  'laptop-radar': dynamic(() => import('@/components/rf/tools/LaptopRadarTool')),
  'l-match': dynamic(() => import('@/components/rf/tools/LMatchTool')),
  'smith-chart': dynamic(() => import('@/components/InteractiveSmithChart').then((m) => m.InteractiveSmithChart)),
  'patch-antenna': dynamic(() => import('@/components/rf/tools/PatchTool')),
  'phased-array': dynamic(() => import('@/components/rf/PhasedArrayLab')),
  'microstrip': dynamic(() => import('@/components/rf/tools/MicrostripTool')),
  'stripline': dynamic(() => import('@/components/rf/tools/StriplineTool')),
  'coplanar-waveguide': dynamic(() => import('@/components/rf/tools/CpwTool')),
  'via-parasitics': dynamic(() => import('@/components/rf/tools/ViaTool')),
  'substrate-materials': dynamic(() => import('@/components/rf/tools/SubstrateMaterialsTool')),
  'coaxial-line': dynamic(() => import('@/components/rf/tools/CoaxTool')),
  'phase-noise-jitter': dynamic(() => import('@/components/rf/tools/PhaseNoiseTool')),
  'linearity': dynamic(() => import('@/components/rf/tools/LinearityTool')),
  'thermal-noise': dynamic(() => import('@/components/rf/tools/ThermalNoiseTool')),
  's-parameter-viewer': dynamic(() => import('@/components/rf/tools/SParameterTool')),
  'power-converter': dynamic(() => import('@/components/rf/tools/PowerTool')),
  'vswr': dynamic(() => import('@/components/rf/tools/VswrTool')),
  'skin-depth': dynamic(() => import('@/components/rf/tools/SkinDepthTool')),
  'waveguide': dynamic(() => import('@/components/rf/tools/WaveguideTool')),
  'formula-reference': dynamic(() => import('@/components/rf/tools/FormulaReferenceTool')),
  'frequency-bands': dynamic(() => import('@/components/rf/tools/FrequencyBandsTool')),
};

export default function ToolView({ slug }: { slug: ToolSlug }) {
  const View = VIEWS[slug];
  return <View />;
}
