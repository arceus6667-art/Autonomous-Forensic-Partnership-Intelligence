'use client';

import dynamic from 'next/dynamic';
import { Component, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowDown, Box, Layers3, RotateCcw, Scan } from 'lucide-react';
import { modules } from '@/lib/architecture';
import { useSceneVisibility } from './use-scene-visibility';

const Model = dynamic(() => import('./architecture-model'), { ssr: false, loading: () => <p className="pdf-message" role="status">Loading architecture model…</p> });
class ModelBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function ArchitectureExplorer() {
  const [selected, select] = useState(0);
  const frame = useRef<HTMLElement>(null);
  const visibility = useSceneVisibility(frame);
  const supported = visibility.capable && visibility.seen && !visibility.reduced;
  const [diagram, setDiagram] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [focus, setFocus] = useState(0);
  const [reset, setReset] = useState(0);

  const layer = modules[selected];
  const flat = <ol className="flat-modules" aria-label="Two-dimensional architecture workflow">{modules.map((module, index) => <li key={module.title}>
    <button type="button" aria-pressed={selected === index} onClick={() => select(index)}><span className="mono">0{index + 1}</span>{module.title}</button>
    {index < modules.length - 1 && <ArrowDown size={14} aria-hidden="true"/>}
  </li>)}</ol>;

  return <section ref={frame} className="architecture-explorer panel" aria-label="Explore the proposed system architecture">
    <div className="architecture-controls button-row">
      <button className="button secondary" type="button" aria-pressed={!diagram && supported} onClick={() => setDiagram(false)} disabled={!supported}><Box size={16}/> 3D Model</button>
      <button className="button secondary" type="button" aria-pressed={diagram || !supported} onClick={() => setDiagram(true)}><Layers3 size={16}/> 2D Diagram</button>
      {!diagram && supported && <><button type="button" className="button secondary" aria-pressed={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? 'Collapse Layers' : 'Expand Layers'}</button><button type="button" className="button secondary" onClick={() => setFocus(value => value + 1)}><Scan size={16}/> Zoom to Layer</button><button type="button" className="button secondary" onClick={() => setReset(value => value + 1)}><RotateCcw size={16}/> Reset Camera</button></>}
    </div>
    <div className="architecture-workspace">
      <div className="architecture-stage">{diagram || !supported ? flat : <ModelBoundary fallback={<><p className="pdf-message">The 3D model is unavailable. Use the diagram below.</p>{flat}</>}><div className="architecture-canvas" aria-hidden="true"><Model selected={selected} onSelect={select} expanded={expanded} focus={focus} reset={reset} reduced={visibility.reduced} idle={!visibility.active} compact={visibility.compact}/></div><p className="model-instructions">Drag to rotate. Pinch or scroll over the model to zoom.</p></ModelBoundary>}</div>
      <div className="architecture-inspector">
        <label htmlFor="architecture-layer">Inspect a layer</label>
        <select className="phase-input" id="architecture-layer" value={selected} onChange={event => select(Number(event.target.value))}>{modules.map((module, index) => <option value={index} key={module.title}>{index + 1}. {module.title}</option>)}</select>
        <div aria-live="polite"><span className="eyebrow">LAYER 0{selected + 1}</span><h2>{layer.title}</h2><p>{layer.text}</p><dl><dt>Inputs</dt><dd>{layer.input}</dd><dt>Outputs</dt><dd>{layer.output}</dd></dl></div>
      </div>
    </div>
  </section>;
}
