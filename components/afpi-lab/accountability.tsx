'use client';

import { useState } from 'react';
import { fieldsRecorded, requiredProvenanceFields, syntheticChain, validateChain } from '@/lib/afpi-lab/provenance';
import { defaultWeights, ratio, reliabilityIndex } from '@/lib/afpi-lab/reliability';
import { independence } from '@/lib/afpi-lab/verification';
import { Button, Empty, Panel } from './panels';
import type { Context } from './panels';
import type { Operation } from '@/lib/afpi-lab/model';

const display = (number: number | null) => number === null ? 'N/A' : number.toFixed(2);
const percent = (number: number | null) => number === null ? 'N/A' : (100 * number).toFixed(1) + '%';

export function Accountability({ state, researchCase, run }: Context) {
  const events = researchCase ? state.journal[researchCase.id] ?? [] : [];
  const latest = events.findLast(entry => !!entry.decision);
  const decision = latest?.decision;
  if (!decision) return <Panel title="Decision accountability"><Empty>Run an operation to record its governance checks and autonomy decision.</Empty></Panel>;
  const candidates = run?.findings ?? [];
  const checks = new Map((run?.checks ?? []).map(item => [item.findingId, item]));
  const quality = candidates.filter(item => checks.get(item.id)?.outcome === 'VERIFIED' || checks.get(item.id)?.result === 'Verified').length;
  const coverage = candidates.filter(item => {
    const check = checks.get(item.id);
    return check && (!check.outcome || check.outcome === 'VERIFIED' || check.outcome === 'REJECTED');
  }).length;
  const measures = {
    provenance: ratio(events.reduce((sum, item) => sum + fieldsRecorded(item), 0), events.length * requiredProvenanceFields.length),
    reproducibility: null,
    explanation: ratio(candidates.reduce((total, item) => total + [item.id, item.artifactId, item.support.length, item.method, item.description, item.limitations].filter(Boolean).length, 0), candidates.length * 6),
    verification: checks.size ? ratio(quality, candidates.length) : null,
    confidence: null,
  };
  const result = reliabilityIndex(measures, defaultWeights, decision.governance);
  return <>
    <Panel title="Recorded autonomy decision">
      <p><strong>{decision.outcome}</strong> · {latest?.at} · {decision.version}</p><p>{decision.explanation}</p>
      <div className="lab3-table"><table><caption>Mandatory governance checks at the recorded decision</caption><thead><tr><th scope="col">Gate</th><th scope="col">Result</th><th scope="col">Reason</th></tr></thead><tbody>
        {decision.governance.gates.map(gate => <tr key={gate.name}><th scope="row">{gate.name}</th><td className={gate.pass ? 'pass' : 'warn'}>{gate.pass ? 'Pass' : 'Blocked'}</td><td>{gate.reason}</td></tr>)}
      </tbody></table></div>
      <details><summary>Decision inputs, thresholds, and policy version</summary><pre>{JSON.stringify({ ...decision.inputs, thresholds: decision.thresholds, governance: decision.governanceVersion, controller: decision.version }, null, 2)}</pre></details>
      <p>{independence}</p>
    </Panel>
    <Panel title="Forensic Reliability Index">
      <p>Current recorded proxies, using the latest saved gate result. The manuscript formula uses equal weights for this display: S = Σ(wᵢ × zᵢ), G = I × A × M, and FRI = 100 × G × S. M combines operation support, provenance, and procedure.</p>
      <dl className="lab3-components">
        <div><dt>Provenance completeness</dt><dd>{percent(measures.provenance)} · populated required fields / required fields in the case ledger</dd></div>
        <div><dt>Reproducibility</dt><dd>N/A in single workflow · measured in repeated ablations</dd></div>
        <div><dt>Explanation adequacy</dt><dd>{percent(measures.explanation)} · completed six-field explanation checklist</dd></div>
        <div><dt>Verification quality</dt><dd>{percent(measures.verification)} · verified / candidate findings; supported coverage {checks.size ? percent(ratio(coverage, candidates.length)) : 'N/A'}</dd></div>
        <div><dt>Calibrated confidence</dt><dd>N/A · no empirically calibrated predictive model</dd></div>
        <div><dt>Mandatory gate G</dt><dd>{result.G} · I = {result.I}, A = {result.A}, M = {result.M}</dd></div>
        <div><dt>Manuscript FRI</dt><dd>{display(result.fri)}</dd></div>
        <div><dt>Illustrative prototype variant</dt><dd>{display(result.illustrative)} · renormalizes across available components; excluded: {result.excluded.join(', ') || 'none'}</dd></div>
      </dl>
    </Panel>
  </>;
}
export function TamperDemo() {
  const [saved, setSaved] = useState<Operation[]>([]);
  const [observed, setObserved] = useState<Operation[]>([]);
  const [changed, setChanged] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function start() {
    setBusy(true);
    try {
      const chain = await syntheticChain();
      setSaved(chain); setObserved(structuredClone(chain)); setChanged(false);
      const check = await validateChain(chain, { expectedHead: chain.at(-1)?.digest, requireNewFields: true });
      setMessage(check.count + ' of ' + check.total + ' original synthetic links validated.');
    } catch { setMessage('Unable to create the synthetic chain in this browser.'); }
    finally { setBusy(false); }
  }
  async function alter(remove: boolean) {
    setBusy(true);
    try {
      const copy = structuredClone(saved);
      if (remove) copy.splice(1, 1);
      else copy[1].detail = 'Modified fictional source description.';
      setObserved(copy); setChanged(true);
      const check = await validateChain(copy, { expectedHead: saved.at(-1)?.digest, requireNewFields: true });
      setMessage('First failing check: position ' + check.firstInvalid + '. ' + check.reason + ' Later records cannot be trusted through this chain.');
    } catch { setMessage('Unable to validate the synthetic copy.'); }
    finally { setBusy(false); }
  }
  return <Panel title="Synthetic provenance alteration">
    <p>The exercise compares an altered copy against a held reference head. Browser-local storage is neither tamper-proof nor independently secured; a party controlling both the ledger and reference could rewrite them.</p>
    <div className="button-row"><Button primary disabled={busy} onClick={() => void start()}>{saved.length ? 'Reset Synthetic Chain' : 'Create Synthetic Chain'}</Button><Button disabled={!saved.length || busy} onClick={() => void alter(false)}>Alter Record Two</Button><Button disabled={!saved.length || busy} onClick={() => void alter(true)}>Remove Record Two</Button></div>
    <p role="status">{message}</p>
    {observed.length > 0 && <ol>{observed.map(item => <li key={item.recordId}>{item.seq} · {item.label} · {changed && item.seq > 1 ? 'Untrusted after alteration' : 'Verified'}<br/><code>{item.digest}</code></li>)}</ol>}
  </Panel>;
}

