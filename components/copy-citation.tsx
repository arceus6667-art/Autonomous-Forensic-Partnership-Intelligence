'use client';
import { useState } from 'react';
import { Copy } from 'lucide-react';

export function CopyCitation({ value }: { value: string }) {
  const [status, setStatus] = useState<'ready' | 'copied' | 'manual'>('ready');
  async function copy() {
    try { await navigator.clipboard.writeText(value); setStatus('copied'); }
    catch { setStatus('manual'); }
  }
  return <div className="academic-copy">
    <button type="button" className="button secondary" onClick={copy}><Copy size={15}/> Copy researcher citation</button>
    <span role="status">{status === 'copied' ? 'Researcher citation copied.' : status === 'manual' ? 'Select and copy the citation below.' : ''}</span>
    {status === 'manual' && <textarea className="phase-input" value={value} readOnly aria-label="Researcher citation" onFocus={event => event.currentTarget.select()}/>}
  </div>;
}

