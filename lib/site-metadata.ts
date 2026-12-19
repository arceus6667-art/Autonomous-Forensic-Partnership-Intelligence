import type { Metadata } from 'next';
import { manuscript, researcher, site } from './publication-profile';
import { httpsUrl } from './https-url';

export function siteOrigin(value = process.env.AFPI_SITE_URL || site.domain): URL | null {
  const url = httpsUrl(value);
  if (!url || url.pathname !== '/' || url.search || url.hash) return null;
  return url;
}

export function pageMetadata(title: string, description: string, route: string): Metadata {
  const origin = siteOrigin();
  const self = origin ? new URL(route, origin) : undefined;
  const image = origin ? new URL('/opengraph-image', origin) : undefined;
  return {
    title, description,
    authors: [{ name: researcher.name }],
    keywords: site.keywords,
    ...(self ? { metadataBase: origin!, alternates: { canonical: self } } : {}),
    openGraph: {
      title: title + ' | ' + site.brand, description, siteName: site.brand,
      type: 'website', locale: 'en_IN', ...(self ? { url: self } : {}),
      ...(image ? { images: [{ url: image, width: 1200, height: 630, alt: site.brand + ' · ' + site.name }] } : {}),
    },
    twitter: { card: 'summary_large_image', title, description, ...(image ? { images: [image] } : {}) },
  };
}

export function scholarlyArticle(abstract: string, pdfAvailable: boolean) {
  const origin = siteOrigin();
  return {
    '@context': 'https://schema.org',
    '@type': 'ScholarlyArticle',
    name: manuscript.title,
    headline: manuscript.title,
    abstract,
    inLanguage: 'en',
    creativeWorkStatus: manuscript.status,
    author: {
      '@type': 'Person',
      name: researcher.name,
      affiliation: { '@type': 'CollegeOrUniversity', name: researcher.institution, department: { '@type': 'Organization', name: researcher.department } },
    },
    ...(origin ? { url: new URL('/publications/', origin).href } : {}),
    ...(origin && pdfAvailable ? { encoding: { '@type': 'MediaObject', encodingFormat: 'application/pdf', contentUrl: new URL(manuscript.pdfPath, origin).href } } : {}),
  };
}

