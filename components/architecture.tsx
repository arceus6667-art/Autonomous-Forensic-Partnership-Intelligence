'use client';
import { useState } from 'react';
import { BookOpenCheck, BrainCircuit, Fingerprint, GitBranch, LockKeyhole, ScanLine, ShieldCheck } from 'lucide-react';
import { layers } from '@/lib/research-content';

export const layerIcons = [LockKeyhole, Fingerprint, BrainCircuit, ScanLine, ShieldCheck, BookOpenCheck];
export function Architecture() {
  const [selected, select] = useState(0);
  const layer = layers[selected];
  const Current = layerIcons[selected];
  return <div className="architecture-panel">
    <div className="layer-steps" aria-label="Architecture layers">{layers.map((item, index) => {
      const Icon = layerIcons[index];
      return <button type="button" onClick={() => select(index)} key={item.tag} aria-pressed={selected === index}><span className="mono">0{index + 1}</span><Icon size={17}/><span>{item.title}</span></button>;
    })}</div>
    <div className="layer-detail" aria-live="polite"><span className="icon-chip"><Current size={23}/></span><div className="eyebrow">LAYER 0{selected + 1} / {layer.tag}</div><h3>{layer.title}</h3><p>{layer.text}</p><div className="layer-chain" aria-hidden="true">{layers.map((item, index) => <span className={index === selected ? 'lit' : ''} key={item.tag}><GitBranch size={13}/></span>)}</div></div>
  </div>;
}
