'use client';

import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { createCase, authorize, checkIntegrity, getDataset, inspectChain, register, registerGenerated, review } from '@/lib/afpi-lab/engine';
import { artifactFormat } from '@/lib/afpi-lab/data';
import { independence } from '@/lib/afpi-lab/verification';
import { demoNames, initialConfig, maxBytes, pendingReferrals, policy, stages } from '@/lib/afpi-lab/model';
import type { Artifact, Config, Finding, LabState, ResearchCase, Run, Tab } from '@/lib/afpi-lab/model';
import { download, findingsCsv, reportPdf } from '@/lib/afpi-lab/export';

export type Mutate = (operation: (draft: LabState) => Promise<void> | void, success?: string) => Promise<boolean>;
export type Context = { state: LabState; researchCase: ResearchCase | undefined; run: Run | undefined; artifacts: Artifact[]; busy: boolean; mutate: Mutate; go: (tab: Tab) => void; selectCase: (id: string) => void; showArtifact: (id: string) => void; selectArtifact: (id: string) => void; artifactId: string | undefined };
export function Button({ children, onClick, disabled = false, primary = false }: { children: ReactNode; onClick?: () => void; disabled?: boolean; primary?: boolean }) {
  return <button type={onClick ? 'button' : 'submit'} className={'button ' + (primary ? 'primary' : 'secondary')} disabled={disabled} onClick={onClick}>{children}</button>;
}
export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="lab3-panel panel"><h3>{title}</h3>{children}</section>;
}
export function Empty({ children }: { children: ReactNode }) { return <p className="notice lab3-empty">{children}</p>; }
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="lab3-field">{label}{children}</label>;
}
export function Check({ label, checked, change }: { label: string; checked: boolean; change: (checked: boolean) => void }) {
  return <label className="lab3-check"><input type="checkbox" checked={checked} onChange={event => change(event.target.checked)}/>{label}</label>;
}

export function Cases({ state, researchCase, busy, mutate, selectCase }: Context) {
  const [authorized, setAuthorized] = useState(false);
  const [escalates, setEscalates] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const field = (key: string) => String(data.get(key) ?? '').trim();
    let created = '';
    const ok = await mutate(async draft => {
      const item = await createCase(draft, { name: field('name'), objective: field('objective'), description: field('description'), dataset: field('dataset'), notes: field('notes'), authorized, escalates });
      created = item.id;
    }, 'Research case created.');
    if (ok) { form.reset(); setAuthorized(false); setEscalates(false); selectCase(created); }
  }
  return <>
    <Panel title="Research cases"><div className="lab3-grid">{state.cases.map(item => <button type="button" key={item.id} aria-pressed={researchCase?.id === item.id} className="lab3-choice" onClick={() => selectCase(item.id)}><strong>{item.demo ? 'Case ' + item.demo + ' · ' : ''}{item.name}</strong><small>{item.objective}</small><span>{item.authorized ? 'Synthetic scope declared' : 'Authorization pending'}</span></button>)}</div>
      {!state.cases.length && <Empty>Create a case or restore the fictional examples in Settings.</Empty>}
      {researchCase && <dl className="lab3-components"><div><dt>Case identifier</dt><dd>{researchCase.id}</dd></div><div><dt>Created</dt><dd>{researchCase.created}</dd></div><div><dt>Dataset</dt><dd>{researchCase.dataset}</dd></div><div><dt>Description</dt><dd>{researchCase.description || 'None entered'}</dd></div><div><dt>Research notes</dt><dd>{researchCase.notes || 'None entered'}</dd></div></dl>}
      {researchCase && !researchCase.authorized && <Button disabled={busy} onClick={() => void mutate(draft => authorize(draft, researchCase.id), 'Synthetic research authorization recorded.')}>Declare Authorized Synthetic Use</Button>}
    </Panel>
    <Panel title="Create a synthetic research case"><form className="lab3-form" onSubmit={submit}>
      <div className="lab3-grid"><Field label="Case name"><input className="phase-input" name="name" required maxLength={140}/></Field><Field label="Dataset selection"><select className="phase-input" name="dataset"><option>Controlled synthetic generator</option><option>Authorized fictional file import</option></select></Field></div>
      <Field label="Research objective"><input className="phase-input" name="objective" required maxLength={300}/></Field>
      <Field label="Description"><textarea className="phase-input" name="description" maxLength={1000}/></Field>
      <Field label="Research notes"><textarea className="phase-input" name="notes" maxLength={1000}/></Field>
      <Check checked={authorized} change={setAuthorized} label="I authorize this case for synthetic, non-sensitive research data only."/>
      <Check checked={escalates} change={setEscalates} label="Use the controlled uncertainty scenario and refer findings for review."/>
      <div><Button primary disabled={busy}>Create Case</Button></div>
    </form></Panel>
  </>;
}

