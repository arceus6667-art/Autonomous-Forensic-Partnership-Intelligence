'use client';

import { useState } from 'react';
import { experiment } from '@/lib/afpi-lab/engine';
import { download } from '@/lib/afpi-lab/export';
import { disclaimer } from '@/lib/afpi-lab/model';
import type { Artifact } from '@/lib/afpi-lab/model';
import { Button, Empty, Field, Panel, RecordTable } from './panels';
import type { Context } from './panels';

const names = { A: 'Manual review', B: 'Rule-based assistance', C: 'AFPI verification and escalation' };
export function Experiments(context: Context) {
  const [selected, choose] = useState('');
  const eligible = context.artifacts.filter(item => item.truth);
  const artifact = eligible.find(item => item.id === selected) ?? eligible[0];
  return <Panel title="Controlled experiments">
    <p>Modes use the selected artifact’s identical bytes and case objective. The generator supplies reference answers for missing fields and duplicate rows.</p>
    {!artifact ? <Empty>Generate a synthetic dataset with a reference key to start a comparison.</Empty> : <>
      <Field label="Reference dataset"><select className="phase-input" value={artifact.id} onChange={event => choose(event.target.value)}>{eligible.map(item => <option value={item.id} key={item.id}>{item.name} · {item.id.slice(4, 12)}</option>)}</select></Field>
      <Evaluation key={artifact.id} context={context} artifact={artifact}/>
    </>}
  </Panel>;
}
function Evaluation({ context, artifact }: { context: Context; artifact: Artifact }) {
  const { state, researchCase, busy, mutate } = context;
  const [manualStart, setManualStart] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [missing, setMissing] = useState('');
  const [duplicate, setDuplicate] = useState('');
  function append(kind: string, input: string) {
    if (!input.trim()) return [];
    return input.trim().split(/[\s,]+/).map(record => kind + ':' + record);
  }
  async function recordManual() {
    const submitted = performance.now();
    if (manualStart === null) return;
    const observations = [...append('missing', missing), ...append('duplicate', duplicate)];
    const ok = await mutate(async draft => {
      await experiment(draft, artifact.id, 'A', { detected: observations, durationMs: submitted - manualStart });
    }, 'Manual participant results recorded.');
    if (ok) { setManualStart(null); setMissing(''); setDuplicate(''); }
  }
  function computational(mode: 'B' | 'C') {
    void mutate(async draft => { await experiment(draft, artifact.id, mode); }, 'Mode ' + mode + ' measured and recorded.');
  }
  const measurements = state.experiments.filter(run => run.artifactId === artifact.id);
  return <>
    <dl className="lab3-components"><div><dt>Objective</dt><dd>{researchCase?.objective}</dd></div><div><dt>Dataset SHA-256</dt><dd>{artifact.digest}</dd></div></dl>
    <div className="button-row">
      {manualStart === null && <Button disabled={busy} primary onClick={() => setManualStart(performance.now())}>Start Mode A · Manual Review</Button>}
      <Button disabled={busy || manualStart !== null} onClick={() => computational('B')}>Run Mode B · Rule-Based</Button>
      <Button disabled={busy || manualStart !== null} onClick={() => computational('C')}>Run Mode C · AFPI</Button>
    </div>
    {manualStart === null ? <p>Mode A is measured only after a participant starts and submits the review. Mode C counts referrals and stops short of assigning simulated participant decisions.</p> : <form className="lab3-form lab3-manual" onSubmit={event => { event.preventDefault(); void recordManual(); }}>
      <h4>Manual session in progress</h4><p>Inspect the records and list the record numbers you identify. Separate numbers with spaces or commas. Leave a field empty if you found no issues of that type.</p>
      <RecordTable state={state} artifact={artifact} page={page} setPage={setPage}/>
      <div className="lab3-grid"><Field label="Records with missing fields"><input className="phase-input" value={missing} maxLength={3000} onChange={event => setMissing(event.target.value)}/></Field><Field label="Duplicate occurrences after the first record"><input className="phase-input" value={duplicate} maxLength={3000} onChange={event => setDuplicate(event.target.value)}/></Field></div>
      <div className="button-row"><Button primary disabled={busy}>Submit Timed Review</Button><Button disabled={busy} onClick={() => { setManualStart(null); setMissing(''); setDuplicate(''); }}>Cancel Review</Button></div>
    </form>}
    <h4>Measured results</h4>
    {!measurements.length ? <Empty>No measurements have been collected for this dataset.</Empty> : <>
      <div className="lab3-table"><table><caption>Comparison on the same artifact and objective</caption><thead><tr>{['Mode', 'Recorded UTC', 'Duration ms', 'Correct', 'Incorrect', 'Missed', 'Verification ops', 'Review requests', 'Provenance completeness'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{measurements.map(item => <tr key={item.id}><th scope="row">{item.mode} · {names[item.mode]}</th><td>{item.at}</td><td>{item.durationMs.toFixed(2)}</td><td>{item.correct}</td><td>{item.incorrect}</td><td>{item.missing}</td><td>{item.verifications}</td><td>{item.reviews}</td><td>{(item.provenance * 100).toFixed(0)}%</td></tr>)}</tbody></table></div>
      <p>Duration is participant elapsed time in Mode A and measured prototype execution time in Modes B and C. Provenance completeness is the fraction of recorded experiment operations whose links verify. These single-browser runs are descriptive.</p>
      <details><summary>View recorded experiment review requests</summary><ul>{measurements.flatMap(item => item.referrals.map(referral => <li key={item.id + referral.findingId}>{item.at} · {referral.findingId} · {referral.reason}</li>))}{!measurements.some(item => item.referrals.length) && <li>No research review requests recorded.</li>}</ul></details><Button onClick={() => download('AFPI-experiment-comparison.json', JSON.stringify({ disclaimer, measurements }, null, 2), 'application/json')}>Export Experiment Measurements</Button>
    </>}
  </>;
}
