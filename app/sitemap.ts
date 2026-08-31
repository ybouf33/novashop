import type { MetadataRoute } from 'next';
import { dynamicSiteEntries, indexableSitePages } from '@/lib/site-pages';
import { SITE_URL } from './robots';

export default function sitemap(): MetadataRoute.Sitemap {
  const statics = indexableSitePages().map((page) => ({
    url: `${SITE_URL}${page.path}`,
    lastModified: new Date(page.updatedAt),
    changeFrequency: (page.kind === 'commerce' ? 'daily' : 'monthly') as 'daily' | 'monthly',
    priority: page.priority,
  }));

  const dynamics = dynamicSiteEntries().map((entry) => ({
    url: `${SITE_URL}${entry.path}`,
    lastModified: new Date(entry.updatedAt),
    changeFrequency: 'weekly' as const,
    priority: entry.priority,
  }));

  return [...statics, ...dynamics];
}
