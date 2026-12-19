'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowRight, FlaskConical, RotateCcw, ShieldCheck } from 'lucide-react';
import { evaluate, initial, riskThreshold, uncertaintyThreshold } from '@/lib/policy';
import type { Gate, Inputs } from '@/lib/policy';

const QualityChart = dynamic(() => import('./quality-chart'), { ssr: false, loading: () => <p>Loading quality chart…</p> });
const cases = [
  { title: 'Verified observation', short: 'All mandatory gates pass', input: initial },
  { title: 'Changed evidence', short: 'Reference digest fails', input: { ...initial, integrity: 'fail' } },
  { title: 'Elevated risk', short: 'Requires examiner referral', input: { ...initial, risk: .71 } },
] satisfies { title: string; short: string; input: Inputs }[];
const controls = [
  ['integrity', 'Evidence integrity'], ['authorization', 'Authorization'],
  ['procedure', 'Procedural compliance'], ['verified', 'Independent verification'],
] as const;

export function Lab({ preview = false }: { preview?: boolean }) {
  const [inputs, setInputs] = useState<Inputs>(initial);
  const [selected, setSelected] = useState(0);
  const result = evaluate(inputs);
  function change<K extends keyof Inputs>(key: K, value: Inputs[K]) { setInputs(current => ({ ...current, [key]: value })); }
  function preset(index: number) { setSelected(index); setInputs(cases[index].input); }
  return <div className="lab-panel panel"><div className="lab-controls">
    <div className="eyebrow"><FlaskConical size={14}/> SYNTHETIC CASES</div><h3>Test the review policy</h3>
    <div className="case-list">{cases.map((item, i) => <button type="button" key={item.title} aria-pressed={selected === i} onClick={() => preset(i)}><strong>{item.title}</strong><small>{item.short}</small><ArrowRight size={15}/></button>)}</div>
    {!preview && <div className="lab-config">
      {controls.map(([key, label]) => <label key={key}>{label}<select value={inputs[key]} onChange={event => { setSelected(-1); change(key, event.target.value as Gate); }}><option value="pass">Pass</option><option value="fail">Fail</option><option value="unknown">Unknown</option></select></label>)}
      {([['risk', riskThreshold], ['uncertainty', uncertaintyThreshold]] as const).map(([key, threshold]) => <fieldset key={key}><legend>{key === 'risk' ? 'Operational risk' : 'Calibrated uncertainty'}</legend><div className="slider-values"><input type="range" min="0" max="1" step=".01" value={inputs[key] ?? 0} disabled={inputs[key] === null} aria-label={key} onChange={event => { setSelected(-1); change(key, Number(event.target.value)); }}/><output>{inputs[key]?.toFixed(2) ?? 'Unknown'}</output></div><label className="unknown"><input type="checkbox" checked={inputs[key] === null} onChange={event => { setSelected(-1); change(key, event.target.checked ? null : initial[key]); }}/> Unknown</label><small>Illustrative threshold {threshold.toFixed(2)}</small></fieldset>)}
      <button className="button secondary" type="button" onClick={() => preset(0)}><RotateCcw size={15}/> Reset controls</button>
    </div>}
  </div><div className="lab-output">
    <div className="eyebrow"><ShieldCheck size={15}/> POLICY OUTPUT</div>
    <div aria-live="polite" aria-atomic="true">
      <span className={'decision ' + (result.outcome === 'Accept for review' ? 'pass' : 'warn')}>{result.outcome}</span>
      <p>{result.reason}</p><div className="score"><strong>{result.fri === null ? '—' : Number(result.fri.toFixed(1))}</strong><span> / 100</span></div><div className="mono score-label">FORENSIC RELIABILITY INDEX</div>
    </div>
    {!preview && <QualityChart values={inputs.quality}/>}
    <p className="fine">Illustrative policy and quality inputs drawn from the manuscript. FRI summarizes operational quality. Final report approval remains with a human examiner.</p>
  </div></div>;
}

const original = 'AFPI synthetic evidence record: examiner briefing at 09:15 UTC.';
export function HashLab() {
  const [sample, setSample] = useState(original);
  const [result, setResult] = useState<{ reference: string; observed: string } | null>(null);
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);
  async function compare() {
    setError(''); setWorking(true);
    try {
      const digest = async (value: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))).map(byte => byte.toString(16).padStart(2, '0')).join('');
      const [reference, observed] = await Promise.all([digest(original), digest(sample)]);
      setResult({ reference, observed });
    } catch { setError('SHA-256 is unavailable here. Open the lab over HTTPS or localhost.'); }
    finally { setWorking(false); }
  }
  return <div className="panel hash-panel"><h3>Compare evidence digests</h3><p>Edit the synthetic evidence to see how a byte change affects its SHA-256 digest.</p>
    <label htmlFor="evidence">Synthetic evidence record</label><textarea id="evidence" value={sample} disabled={working} onChange={event => { setSample(event.target.value); setResult(null); setError(''); }} maxLength={2500}/>
    <div className="button-row"><button className="button primary" type="button" onClick={compare} disabled={working}>Compare SHA-256</button><button type="button" className="button secondary" disabled={working} onClick={() => { setSample(original); setResult(null); setError(''); }}>Restore sample</button></div>
    <div aria-live="polite">{error && <p className="warn">{error}</p>}{result && <div className="hash-result"><strong className={result.reference === result.observed ? 'pass' : 'warn'}>{result.reference === result.observed ? 'Digests match' : 'Digests differ'}</strong><dl><dt>Reference</dt><dd>{result.reference}</dd><dt>Observed</dt><dd>{result.observed}</dd></dl></div>}</div>
  </div>;
}