const utc = (value: string) => value ? value + 'Z' : '';
export function Evidence({ researchCase, state, artifacts, busy, mutate, artifactId, showArtifact }: Context) {
  const [confirmed, setConfirmed] = useState(false);
  const [truthOpen, setTruthOpen] = useState(false);
  const [recordPage, setRecordPage] = useState(0);
  const selected = artifacts.find(item => item.id === artifactId) ?? artifacts[0];
  async function ingest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!researchCase || !confirmed) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get('file');
    const source = String(data.get('source') ?? '');
    let next = '';
    const ok = await mutate(async draft => {
      if (!(file instanceof File) || file.size < 1 || file.size > maxBytes) throw new Error('Choose a text file between 1 byte and 128 KiB.');
      artifactFormat(file.name);
      const item = await register(draft, researchCase.id, file.name, new Uint8Array(await file.arrayBuffer()), source);
      next = item.id;
    }, 'Synthetic artifact registered and hashed.');
    if (ok) { form.reset(); setConfirmed(false); showArtifact(next); }
  }
  async function produce(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!researchCase) return;
    const fields = new FormData(event.currentTarget);
    const config: Config = { seed: Number(fields.get('seed')), count: Number(fields.get('count')), start: utc(String(fields.get('start') ?? '')), end: utc(String(fields.get('end') ?? '')), missing: Number(fields.get('missing')), duplicates: Number(fields.get('duplicates')), type: String(fields.get('type')) as Config['type'] };
    let next = '';
    if (await mutate(async draft => { next = (await registerGenerated(draft, researchCase.id, config)).id; }, 'Generated and registered a reproducible dataset.')) showArtifact(next);
  }
  const canIngest = Boolean(researchCase?.authorized) && !busy;
  return <>
    <Panel title="Register a synthetic artifact">
      <p>Use fictional text without names, addresses, credentials, or other personal or confidential information. The lab stores file bytes in this browser. Supported formats are UTF-8 TXT, flat JSON records, CSV, and synthetic logs up to 128 KiB and 500 records.</p>
      <p>Log format is <code>id|timestamp|device|event|status</code>, one record per line. Imported text is rendered as text and never executed.</p>
      <form onSubmit={ingest} className="lab3-form"><div className="lab3-grid">
        <Field label="Synthetic file"><input className="phase-input" type="file" name="file" accept=".txt,.json,.csv,.log" required/></Field>
        <Field label="Declared source"><input className="phase-input" name="source" required maxLength={240}/></Field></div>
        <Check checked={confirmed} change={setConfirmed} label="I confirm this file is authorized, synthetic, and non-sensitive."/>
        <div><Button primary disabled={!canIngest || !confirmed}>Register and Hash File</Button></div>
      </form>
    </Panel>
    <Panel title="Controlled synthetic dataset generator">
      <form onSubmit={produce} className="lab3-form"><div className="lab3-grid">
        <Field label="Synthetic record type"><select className="phase-input" name="type"><option value="application">Application events</option><option value="file">File creation and metadata</option><option value="system">System status</option><option value="verification">Test verification records</option><option value="document">Document metadata</option></select></Field>
        <Field label="Number of records"><input className="phase-input" name="count" type="number" min={1} max={500} defaultValue={initialConfig.count} required/></Field>
        <Field label="Random seed"><input className="phase-input" name="seed" type="number" min={0} max={4294967295} defaultValue={initialConfig.seed} required/></Field>
        <Field label="Missing-field percentage"><input className="phase-input" name="missing" type="number" min={0} max={100} defaultValue={20} required/></Field>
        <Field label="Duplicate-record percentage"><input className="phase-input" name="duplicates" type="number" min={0} max={100} defaultValue={20} required/></Field>
        <Field label="Start (UTC)"><input className="phase-input" name="start" type="datetime-local" defaultValue="2026-01-01T09:00" required/></Field>
        <Field label="End (UTC)"><input className="phase-input" name="end" type="datetime-local" defaultValue="2026-01-01T10:00" required/></Field>
      </div><p>Rates are target inputs. Rounding, retaining one original record, and copying missing values into duplicate rows can change realized rates. The complete configuration and reference answers are stored with the artifact.</p><div><Button primary disabled={!canIngest}>Generate Dataset</Button></div></form>
    </Panel>
    <Panel title="Artifact registry">{runNote(artifacts.length, researchCase ? state.runs.find(item => item.caseId === researchCase.id)?.artifactIds.length ?? 0 : 0)}
      {!selected ? <Empty>No synthetic artifacts are registered for this case.</Empty> : <>
        <Field label="Registered artifact"><select className="phase-input" value={selected.id} onChange={event => { setTruthOpen(false); setRecordPage(0); showArtifact(event.target.value); }}>{artifacts.map(item => <option key={item.id} value={item.id}>{item.name} · {item.id.slice(0, 12)}</option>)}</select></Field>
        <dl className="lab3-components">{[['Artifact identifier', selected.id], ['Case identifier', selected.caseId], ['Filename', selected.name], ['MIME type', selected.mime], ['Bytes', selected.size], ['Registered', selected.registered], ['SHA-256', selected.digest], ['Declared source', selected.source]].map(([label, detail]) => <div key={label}><dt>{label}</dt><dd>{detail}</dd></div>)}</dl>
        <details><summary>Inspect parsed records</summary><RecordTable key={selected.id} state={state} artifact={selected} page={recordPage} setPage={setRecordPage}/></details>
        {selected.config && <><details><summary>Generator configuration</summary><pre>{JSON.stringify(selected.config, null, 2)}</pre></details>
          <Button onClick={() => setTruthOpen(!truthOpen)}>{truthOpen ? 'Hide Reference Answers' : 'Show Reference Answers'}</Button>
          {truthOpen && <ul>{selected.truth?.map(answer => <li key={answer.kind + ':' + answer.record}>Record {answer.record} · {answer.kind} · {answer.fields.join(', ') || 'matches record ' + answer.support[0]}</li>)}{!selected.truth?.length && <li>No planted issues.</li>}</ul>}
        </>}
        <details><summary>Processing history</summary><ul>{(state.journal[selected.caseId] ?? []).filter(item => item.artifactIds.includes(selected.id)).map(item => <li key={item.seq}>{item.at} · {item.label} · {item.detail}</li>)}</ul></details>
      </>}
    </Panel>
  </>;
}

