import { publishedPageEntries } from '@/lib/managed-pages';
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

  const managed = new Map(publishedPageEntries().map(page => [page.path, page]));
  const existing = [...statics, ...dynamics].filter(entry => !managed.has(new URL(entry.url).pathname));
  return [...existing, ...[...managed.values()].filter(page => page.indexable).map(page => ({ url: `${siteUrl}${page.path}`, lastModified: new Date(page.updatedAt), changeFrequency: 'monthly' as const, priority: 0.6 }))];
}
