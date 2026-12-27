import type { Metadata } from 'next';
import type { Publication } from '@/data/publications';

export const SITE_NAME = 'HIE Lab at UC Irvine';
export const SITE_URL = 'https://hie.eng.uci.edu';
export const LOGO = '/images/logo/hie-logo.png';
/** Cards shown when a link is shared, 1200 by 630 px; made by scripts/build-images.mjs. */
export const DEFAULT_SOCIAL_IMAGE = '/img/share/default.jpg';
export const chipSocialImage = (slug: string) => `/img/share/${slug}.jpg`;

interface PageMetadataOptions {
  title: string;
  description: string;
  path: string;
  image?: string;
  noIndex?: boolean;
}

export function createPageMetadata({
  title,
  description,
  path,
  image = DEFAULT_SOCIAL_IMAGE,
  noIndex = false,
}: PageMetadataOptions): Metadata {
  const canonicalPath = path.endsWith('/') ? path : `${path}/`;
  const socialTitle = `${title} | ${SITE_NAME}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: 'website',
      url: canonicalPath,
      siteName: SITE_NAME,
      title: socialTitle,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: socialTitle }],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images: [image],
    },
    robots: noIndex ? { index: false, follow: true } : undefined,
  };
}

/** schema.org record of a paper. */
export function articleJsonLd(paper: Publication) {
  return {
    '@type': 'ScholarlyArticle',
    headline: paper.title,
    datePublished: String(paper.year),
    url: paper.link,
    author: paper.authors
      .replace(/,?\s+and\s+/g, ', ')
      .split(',')
      .map((name) => ({ '@type': 'Person', name: name.trim() })),
    isPartOf: { '@type': 'Periodical', name: paper.venue },
  };
}

export function serializeJsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
