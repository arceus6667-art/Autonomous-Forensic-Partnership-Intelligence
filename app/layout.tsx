import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource-variable/source-serif-4';
import 'katex/dist/katex.min.css';
import './globals.css';
import './research-experience.css';
import './laboratory.css';
import './accountability.css';
import './publication-identity.css';
import { Header, Footer } from '@/components/shell';
import { site } from '@/lib/publication-profile';
import { department, email, institution, name } from '@/lib/research';
import { pageMetadata } from '@/lib/site-metadata';

export const metadata: Metadata = {
  ...pageMetadata(site.name, site.description, '/'),
  title: { default: site.brand + ' — ' + site.name, template: '%s | ' + site.brand },
  ...(process.env.VERCEL_ENV === 'preview' ? { robots: { index: false, follow: false } } : {}),
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning className={GeistSans.variable}>
    <head><script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.dataset.theme=localStorage.getItem('afpi-theme')||'dark'}catch{}" }} /></head>
    <body><a className="skip" href="#main">Skip to content</a><Header /><main id="main">{children}</main><Footer name={name} email={email} department={department} institution={institution} /></body>
  </html>;
}
