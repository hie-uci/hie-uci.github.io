import { MetadataRoute } from 'next';
import { chips } from '@/data/chips';
import { paperPath, papers } from '@/data/papers';
import { TOPICS, topicPath } from '@/data/topics';
import { TOOLS, toolPath } from './rf-toolbox/tools';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://hie.eng.uci.edu';

  const routes = [
    '',
    '/research',
    '/publications',
    '/team',
    '/chip-gallery',
    '/spectrum',
    '/topics',
    '/news',
    '/teaching',
    '/rf-toolbox',
    '/measurement-tutorial',
    '/contact',
    '/available-positions',
    ...chips.map(({ slug }) => `/chip-gallery/${slug}`),
  ];

  const pages = routes.map((route) => ({
    url: route === '' ? baseUrl : `${baseUrl}${route}/`,
    changeFrequency:
      route === '' || route === '/news' || route === '/publications'
        ? 'monthly' as const
        : 'yearly' as const,
    priority: route === '' ? 1 : route === '/research' || route === '/publications' ? 0.9 : 0.7,
  }));
  const deeper = [...TOPICS.map((t) => topicPath(t.slug)), ...papers.map((p) => paperPath(p.slug)), ...TOOLS.map((t) => toolPath(t.slug))].map((path) => ({
    url: `${baseUrl}${path}`,
    changeFrequency: 'yearly' as const,
    priority: 0.5,
  }));
  return [...pages, ...deeper];
}
