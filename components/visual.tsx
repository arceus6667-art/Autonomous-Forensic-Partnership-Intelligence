'use client';
import dynamic from 'next/dynamic';
import { Component, useEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { story } from '@/lib/research-content';
import { CoreFallback } from './core-fallback';
import { useSceneVisibility } from './use-scene-visibility';

const Scene = dynamic(() => import('./scene'), { ssr: false, loading: () => <CoreFallback/> });
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <CoreFallback/> : this.props.children; }
}

export function Visual({ stage = 0, narrative = false, progress }: { stage?: number; narrative?: boolean; progress?: RefObject<number> }) {
  const frame = useRef<HTMLDivElement>(null);
  const visibility = useSceneVisibility(frame);
  return <div className={'visual visual-stage-' + stage} ref={frame} role="img" aria-label="Computational core connecting evidence, independent verification, and human oversight nodes">
    <div className="visual-grid"/><div className="visual-halo"/><div className="visual-canvas">
      {!visibility.capable || !visibility.seen || visibility.reduced ? <CoreFallback/> : <SceneBoundary><Scene stage={stage} compact={visibility.compact} idle={!visibility.active} progress={progress}/></SceneBoundary>}
    </div>
    <span className="visual-caption mono"><i/> {narrative ? story[stage].title : 'AFPI concept model'}</span>
    <span className="visual-node evidence mono">EVIDENCE INTAKE</span><span className="visual-node verify mono">INDEPENDENT VERIFICATION</span>
    <span className="visual-node human mono">{stage === 4 ? '● REVIEW REQUIRED' : 'HUMAN OVERSIGHT'}</span>
    <span className="visual-symbol sigmoid" aria-hidden="true">Σ</span><span className="visual-symbol digest" aria-hidden="true">SHA-256</span>
    <svg className="visual-connectors" viewBox="0 0 600 470" preserveAspectRatio="none" aria-hidden="true"><path d="M28 128h57l43 35M571 75h-60l-40 40M574 346h-55l-38-25"/></svg>
  </div>;
}

export function Narrative() {
  const container = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [stage, setStage] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!container.current || reduce || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let dispose: (() => void) | undefined;
    let cancelled = false;
    void Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('lenis')]).then(([{ gsap }, { ScrollTrigger }, { default: Lenis }]) => {
      if (cancelled || !container.current) return;
      gsap.registerPlugin(ScrollTrigger);
      const lenis = new Lenis({ anchors: false, autoRaf: false, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      const sections = Array.from(container.current.querySelectorAll<HTMLElement>('[data-stage]'));
      const triggers = sections.map((section, index) => ScrollTrigger.create({
        trigger: section, start: 'top 54%', end: 'bottom 54%',
        onEnter: () => setStage(index), onEnterBack: () => setStage(index),
      }));
      const cameraTrack = ScrollTrigger.create({ trigger: container.current, start: "top 60%", end: "bottom 50%", onUpdate: (track) => { progress.current = track.progress; } });
      dispose = () => { cameraTrack.kill(); triggers.forEach(trigger => trigger.kill()); gsap.ticker.remove(tick); lenis.destroy(); };
    }).catch(() => {});
    return () => { cancelled = true; dispose?.(); };
  }, [reduce]);
  return <div className="story" ref={container}>
    <div className="story-visual"><Visual stage={stage} narrative progress={progress}/></div>
    <div className="story-copy">{story.map((item, index) => <motion.article key={item.title} data-stage={index} initial={false} whileInView={reduce ? undefined : { translateY: [9, 0] }} viewport={{ once: true, amount: .4 }} transition={{ duration: .6 }}><span className="eyebrow">0{index + 1} / 06</span><h3>{item.title}</h3><p>{item.text}</p></motion.article>)}</div>
  </div>;
}
