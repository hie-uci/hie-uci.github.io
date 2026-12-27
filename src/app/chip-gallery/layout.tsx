import { createPageMetadata, SITE_NAME } from '@/lib/metadata';

const base = createPageMetadata({
  title: 'Chip Gallery',
  description:
    'View fabricated HIE Lab integrated circuits spanning radar systems, power amplifiers, oscillators, sub-THz sources, and specialized analog circuits.',
  path: '/chip-gallery',
});

/** A plain string here would take the site's name off the titles of the chip pages below. */
export const metadata = { ...base, title: { default: 'Chip Gallery', template: `%s | ${SITE_NAME}` } };

export default function ChipGalleryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
