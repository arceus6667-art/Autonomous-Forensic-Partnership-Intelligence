'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { bookDownloadEndpoint, bookReleaseEndpoint, launchDate, launchNumbers } from '@/lib/launch-time';
import type { ReleaseStatus } from '@/lib/launch-time';

type Preview = { url: string; kind: 'pdf' | 'external' };
type Props = { releaseAt: string; timeZone: string; preview?: Preview | null; compact?: boolean };

export function BookLaunchClock({ releaseAt, timeZone, preview, compact = false }: Props) {
  const [now, setNow] = useState<number | null>(null);
  const [status, setStatus] = useState<ReleaseStatus | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const launch = Date.parse(releaseAt);
    let offset = 0;
    let lastRequest = -Infinity;
    let state: ReleaseStatus['state'] | undefined;
    let fetching = false;

    async function sync() {
      if (fetching || controller.signal.aborted) return;
      fetching = true;
      lastRequest = performance.now();
      try {
        const startedAt = Date.now();
        const response = await fetch(bookReleaseEndpoint, { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Release status unavailable');
        const result: ReleaseStatus = await response.json();
        if (!Number.isFinite(result.serverNow) || !['scheduled', 'ready', 'missing', 'unavailable'].includes(result.state)) throw new Error('Invalid release status');
        if (!controller.signal.aborted) {
          offset = result.serverNow - (startedAt + Date.now()) / 2;
          state = result.state;
          setStatus(result);
          setUnavailable(result.state === 'unavailable');
          setNow(Date.now() + offset);
        }
      } catch { if (!controller.signal.aborted) setUnavailable(true); }
      finally { fetching = false; }
    }

    function tick() {
      const current = Date.now() + offset;
      setNow(current);
      const elapsed = performance.now() - lastRequest;
      if (current >= launch && state !== 'ready' && elapsed >= (state === 'missing' ? 30000 : 1000)) void sync();
    }

    function onVisible() { if (document.visibilityState === 'visible') void sync(); }
    void sync();
    tick();
    const timer = window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [releaseAt]);

  const clock = now === null ? null : launchNumbers(releaseAt, now);
  const released = status?.state === 'ready' || status?.state === 'missing';
  return <div className={'book-launch-clock' + (compact ? ' book-launch-compact' : '')}>
    {released ? <div role="status">
      <p className="book-launch-heading">Scheduled launch time reached.</p>
      {status.state === 'ready' ? <a className="button primary" href={bookDownloadEndpoint}>
        {status.kind === 'pdf' ? <><Download size={17}/> Download Book (PDF)</> : <>Read the Book <ArrowUpRight size={17}/></>}
      </a> : <p className="book-launch-note">Publication file is awaiting release.</p>}
    </div> : <>
      <p className="book-launch-heading">Coming {launchDate(releaseAt, timeZone)}</p>
      <time className="book-launch-zone" dateTime={releaseAt}>00:00 IST · Asia/Kolkata</time>
      {clock?.released ? <p className="book-launch-note" role="status">{unavailable ? 'Release availability could not be confirmed. Please check again shortly.' : 'Checking release availability.'}</p> :
        <div className="book-countdown" role="group" aria-label="Time remaining until the scheduled book launch">
          {['Days', 'Hours', 'Minutes', 'Seconds'].map((unit, i) => <div key={unit}><strong>{clock ? String(clock.units[i]).padStart(2, '0') : '—'}</strong><span>{unit}</span></div>)}
        </div>}
    </>}
    {compact ? <Link className="text-link" href="/book">View book announcement <ArrowRight size={16}/></Link> : preview && <a className="button secondary" href={preview.url} target="_blank" rel="noopener noreferrer">Read Book Preview <ArrowUpRight size={17}/></a>}
  </div>;
}

