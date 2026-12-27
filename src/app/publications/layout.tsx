import { createPageMetadata, SITE_NAME } from '@/lib/metadata';

const base = createPageMetadata({
  title: 'Publications',
  description:
    'Browse HIE Lab journal papers, conference publications, patents, and invited talks in RF, mm-wave, THz, radar, and AI-driven integrated circuit design.',
  path: '/publications',
});

/** A plain string here would take the site's name off the titles of the paper pages below. */
export const metadata = { ...base, title: { default: 'Publications', template: `%s | ${SITE_NAME}` } };

export default function PublicationsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
