import type { MetadataRoute } from 'next';
import { dynamicSiteEntries, indexableSitePages } from '@/lib/site-pages';
import { getSiteUrl } from './robots';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const statics = indexableSitePages().map((page) => ({
    url: `${siteUrl}${page.path}`,
    lastModified: new Date(page.updatedAt),
    changeFrequency: (page.kind === 'commerce' ? 'daily' : 'monthly') as 'daily' | 'monthly',
    priority: page.priority,
  }));

  const dynamics = dynamicSiteEntries().map((entry) => ({
    url: `${siteUrl}${entry.path}`,
    lastModified: new Date(entry.updatedAt),
    changeFrequency: 'weekly' as const,
    priority: entry.priority,
  }));

  return [...statics, ...dynamics];
}
