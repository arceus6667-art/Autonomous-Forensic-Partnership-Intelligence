'use client';

import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { ChevronLeft, ChevronRight, Download, Maximize, Minus, Plus } from 'lucide-react';

function PageCanvas({ document, page, width, thumbnail = false, onError }: { document: PDFDocumentProxy; page: number; width: number; thumbnail?: boolean; onError?: (message: string) => void }) {
  const reference = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let disposed = false;
    let rendering: { cancel(): void } | undefined;
    void document.getPage(page).then(pdfPage => {
      const canvas = reference.current;
      if (disposed || !canvas) return;
      const base = pdfPage.getViewport({ scale: 1 });
      const viewport = pdfPage.getViewport({ scale: width / base.width });
      const density = thumbnail ? 1 : Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.ceil(viewport.width * density);
      canvas.height = Math.ceil(viewport.height * density);
      canvas.style.width = viewport.width + 'px';
      canvas.style.height = viewport.height + 'px';
      const task = pdfPage.render({ canvas, viewport, transform: density === 1 ? undefined : [density, 0, 0, density, 0, 0] });
      rendering = task;
      return task.promise;
    }).catch(() => {
      if (!disposed && onError) onError('This page could not be rendered. Use the extracted text or download the original PDF.');
    });
    return () => { disposed = true; rendering?.cancel(); };
  }, [document, page, width, thumbnail, onError]);
  return <canvas ref={reference} aria-hidden="true"/>;
}

function normalized(value: string) {
  return value.normalize('NFKC').replace(/\s+/g, ' ').trim();
}

