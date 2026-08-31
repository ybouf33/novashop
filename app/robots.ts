import type { MetadataRoute } from 'next';
import { DISALLOWED_PATHS } from '@/lib/site-pages';

/** Absolute origin the feeds are built against. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://novashop.example';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: DISALLOWED_PATHS,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
