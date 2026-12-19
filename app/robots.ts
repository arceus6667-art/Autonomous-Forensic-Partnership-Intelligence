import type { MetadataRoute } from 'next';
import { siteOrigin } from '@/lib/site-metadata';

export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV === 'preview') return { rules: { userAgent: '*', disallow: '/' } };
  const origin = siteOrigin();
  return { rules: { userAgent: '*', allow: '/', disallow: '/api/' }, ...(origin ? { sitemap: new URL('/sitemap.xml', origin).href } : {}) };
}

