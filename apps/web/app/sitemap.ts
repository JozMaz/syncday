import type { MetadataRoute } from 'next';
import { site } from '@/lib/site';

export const dynamic = 'force-static';

const updated = new Date('2026-10-12');

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${site.url}/`, lastModified: updated, changeFrequency: 'weekly', priority: 1 },
    { url: `${site.url}/support`, lastModified: updated, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${site.url}/privacy`, lastModified: updated, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${site.url}/terms`, lastModified: updated, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${site.url}/legal`, lastModified: updated, changeFrequency: 'yearly', priority: 0.2 },
  ];
}
