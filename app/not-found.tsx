import Link from 'next/link';

export default function NotFound() {
  return <section className="wrap page-content"><h1>Page not found</h1><p>The address may have changed. Use the navigation to find research, publications, or the laboratory.</p><Link className="button primary" href="/">Return to AFPI</Link></section>;
}

