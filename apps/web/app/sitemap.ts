import type { MetadataRoute } from 'next';
import { audiences } from '@/lib/audiences';
import { site } from '@/lib/site';

export const dynamic = 'force-static';

const updated = new Date('2026-10-12');

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${site.url}/`, lastModified: updated, changeFrequency: 'weekly', priority: 1 },
    ...audiences.map((audience) => ({
      url: `${site.url}/for/${audience.slug}`,
      lastModified: new Date('2026-11-05'),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
    { url: `${site.url}/support`, lastModified: updated, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${site.url}/privacy`, lastModified: updated, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${site.url}/terms`, lastModified: updated, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${site.url}/legal`, lastModified: updated, changeFrequency: 'yearly', priority: 0.2 },
  ];
}
