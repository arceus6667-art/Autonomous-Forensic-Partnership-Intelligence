'use client';
import { useState } from 'react';
import { autonomy } from '@/lib/architecture';

const dimensions = ['Human involvement', 'Computational responsibility', 'Authorization', 'Verification', 'Escalation', 'Example workflow'];
const illustrativeOversight = [100, 86, 72, 57, 42, 33];

export function AutonomyScale() {
  const [selected, setSelected] = useState(0);
  const [title, ...description] = autonomy[selected];
  return <section className="autonomy-scale panel" aria-label="Proposed forensic autonomy scale">
    <h3>Forensic autonomy levels</h3>
    <p>Proposed taxonomy. The examiner retains legal and professional responsibility at every level.</p>
    <label htmlFor="autonomy-scale">Autonomy level <strong>FA-{selected}</strong></label>
    <input type="range" id="autonomy-scale" min="0" max="5" step="1" value={selected} aria-valuetext={'FA-' + selected + ' ' + title} onChange={event => setSelected(Number(event.target.value))}/>
    <div className="autonomy-ticks">{autonomy.map(([label], i) => <button type="button" className="button secondary" aria-label={'FA-' + i + ' ' + label} aria-pressed={selected === i} key={label} onClick={() => setSelected(i)}>FA-{i}</button>)}</div>
    <div aria-live="polite" className="autonomy-detail"><h4>FA-{selected} · {title}</h4><dl>{dimensions.map((dimension, index) => <div key={dimension}><dt>{dimension}</dt><dd>{description[index]}</dd></div>)}</dl></div>
    <figure className="autonomy-chart"><figcaption>Autonomy versus direct human involvement · illustrative ordinal values</figcaption>
      <div className="autonomy-bars" aria-hidden="true">{illustrativeOversight.map((value, index) => <div key={index} className={selected === index ? 'emphasis' : ''}><i style={{ height: value + '%' }}/><span>FA-{index}</span></div>)}</div>
      <p>Illustrative direct involvement at FA-{selected}: {illustrativeOversight[selected]} of 100. This scale visualizes an assumed trend.</p>
    </figure>
  </section>;
}