export default function PdfViewer({ paperPath, paperFilename }: { paperPath: string; paperFilename: string }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [loadError, setLoadError] = useState('');
  const [pageError, setPageError] = useState('');
  const [texts, setTexts] = useState<string[]>([]);
  const [indexStatus, setIndexStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [baseWidth, setBaseWidth] = useState(590);
  const [thumbnails, setThumbnails] = useState(false);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [nativeFull, setNativeFull] = useState(false);
  const wrapper = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const fullscreenButton = useRef<HTMLButtonElement>(null);
  const exitButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let disposed = false;
    let release: (() => void) | undefined;
    void (async () => {
      try {
        const { GlobalWorkerOptions, getDocument } = await import('pdfjs-dist');
        if (disposed) return;
        GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs';
        const task = getDocument({ url: paperPath, cMapUrl: '/pdfjs/cmaps/', standardFontDataUrl: '/pdfjs/standard_fonts/', wasmUrl: '/pdfjs/wasm/' });
        release = () => { void task.destroy().catch(() => {}); };
        const doc = await task.promise;
        if (disposed) return;
        setPdf(doc);
        try {
          const pages = [];
          for (let number = 1; number <= doc.numPages; number++) {
            if (disposed) return;
            const content = await (await doc.getPage(number)).getTextContent();
            pages.push(content.items.map(item => 'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '').join('').trim());
          }
          if (!disposed) { setTexts(pages); setIndexStatus('ready'); }
        } catch { if (!disposed) setIndexStatus('error'); }
      } catch {
        if (!disposed) setLoadError('The research reader could not open the manuscript. If the file is available on this host, use the download link below.');
      }
    })();
    return () => { disposed = true; release?.(); };
  }, [paperPath]);

  useEffect(() => {
    if (!viewport.current) return;
    const observer = new ResizeObserver(([entry]) => setBaseWidth(Math.round(Math.max(180, Math.min(850, entry.contentRect.width - 24)))));
    observer.observe(viewport.current);
    return () => observer.disconnect();
  }, [pdf]);

  useEffect(() => {
    if (expanded || nativeFull) exitButton.current?.focus();
  }, [expanded, nativeFull]);

  useEffect(() => {
    const onFullscreen = () => setNativeFull(document.fullscreenElement === wrapper.current);
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => document.removeEventListener('fullscreenchange', onFullscreen);
  }, []);

  useEffect(() => {
    if (!expanded || !wrapper.current) return;
    const outside: HTMLElement[] = [];
    let node: HTMLElement | null = wrapper.current;
    while (node && node !== document.body) {
      const parent: HTMLElement | null = node.parentElement;
      for (const sibling of Array.from(parent?.children ?? [])) {
        if (sibling !== node && sibling instanceof HTMLElement && !sibling.inert) {
          sibling.inert = true;
          outside.push(sibling);
        }
      }
      node = parent;
    }
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      outside.forEach(element => { element.inert = false; });
      document.body.style.overflow = overflow;
    };
  }, [expanded]);

  function go(next: number) {
    if (!pdf) return;
    setPage(Math.max(1, Math.min(pdf.numPages, Math.trunc(next))));
    setPageError('');
    viewport.current?.scrollTo({ top: 0 });
  }

  async function fullscreen() {
    try {
      if (wrapper.current?.requestFullscreen) {
        await wrapper.current.requestFullscreen();
        return;
      }
    } catch {}
    setExpanded(true);
  }
  function closeExpanded() {
    if (document.fullscreenElement === wrapper.current) void document.exitFullscreen().catch(() => {});
    setExpanded(false);
    requestAnimationFrame(() => fullscreenButton.current?.focus());
  }

  const matches = search ? texts.flatMap((text, index) => {
    const oneLine = normalized(text);
    const start = oneLine.toLowerCase().indexOf(search.toLowerCase());
    return start < 0 ? [] : [{ page: index + 1, before: oneLine.slice(Math.max(0, start - 55), start), hit: oneLine.slice(start, start + search.length), after: oneLine.slice(start + search.length, start + search.length + 65) }];
  }) : [];

  return <section className={'pdf-viewer panel' + (expanded ? ' pdf-expanded' : '')} ref={wrapper} aria-label="Research PDF viewer"
    role={expanded ? 'dialog' : undefined} aria-modal={expanded || undefined}
    onKeyDown={event => {
      if (!expanded) return;
      if (event.key === 'Escape') { event.preventDefault(); closeExpanded(); }
      if (event.key === 'Tab') {
        const controls = [...(wrapper.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), summary, [tabindex="0"]') ?? [])].filter(control => control.offsetParent !== null);
        const first = controls[0];
        const last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first && last) { event.preventDefault(); last.focus(); }
        if (!event.shiftKey && document.activeElement === last && first) { event.preventDefault(); first.focus(); }
      }
    }}>
    <div className="pdf-tools">
      <button type="button" className="icon-btn" aria-label="Previous page" disabled={!pdf || page === 1} onClick={() => go(page - 1)}><ChevronLeft size={17}/></button>
      <label className="pdf-page-label">Page <input className="phase-input" aria-label="Page number" type="number" min="1" max={pdf?.numPages ?? 1} value={page} disabled={!pdf} onChange={event => { if (event.target.valueAsNumber) go(event.target.valueAsNumber); }}/><span> / {pdf?.numPages ?? '–'}</span></label>
      <button type="button" className="icon-btn" aria-label="Next page" disabled={!pdf || page === pdf.numPages} onClick={() => go(page + 1)}><ChevronRight size={17}/></button>
      <button type="button" className="icon-btn" aria-label="Zoom out" disabled={!pdf || zoom <= .75} onClick={() => setZoom(value => Math.max(.75, value - .25))}><Minus size={16}/></button>
      <button type="button" className="button secondary" aria-label="Reset zoom to fit width" aria-live="polite" onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
      <button type="button" className="icon-btn" aria-label="Zoom in" disabled={!pdf || zoom >= 2.5} onClick={() => setZoom(value => Math.min(2.5, value + .25))}><Plus size={16}/></button>
      <button type="button" className="button secondary" disabled={!pdf} aria-expanded={thumbnails} onClick={() => setThumbnails(!thumbnails)}>Thumbnails</button>
      <button type="button" className="button secondary" disabled={!pdf} ref={fullscreenButton} onClick={fullscreen}><Maximize size={15}/> Open Full Screen</button>
      {(expanded || nativeFull) && <button type="button" className="button secondary" ref={exitButton} onClick={closeExpanded}>Exit Full Screen</button>}
      <a className="button secondary" href={paperPath} download={paperFilename}><Download size={15}/> Download PDF</a>
    </div>
    <form className="pdf-search" onSubmit={event => { event.preventDefault(); setSearch(normalized(query)); }}>
      <label htmlFor="research-pdf-search">Search within PDF</label><input className="phase-input" id="research-pdf-search" type="search" value={query} maxLength={120} onChange={event => { setQuery(event.target.value); if (!event.target.value) setSearch(''); }}/><button className="button secondary" type="submit" disabled={indexStatus !== 'ready'}>Search</button>
    </form>
    {indexStatus === 'error' && <p className="pdf-message" role="status">The PDF text index is unavailable. Page navigation and download are still available.</p>}
    {search && <div className="pdf-results"><p role="status">{matches.length} matching {matches.length === 1 ? 'page' : 'pages'}</p>{matches.map(match => <button type="button" className="button secondary" key={match.page} onClick={() => { go(match.page); viewport.current?.focus(); }}><strong>Page {match.page}</strong><span>…{match.before}<mark>{match.hit}</mark>{match.after}…</span></button>)}</div>}
    {loadError ? <p className="pdf-message" role="alert">{loadError}</p> : !pdf ? <p className="pdf-message" role="status">Opening manuscript…</p> : <div className="pdf-body">
      {thumbnails && <nav className="pdf-thumbnails" aria-label="Page thumbnails">{Array.from({ length: pdf.numPages }, (_, index) => <button key={index} type="button" aria-current={page === index + 1 ? 'page' : undefined} onClick={() => go(index + 1)}><PageCanvas document={pdf} page={index + 1} width={74} thumbnail/><span>Page {index + 1}</span></button>)}</nav>}
      <div className="pdf-viewport" ref={viewport} tabIndex={0} aria-label={'PDF page ' + page + ' of ' + pdf.numPages}>{pageError && <p className="pdf-message" role="alert">{pageError}</p>}<PageCanvas key={page + ":" + Math.round(baseWidth * zoom)} document={pdf} page={page} width={Math.round(baseWidth * zoom)} onError={setPageError}/></div>
    </div>}
    {pdf && <details className="pdf-text"><summary>Read extracted text for page {page}</summary><div tabIndex={0}>{texts[page - 1] || (indexStatus === 'error' ? 'Text extraction failed.' : indexStatus === 'ready' ? 'No extractable text on this page.' : 'Extracting page text…')}</div></details>}
  </section>;
}