function runNote(registered: number, staged: number) {
  return registered > staged ? <p>New artifacts were registered after the current workflow started. Reset the workflow to include them. Prepared reports remain available.</p> : null;
}
export function RecordTable({ state, artifact, page, setPage }: { state: LabState; artifact: Artifact; page: number; setPage: (page: number) => void }) {
  const { rows, fields } = getDataset(state, artifact.id);
  const size = 15;
  const start = Math.min(page, Math.ceil(rows.length / size) - 1) * size;
  return <><div className="lab3-table"><table><caption>Records {start + 1}–{Math.min(start + size, rows.length)} of {rows.length}</caption>
    <thead><tr><th scope="col">Record</th>{fields.map(field => <th scope="col" key={field}>{field}</th>)}</tr></thead>
    <tbody>{rows.slice(start, start + size).map((row, index) => <tr key={index}><th scope="row">{start + index + 1}</th>{fields.map(field => <td key={field}>{Object.hasOwn(row, field) && row[field] ? row[field] : '—'}</td>)}</tr>)}</tbody></table></div>
    <div className="button-row"><Button disabled={!start} onClick={() => setPage(page - 1)}>Previous Records</Button><Button disabled={start + size >= rows.length} onClick={() => setPage(page + 1)}>Next Records</Button></div></>;
}
export function Integrity({ state, artifacts, artifactId, selectArtifact, busy, mutate }: Context) {
  const selected = artifacts.find(item => item.id === artifactId) ?? artifacts[0];
  return <Panel title="Integrity verification">
    {!selected ? <Empty>Register an artifact to check its stored bytes.</Empty> : <>
      <Field label="Synthetic artifact"><select className="phase-input" value={selected.id} onChange={event => selectArtifact(event.target.value)}>{artifacts.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
      <p>Reference SHA-256 <code>{selected.digest}</code></p>
      <div className="button-row"><Button disabled={busy} primary onClick={() => void mutate(async draft => { await checkIntegrity(draft, selected.id); }, 'Original integrity check recorded.')}>Check Registered Bytes</Button><Button disabled={busy} onClick={() => void mutate(async draft => { await checkIntegrity(draft, selected.id, 'changed-copy'); }, 'Changed-copy comparison recorded.')}>Check Altered Test Copy</Button></div>
      <p>The altered-copy exercise appends a space to a temporary synthetic copy. Registered bytes stay protected from ordinary editing.</p>
      <div className="lab3-table"><table><caption>Actual comparisons for this artifact</caption><thead><tr><th scope="col">Checked (UTC)</th><th scope="col">Source</th><th scope="col">Outcome</th><th scope="col">Reference hash</th><th scope="col">Calculated hash or error</th></tr></thead><tbody>{state.integrity.filter(item => item.artifactId === selected.id).map((item, i) => <tr key={i}><td>{item.checked}</td><td>{item.comparison}</td><td className={item.match ? 'pass' : 'warn'}>{item.result ?? (item.match ? 'MATCH' : 'MISMATCH')}</td><td><code>{item.referenceHash ?? selected.digest}</code></td><td><code>{item.calculatedHash ?? item.error ?? item.observed}</code></td></tr>)}</tbody></table></div>
    </>}
  </Panel>;
}
export function Provenance({ state, researchCase }: Context) {
  const [result, setResult] = useState('');
  const entries = researchCase ? state.journal[researchCase.id] ?? [] : [];
  async function check() {
    try { const verified = await inspectChain(entries, { caseId: researchCase?.id }); setResult(verified.valid ? verified.count + ' linked operations verified against the current ledger.' : 'Chain broke after operation ' + verified.count + '.'); }
    catch { setResult('The local hash verification could not complete.'); }
  }
  return <Panel title="Provenance ledger">
    <p>SHA-256 links protect continuity against changes relative to the current ledger. A local ledger can be regenerated by a party controlling its storage.</p>
    {entries.length ? <><Button primary onClick={() => void check()}>Verify Ledger Links</Button><p role="status">{result}</p><ol className="lab3-ledger">{[...entries].reverse().map(item => <li key={item.seq}><details><summary>{item.seq} · {item.label} · {item.at}</summary><p>{item.detail}</p><dl className="lab3-components"><div><dt>Record ID</dt><dd>{item.recordId ?? 'Legacy'}</dd></div><div><dt>Case ID</dt><dd>{item.caseId ?? researchCase?.id}</dd></div><div><dt>Operation type</dt><dd>{item.operationType ?? item.label}</dd></div><div><dt>Actor ID</dt><dd>{item.actorId ?? 'Legacy record'}</dd></div><div><dt>Method version</dt><dd>{item.methodVersion ?? 'Legacy v1'}</dd></div><div><dt>Artifact references</dt><dd>{item.artifactIds.join(', ') || 'Case-level operation'}</dd></div><div><dt>Previous SHA-256</dt><dd>{item.previous}</dd></div><div><dt>Current SHA-256</dt><dd>{item.digest}</dd></div></dl></details></li>)}</ol></> : <Empty>No operations are recorded for this case.</Empty>}
  </Panel>;
}

export function FindingCard({ finding, show }: { finding: Finding; show: (id: string) => void }) {
  return <article className="lab3-finding">
    <h4>{finding.description}</h4><p><strong>{finding.verification}</strong> · {finding.method}</p><dl className="lab3-components"><div><dt>Finding identifier</dt><dd>{finding.id}</dd></div><div><dt>Artifact</dt><dd><button type="button" className="text-link" onClick={() => show(finding.artifactId)}>{finding.artifactId}</button></dd></div><div><dt>Supporting records</dt><dd>{finding.support.join(', ')}</dd></div><div><dt>Limitations</dt><dd>{finding.limitations}</dd></div></dl>
  </article>;
}
export function Analysis({ run, showArtifact, go }: Context) {
  return <Panel title="Deterministic analysis">
    <p>The baseline extracts fields, groups event or status categories, detects missing fields and exact duplicates, and sorts valid timestamps. The modular provider currently uses versioned rules.</p>
    {!run || run.stage < 3 ? <Empty>Advance the workflow to produce findings from the selected case.</Empty> : <>
      <h4>Descriptive summaries</h4>{run.summaries.map(summary => <details key={summary.artifactId}><summary>{summary.count} records · {summary.categories.length} categories · {summary.artifactId.slice(0, 15)}</summary><p>{summary.structured ? 'Structured input' : 'Plain text records'} · {summary.invalidTimestamps} missing or invalid timestamps in a timestamped schema.</p><ul>{summary.categories.map(([label, count]) => <li key={label}>{label}: {count}</li>)}</ul><ol>{summary.chronological.map(item => <li key={item.record}>Record {item.record} · {item.timestamp}</li>)}</ol></details>)}
      <h4>Candidate findings ({run.findings.length})</h4>{run.findings.map(item => <FindingCard key={item.id} finding={item} show={showArtifact}/>)}{!run.findings.length && <p>No rule violations were detected.</p>}
    </>}
    <Button onClick={() => go('Autonomy Engine')}>Open Workflow Controls</Button>
  </Panel>;
}
export function Verification({ run, go }: Context) {
  return <Panel title="Independent verification">
    <p>{independence}</p>
    <p>{run?.findings.filter(item => item.verification === 'Pending').length ?? 0} findings pending verification.</p>
    {run?.checks.length ? <ol className="lab3-ledger">{run.checks.map((item, index) => <li key={index}><strong>{item.outcome ?? item.result}</strong> · {item.at}<br/>{item.findingId}<br/>{item.details}{item.limitations && <small><br/>{item.limitations}</small>}</li>)}</ol> : <Empty>No independent comparisons have been recorded.</Empty>}
    <Button onClick={() => go('Autonomy Engine')}>Open Workflow Controls</Button>
  </Panel>;
}
export function HumanReview({ run, researchCase, busy, mutate, showArtifact, go }: Context) {
  const queue = run ? pendingReferrals(run) : [];
  return <Panel title="Prototype human review">
    <p>Review decisions recorded here apply to the experimental research report.</p>
    {!queue.length && <Empty>No findings are waiting for a reviewer.</Empty>}
    {run?.stage !== 6 && queue.length > 0 && <p>Advance re-verification before making another review decision.</p>}
    {run?.findings.filter(item => queue.includes(item.id)).map(finding => <div className="lab3-review" key={finding.id}>
      <FindingCard finding={finding} show={showArtifact}/>
      <p><strong>Reason:</strong> {researchCase?.escalates ? 'Controlled uncertainty scenario with unknown calibration.' : 'Independent verification did not establish the candidate claim.'}<br/><strong>Uncertainty:</strong> No calibrated model estimate is available.<br/><strong>Applicable policy:</strong> {policy}.</p>
      <form onSubmit={event => {
        event.preventDefault();
        if (!researchCase) return;
        const data = new FormData(event.currentTarget);
        const decision = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value');
        if (decision === 'Approve' || decision === 'Reject' || decision === 'Re-verify') void mutate(draft => review(draft, researchCase.id, finding.id, decision, String(data.get('note') ?? '')), 'Prototype review decision recorded.');
      }}>
        <Field label="Review note"><textarea className="phase-input" name="note" required maxLength={1000}/></Field>
        <div className="button-row">{(['Approve', 'Reject', 'Re-verify'] as const).map(decision => <button key={decision} className="button secondary" type="submit" name="decision" value={decision} disabled={busy || run.stage !== 6}>{decision === 'Approve' ? 'Approve for Report' : decision === 'Re-verify' ? 'Request Re-verification' : 'Reject Finding'}</button>)}</div>
      </form>
    </div>)}
    <h4>Review history</h4><ol className="lab3-ledger">{run?.reviews.map((item, index) => <li key={index}>{item.at} · {item.decision} · {item.findingId}<br/>{item.note}</li>)}</ol>
    <Button onClick={() => go('Autonomy Engine')}>Return to Workflow</Button>
  </Panel>;
}

export function Reports({ state, researchCase, go }: Context) {
  const reports = researchCase ? state.reports[researchCase.id] ?? [] : [];
  return <Panel title="Research reports">
    {!reports.length && <><Empty>No reports prepared. Complete the workflow and resolve pending referrals.</Empty><Button onClick={() => go('Autonomy Engine')}>Open Workflow Controls</Button></>}
    {[...reports].reverse().map(report => <article key={report.id} className="lab3-finding"><h4>{report.id}</h4><p>{report.at} · {report.findings.length} findings included</p><div className="button-row">
      <Button primary onClick={() => download(report.id + '.pdf', reportPdf(report.text), 'application/pdf')}>Download PDF</Button>
      <Button onClick={() => download(report.id + '.json', report.snapshot, 'application/json')}>Export JSON Record</Button>
      <Button onClick={() => download(report.id + '.csv', findingsCsv(report), 'text/csv;charset=utf-8')}>Export Findings CSV</Button>
    </div><details><summary>Read research report</summary><pre className="lab3-report">{report.text}</pre></details></article>)}
  </Panel>;
}

export function DemoSummary() {
  return <ul className="lab3-demo-list">{demoNames.map(([letter, name]) => <li key={letter}>Case {letter} · {name}</li>)}</ul>;
}
export function StageDetails({ state, researchCase, run, stage }: Pick<Context, 'state' | 'researchCase' | 'run'> & { stage: number }) {
  const label = stages[stage];
  const entries = researchCase ? (state.journal[researchCase.id] ?? []).filter(item => item.label === label && item.artifactIds.some(id => run?.artifactIds.includes(id))) : [];
  return <div className="lab3-stage-detail" aria-live="polite"><strong>{label}</strong>{!run || run.stage < stage ? <p>This stage has yet to complete.</p> : <p>{entries.at(-1)?.detail ?? 'Stage completed; inspect the case provenance ledger for its recorded operations.'}</p>}</div>;
}

