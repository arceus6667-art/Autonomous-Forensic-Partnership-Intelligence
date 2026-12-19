import type { MetadataRoute } from 'next';
import { nav } from '@/lib/research';
import { siteOrigin } from '@/lib/site-metadata';

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteOrigin();
  return origin ? nav.map(([, route]) => ({ url: new URL(route === '/' ? '/' : route + '/', origin).href })) : [];
}

