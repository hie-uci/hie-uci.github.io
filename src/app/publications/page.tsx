import { articleJsonLd, serializeJsonLd, SITE_URL } from '@/lib/metadata';
import { paperPath, papers } from '@/data/papers';
import { publications } from '@/data/publications';
import PublicationList, { type PaperIndex } from './PublicationList';

const publicationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'HIE Lab Publications',
  url: `${SITE_URL}/publications/`,
  itemListElement: publications
    .filter((publication) =>
      Boolean(publication.link) &&
      (publication.type === 'journal' || publication.type === 'conference'),
    )
    .map((publication, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: articleJsonLd(publication),
    })),
};

const index: PaperIndex = Object.fromEntries(papers.map((p) => [p.id, { path: paperPath(p.slug), words: `${p.keywords.join(', ')}, ${p.plain}`.toLowerCase() }]));

export default function PublicationsPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(publicationJsonLd) }}
      />
      <PublicationList index={index} />
    </>
  );
}
