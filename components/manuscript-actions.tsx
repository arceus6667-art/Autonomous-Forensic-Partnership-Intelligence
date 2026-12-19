'use client';
import { useState } from 'react';

export function ManuscriptActions({ bibtex, citation, manuscriptTitle }: { bibtex: string; citation: string; manuscriptTitle: string }) {
  const [message, setMessage] = useState('');
  const [manual, setManual] = useState('');
  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setManual('');
      setMessage(label + ' copied.');
    } catch {
      setManual(text);
      setMessage('Select and copy the text below.');
    }
  }
  async function share() {
    const url = new URL('/research/', window.location.href).toString();
    if (navigator.share) {
      try { await navigator.share({ title: manuscriptTitle, url }); return; }
      catch (error) { if (error instanceof DOMException && error.name === 'AbortError') return; }
    }
    await copy(url, 'Research link');
  }
  function exportBibtex() {
    const url = URL.createObjectURL(new Blob([bibtex], { type: 'application/x-bibtex;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'AFPI_Research_Paper_Parth_Angare.bib';
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage('BibTeX export started.');
  }
  return <><div className="button-row"><button className="button secondary" type="button" onClick={() => copy(citation, 'Citation')}>Copy Citation</button><button className="button secondary" type="button" onClick={exportBibtex}>Export BibTeX</button><button className="button secondary" type="button" onClick={share}>Share Research</button></div><p className="manuscript-feedback" role="status">{message}</p>{manual && <textarea className="phase-input" readOnly value={manual} aria-label="Text to copy" onFocus={event => event.currentTarget.select()}/>}</>;
}
