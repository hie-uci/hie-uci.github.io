import { MetadataRoute } from 'next';
import { chips } from '@/data/chips';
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
  const tools = TOOLS.map((tool) => ({
    url: `${baseUrl}${toolPath(tool.slug)}`,
    changeFrequency: 'yearly' as const,
    priority: 0.5,
  }));
  return [...pages, ...tools];
}
