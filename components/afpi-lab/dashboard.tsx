'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, BookOpenCheck, CircleHelp, Database, FileCheck2, Fingerprint, FlaskConical, GitBranch, LayoutDashboard, ScanSearch, Settings2, ShieldCheck, Users } from 'lucide-react';
import { advance, canAdvance, deleteCase, getRun, initialState, resetRun, restoreDemos } from '@/lib/afpi-lab/engine';
import { pendingReferrals, stages, version, empty } from '@/lib/afpi-lab/model';
import type { LabState, Tab } from '@/lib/afpi-lab/model';
import { load, maxSessionBytes, persist, readSession } from '@/lib/afpi-lab/storage';
import { download } from '@/lib/afpi-lab/export';
import { Analysis, Button, Cases, DemoSummary, Empty, Evidence, Field, HumanReview, Integrity, Panel, Provenance, Reports, StageDetails, Verification } from './panels';
import type { Context, Mutate } from './panels';
import { Experiments } from './experiments';
import { Accountability, TamperDemo } from './accountability';
import { StudyDashboard } from './study-dashboard';
import { WorkflowBlocked } from '@/lib/afpi-lab/controller';

const tabs = [
  ['Overview', LayoutDashboard], ['Research Cases', FlaskConical], ['Synthetic Evidence', Database], ['Integrity Verification', Fingerprint],
  ['Provenance', GitBranch], ['Analysis', ScanSearch], ['Independent Verification', ShieldCheck], ['Autonomy Engine', Activity],
  ['Human Review', Users], ['Reports', FileCheck2], ['Experiments', BookOpenCheck], ['Settings', Settings2],
] as const;

