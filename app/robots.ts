import type { MetadataRoute } from 'next';
import { DISALLOWED_PATHS } from '@/lib/site-pages';
import { getStoreSettings } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

const FALLBACK_SITE_URL = 'https://novashop.example';

/** Resolve the canonical origin at request time so admin changes reach search feeds. */
export function getSiteUrl(): string {
  let storeUrl = '';
  try {
    storeUrl = getStoreSettings()?.baseUrl?.trim() ?? '';
  } catch {
    // Keep search feeds available when the settings database is unavailable.
  }

  const candidates = [storeUrl, process.env.NEXT_PUBLIC_SITE_URL, process.env.NEXT_PUBLIC_BASE_URL];
  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const url = new URL(candidate);
      if (url.protocol === 'http:' || url.protocol === 'https:') return url.origin;
    } catch {
      // Try the next configured origin.
    }
  }

  return FALLBACK_SITE_URL;
}

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: DISALLOWED_PATHS,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
