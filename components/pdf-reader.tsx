'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';

const Viewer = dynamic(() => import('./pdf-viewer'), {
  ssr: false,
  loading: () => <p role="status">Loading the research reader…</p>,
});

export function PaperReader({ available, paperPath, paperFilename }: { available: boolean; paperPath: string; paperFilename: string }) {
  const [open, setOpen] = useState(false);
  if (!available) return <p id="paper-reader" className="notice">The manuscript file is currently unavailable. The research summary and citation remain available. To restore the reader, place the authorized PDF at <code>public{paperPath}</code> and rebuild the site.</p>;
  return <div id="paper-reader"><button type="button" className="button primary" aria-expanded={open} aria-controls="pdf-reader-panel" onClick={() => setOpen(!open)}>{open ? 'Close Online Reader' : 'Read Online'}</button>
    <div id="pdf-reader-panel" hidden={!open}>{open && <Viewer paperPath={paperPath} paperFilename={paperFilename}/>}</div>
  </div>;
}
