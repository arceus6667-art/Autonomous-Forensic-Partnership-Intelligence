'use client';

import dynamic from 'next/dynamic';
import { Component, useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent, ReactNode } from 'react';
import { BookOpen, RotateCcw } from 'lucide-react';
import { useSceneVisibility } from './use-scene-visibility';

export type BookArt = { title: string; subtitle: string; author: string; description: string; front: string | null; back: string | null };
const Scene = dynamic(() => import('./book-scene'), { ssr: false });

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode; onUnavailable: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onUnavailable(); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function BookExperience({ art }: { art: BookArt }) {
  const [failed, setFailed] = useState(false);
  const disable = useCallback(() => setFailed(true), []);
  const [yaw, setYaw] = useState(-.33);
  const [manual, setManual] = useState<boolean | null>(null);
  const [progress, setProgress] = useState(0);
  const scrollTrack = useRef<HTMLDivElement>(null);
  const visibility = useSceneVisibility(scrollTrack);
  const enabled = visibility.capable && visibility.seen && !visibility.reduced && !failed;
  const drag = useRef<{ pointer: number; x: number; angle: number } | null>(null);

  useEffect(() => {
    if (!enabled || manual !== null) return;
    let frame = 0;
    const track = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const rect = scrollTrack.current?.getBoundingClientRect();
        if (!rect) return;
        const span = Math.max(180, Math.min(rect.height - 385, window.innerHeight * .65));
        setProgress(Math.min(1, Math.max(0, (window.innerHeight * .20 - rect.top) / span)));
      });
    };
    track();
    window.addEventListener('scroll', track, { passive: true });
    window.addEventListener('resize', track);
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener('scroll', track); window.removeEventListener('resize', track); };
  }, [enabled, manual]);

  const opened = manual === null ? progress : Number(manual);
  function grab(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    drag.current = { pointer: event.pointerId, x: event.clientX, angle: yaw };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointer === event.pointerId) setYaw(drag.current.angle + (event.clientX - drag.current.x) / 105);
  }
  function reset() { setManual(null); setYaw(-.33); }
  const fallback = <BookCover art={art}/>;
  return <div ref={scrollTrack} className={enabled ? 'book-scroll-track book-has-motion' : 'book-scroll-track'}>
    <div className="book-stage">
      <div className="book-stage-surface">
        {enabled ? <SceneBoundary fallback={fallback} onUnavailable={disable}><div className="book-scene-target" aria-hidden="true" onPointerDown={grab} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}>
          <Scene art={art} yaw={yaw} opened={opened} onUnavailable={disable} compact={visibility.compact}/>
        </div></SceneBoundary> : fallback}
      </div>
      {enabled && <div className="book-stage-controls" aria-label="Book model controls">
        <label>Rotate book <input type="range" min={-180} max={180} step={1} value={Math.round((((yaw * 180 / Math.PI + 180) % 360 + 360) % 360) - 180)} onChange={event => setYaw(Number(event.target.value) * Math.PI / 180)}/></label>
        <button type="button" className="button secondary" onClick={() => setManual(opened < .5)}><BookOpen size={16}/> {opened < .5 ? 'Open book' : 'Close book'}</button>
        <button type="button" className="button secondary" onClick={reset} aria-label="Reset book view"><RotateCcw size={16}/></button>
      </div>}
      <span className="book-art-caption">{art.front ? 'Book cover' : 'Provisional cover design'}{enabled ? ' · Drag to rotate or scroll to open' : ''}</span>
    </div>
  </div>;
}

export function BookCover({ art }: { art: BookArt }) {
  return <figure className="book-static-art" aria-label={art.title + ' cover'}>
    {art.front ? <img src={art.front} alt={art.title + ' cover'} width="400" height="565" loading="lazy"/> :
      <div className="book-static-face"><span>AFPI RESEARCH</span><b>{art.title}</b><p>{art.subtitle}</p><div className="book-cover-rule"/><small>{art.author}</small></div>}
  </figure>;
}