export default function LaboratoryDashboard() {
  const [state, setState] = useState<LabState | null>(null);
  const [tab, setTab] = useState<Tab>('Overview');
  useEffect(() => {
    const jump = () => { if (window.location.hash === '#experiments') setTab('Experiments'); };
    jump();
    window.addEventListener('hashchange', jump);
    return () => window.removeEventListener('hashchange', jump);
  }, []);
  const [caseId, selectCase] = useState('');
  const [artifactId, selectArtifact] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [running, runAutomatically] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const lock = useRef(false);
  const current = useRef<LabState | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function openWorkspace() {
      try {
        let existing = await load();
        if (cancelled) return;
        if (!existing) {
          if (!globalThis.crypto?.subtle) throw new Error('AFPI Lab needs Web Crypto on HTTPS or localhost.');
          const seeded = await initialState();
          if (cancelled) return;
          seeded.revision = 1;
          try { await persist(seeded, 0); existing = seeded; }
          catch (error) { existing = await load(); if (!existing) throw error; }
        }
        if (cancelled) return;
        current.current = existing;
        setState(existing);
        selectCase(existing.cases[0]?.id ?? '');
      } catch (error) {
        if (!cancelled) setError(error instanceof Error ? error.message : 'The browser could not open the local laboratory.');
      }
    }
    void openWorkspace();
    return () => { cancelled = true; };
  }, []);

  const mutate: Mutate = useCallback(async (operation, success) => {
    if (!current.current || lock.current) return false;
    lock.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const previous = current.current;
      const draft = structuredClone(previous);
      let blocked: WorkflowBlocked | undefined;
      try { await operation(draft); }
      catch (error) {
        if (!(error instanceof WorkflowBlocked)) throw error;
        blocked = error;
      }
      draft.revision = previous.revision + 1;
      await persist(draft, previous.revision);
      current.current = draft;
      setState(draft);
      if (blocked) throw blocked;
      if (success) setNotice(success);
      return true;
    } catch (error) {
      setError(error instanceof Error ? error.message : 'The laboratory operation failed.');
      runAutomatically(false);
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }, []);

  const researchCase = state?.cases.find(item => item.id === caseId) ?? state?.cases[0];
  const selectedId = researchCase?.id;
  const run = state && selectedId ? getRun(state, selectedId) : undefined;

  useEffect(() => {
    if (!running || busy || !selectedId || !run) return;
    if (!canAdvance(run)) {
      const frame = requestAnimationFrame(() => {
        runAutomatically(false);
        setNotice(run.stage === 7 ? 'Research report prepared.' : 'Workflow paused for prototype human review.');
      });
      return () => cancelAnimationFrame(frame);
    }
    // Yield to the browser between real committed stages so readers can inspect or pause.
    const frame = requestAnimationFrame(() => { void mutate(async draft => { await advance(draft, selectedId); }); });
    return () => cancelAnimationFrame(frame);
  }, [running, busy, selectedId, run, mutate]);

  function chooseCase(id: string) { runAutomatically(false); selectCase(id); selectArtifact(undefined); }
  function showArtifact(id: string) { selectArtifact(id); setTab('Synthetic Evidence'); }
  function showTab(name: Tab) { setTab(name); }

  if (!state) return <div className="lab3-root"><Panel title={error ? 'Local laboratory unavailable' : 'Opening local laboratory'}>{error ? <p className="warn" role="alert">{error}</p> : <p role="status">Opening IndexedDB and preparing the fictional demonstration cases…</p>}</Panel></div>;
  const context: Context = { state, researchCase, run, artifacts: state.artifacts.filter(item => item.caseId === selectedId), busy, mutate, go: showTab, selectCase: chooseCase, showArtifact, selectArtifact, artifactId };

  function start() {
    if (!run || !canAdvance(run)) return;
    setTab('Autonomy Engine');
    setNotice('The workflow will continue while its current conditions allow it.');
    runAutomatically(true);
  }
  const workflow = <Workflow key={selectedId} context={context} running={running} start={start} pause={() => { runAutomatically(false); setNotice('Paused after the current operation.'); }}/>;
  const panels = {
    Overview: <><Overview context={context}/>{workflow}</>,
    'Research Cases': <Cases {...context}/>,
    'Synthetic Evidence': <Evidence key={selectedId} {...context}/>,
    'Integrity Verification': <Integrity {...context}/>,
    Provenance: <><Provenance key={selectedId} {...context}/><TamperDemo/></>,
    Analysis: <Analysis {...context}/>,
    'Independent Verification': <Verification {...context}/>,
    'Autonomy Engine': <>{workflow}<Accountability {...context}/></>,
    'Human Review': <HumanReview {...context}/>,
    Reports: <Reports {...context}/>,
    Experiments: <><StudyDashboard {...context}/><Experiments key={selectedId} {...context}/></>,
    Settings: <LabSettings context={context} afterReplace={() => { runAutomatically(false); selectCase(''); selectArtifact(undefined); }}/>,
  };

  return <div className="lab3-root">
    <div className="lab3-topline"><span className="eyebrow"><FlaskConical size={16}/> AFPI LAB · EXPERIMENTAL PROTOTYPE</span><p>Browser-local data · Version {version}</p></div>
    <div className="lab3-shell">
      <aside className="lab3-sidebar"><nav aria-label="AFPI Lab navigation">{tabs.map(([name, Icon]) => <button key={name} type="button" aria-current={tab === name ? 'page' : undefined} onClick={() => showTab(name)}><Icon size={16} aria-hidden="true"/>{name}</button>)}</nav></aside>
      <div className="lab3-content" id={tab === 'Experiments' ? 'experiments' : undefined}>
        <div className="lab3-toolbar"><h2>{tab}</h2><Field label="Active case"><select className="phase-input" value={selectedId ?? ''} disabled={busy || !state.cases.length} onChange={event => chooseCase(event.target.value)}>
          {!state.cases.length && <option value="">No cases</option>}{state.cases.map(item => <option key={item.id} value={item.id}>{item.demo ? 'Case ' + item.demo + ' · ' : ''}{item.name}</option>)}
        </select></Field></div>
        {notice && <p className="notice lab3-notice" role="status">{notice}</p>}{error && <p className="notice warn" role="alert">{error}</p>}
        {panels[tab]}
      </div>
    </div>
  </div>;
}
function Overview({ context }: { context: Context }) {
  const { state } = context;
  const metrics = [
    ['Active research cases', state.cases.length], ['Registered synthetic artifacts', state.artifacts.length], ['Completed integrity checks', state.integrity.length],
    ['Pending verification operations', state.runs.reduce((total, run) => total + run.findings.filter(item => item.verification === 'Pending').length, 0)],
    ['Pending human review requests', state.runs.reduce((total, run) => total + pendingReferrals(run).length, 0)],
    ['Completed research reports', Object.values(state.reports).reduce((total, reports) => total + reports.length, 0)],
  ] as const;
  return <div className="lab3-metrics" aria-label="Local workspace metrics">{metrics.map(([label, value]) => <div className="panel" key={label}><strong>{value}</strong><span>{label}</span></div>)}</div>;
}
function Workflow({ context, running, start, pause }: { context: Context; running: boolean; start: () => void; pause: () => void }) {
  const { researchCase, run, state, busy, mutate, go } = context;
  const [inspect, setInspect] = useState<number | null>(null);
  const latest = run?.stage ?? -1;
  const currentStage = inspect ?? Math.max(latest, 0);
  const awaiting = run?.stage === 6 && pendingReferrals(run).length > 0;
  return <Panel title="Research execution workflow">
    {!run ? <Empty>Register synthetic evidence before starting the workflow.</Empty> : <>
      <div className="lab3-track"><ol aria-label="Workflow stages">{stages.map((stage, index) => <li key={stage} data-state={index < latest ? 'complete' : index === latest ? 'current' : 'pending'}>
        <button type="button" aria-pressed={currentStage === index} aria-current={index === latest ? 'step' : undefined} onClick={() => setInspect(index)}><span>{index + 1}</span>{stage}</button>
        {index < stages.length - 1 && <svg className={running && busy && index === latest ? 'lab3-wire-active' : ''} width="20" height="12" viewBox="0 0 20 12" aria-hidden="true"><path d="M1 6h17m-5-4 5 4-5 4"/></svg>}
      </li>)}</ol></div>
      <StageDetails state={state} researchCase={researchCase} run={run} stage={currentStage}/>
      <div className="button-row">
        <Button primary disabled={busy || running || !canAdvance(run)} onClick={() => { setInspect(null); start(); }}>{run.stage === 0 ? 'Start Demonstration' : 'Continue Workflow'}</Button>
        <Button disabled={!running} onClick={pause}>Pause After Current Operation</Button>
        <Button disabled={busy || running || !canAdvance(run)} onClick={() => {
          if (!researchCase) return;
          setInspect(null);
          void mutate(async draft => { await advance(draft, researchCase.id); }, 'Workflow operation recorded.');
        }}>Run Next Operation</Button>
        <Button disabled={busy || running} onClick={() => { if (researchCase && window.confirm('Start a fresh workflow for this case? The provenance ledger and prepared reports will be retained.')) { setInspect(null); void mutate(draft => resetRun(draft, researchCase.id), 'Workflow reset.'); } }}>Reset Experiment Workflow</Button>
        {awaiting && <Button primary onClick={() => go('Human Review')}>Open Human Review</Button>}
        {latest === 7 && <Button primary onClick={() => go('Reports')}>Open Research Report</Button>}
      </div>
      {awaiting && <p className="warn">The workflow is waiting on {pendingReferrals(run).length} research review decisions.</p>}
    </>}
  </Panel>;
}
function LabSettings({ context, afterReplace }: { context: Context; afterReplace: () => void }) {
  const { state, researchCase, busy, mutate } = context;
  return <>
    <Panel title="Research session storage">
      <p>IndexedDB stores the registered bytes separately from derived records on this browser profile. Session files include the originals, and import replaces the open workspace after checks and confirmation.</p>
      <div className="button-row"><Button onClick={() => download('AFPI-Lab-Session.json', JSON.stringify({ type: 'afpi-lab-session', workspace: state }, null, 2), 'application/json')}>Export Research Session</Button>
      <Button disabled={busy} onClick={() => void mutate(restoreDemos, 'Missing synthetic examples restored.')}>Restore Synthetic Examples</Button></div>
      <Field label="Import a previously exported session"><input className="phase-input" type="file" accept=".json,application/json" disabled={busy} onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (!file || !window.confirm('Replace this browser’s AFPI workspace with the selected session? Export the current session first if you need to retain it.')) return;
        void mutate(async draft => {
          if (file.size > maxSessionBytes) throw new Error('Session import limit is 32 MiB.');
          const incoming = await readSession(JSON.parse(await file.text()));
          Object.assign(draft, incoming);
        }, 'Session archive validated and imported.').then(ok => { if (ok) afterReplace(); });
      }}/></Field>
      <DemoSummary/>
      <div className="button-row"><Button disabled={busy || !researchCase} onClick={() => {
        if (!researchCase || !window.confirm('Delete this research case and its locally stored original bytes, findings, and reports?')) return;
        void mutate(draft => deleteCase(draft, researchCase.id), 'Research case deleted.').then(ok => { if (ok) afterReplace(); });
      }}>Delete Active Case</Button><Button disabled={busy} onClick={() => {
        if (!window.confirm('Reset this browser’s entire laboratory workspace?')) return;
        void mutate(draft => { Object.assign(draft, empty()); }, 'Local laboratory reset.').then(ok => { if (ok) afterReplace(); });
      }}>Reset Laboratory</Button></div>
    </Panel>
    <Panel title="AFPI Lab — Experimental Prototype">
      <p><CircleHelp size={16} aria-hidden="true"/> Version {version} · Educational and scientific prototype limited to authorized synthetic data.</p>
      <p>Research framework proposed by <strong>Parth Jitendra Angare</strong><br/>Department of Artificial Intelligence and Machine Learning<br/>Thakur College of Engineering and Technology</p>
      <p>The rules compare small structured or plain-text fixtures. The browser-local provenance chain has no external trust anchor. Input authorization is declared by the researcher. Rule outputs and prototype approvals require independent scientific evaluation before any operational use.</p>
    </Panel>
  </>;
}

