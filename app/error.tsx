'use client';

import Link from 'next/link';

export default function RouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="wrap page-content" role="alert">
    <h1>This page could not be opened</h1>
    <p>Try loading the page again. A browser-local laboratory session remains in its own storage.</p>
    <div className="button-row"><button className="button primary" type="button" onClick={reset}>Try again</button><Link className="button secondary" href="/">Return to AFPI</Link></div>
  </section>;
}

