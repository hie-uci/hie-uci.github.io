import { createPageMetadata } from '@/lib/metadata';

export const metadata = createPageMetadata({
  title: 'From 1 GHz to 1 THz',
  description: 'The HIE Lab’s chips, antennas and radars placed along the frequency axis, in front of the real absorption of the atmosphere.',
  path: '/spectrum',
});

export default function SpectrumLayout({ children }: { children: React.ReactNode }) {
  return children;
}
