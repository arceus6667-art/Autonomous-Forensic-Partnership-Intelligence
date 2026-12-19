'use client';

import { useEffect, useState } from 'react';
import type { references as manuscriptReferences } from '@/lib/manuscript';

export function ReadingMode() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    document.documentElement.dataset.reading = 'true';
    const exit = (event: KeyboardEvent) => { if (event.key === 'Escape' && !document.fullscreenElement && !event.defaultPrevented) setEnabled(false); };
    window.addEventListener('keydown', exit);
    return () => { delete document.documentElement.dataset.reading; window.removeEventListener('keydown', exit); };
  }, [enabled]);
  return <button type="button" className="button secondary" aria-pressed={enabled} onClick={() => setEnabled(!enabled)}>{enabled ? 'Exit Distraction-Free Mode' : 'Distraction-Free Reading'}</button>;
}

export function ReferenceLibrary({ references }: { references: typeof manuscriptReferences }) {
  const [query, setQuery] = useState('');
  const filtered = references.filter(reference => [reference.title, reference.authors, reference.venue, reference.year, reference.doi, reference.n].join(' ').normalize('NFKC').toLowerCase().includes(query.trim().normalize('NFKC').toLowerCase()));
  return <div className="reference-library">
    <label htmlFor="reference-search">Search references</label>
    <input className="phase-input" id="reference-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Title, author, venue, year, or DOI"/>
    <p role="status">{filtered.length} of {references.length} references</p>
    <ol>{filtered.map(reference => <li key={reference.n} value={reference.n}>
      <div><h3>{reference.title}</h3><p>{reference.authors}</p><p>{reference.venue} · {reference.year}</p>
      {reference.note && <p className="warn"><strong>Verification note.</strong> {reference.note}</p>}
      <a className="text-link" href={reference.doi ? 'https://doi.org/' + reference.doi : reference.url} target="_blank" rel="noopener">{reference.doi ?? 'Official source'}</a></div>
    </li>)}</ol>
  </div>;
}
