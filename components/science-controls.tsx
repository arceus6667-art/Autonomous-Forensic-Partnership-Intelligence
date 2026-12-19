'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import { adaptiveDecision, bayes, components, entropy, gateNames, illustrativeQuality, recordChain, reliability, riskLimit, sha256, uncertaintyLimit } from '@/lib/science';
import type { InvestigativeState } from '@/lib/science';

const pct = (value: number) => (value * 100).toFixed(1) + '%';
const digits = (value: number) => value.toFixed(3);
const sample = 'AFPI synthetic reference: Evidence inventory A.';
const initialGates = [true, true, true];
const syntheticRecords = [
  { sequence: 1, event: 'Authorized intake', evidence: 'Synthetic object A' },
  { sequence: 2, event: 'Working copy recorded', evidence: 'Synthetic object A, copy 1' },
  { sequence: 3, event: 'Verification checklist completed', evidence: 'Synthetic checklist B' },
];

function Range({ label, value, change, disabled = false }: { label: string; value: number; change: (value: number) => void; disabled?: boolean }) {
  return <label className="phase-range"><span>{label}</span><input type="range" min="0" max="1" step=".01" value={value} disabled={disabled} onChange={event => change(Number(event.target.value))}/><output>{value.toFixed(2)}</output></label>;
}

function Bars({ title, bars }: { title: string; bars: { label: string; value: number }[] }) {
  return <figure className="science-bars"><figcaption>{title}</figcaption><ul>{bars.map(({ label, value }) => <li key={label}><span>{label}</span><div aria-hidden="true"><i style={{ width: pct(value) }}/></div><strong>{pct(value)}</strong></li>)}</ul></figure>;
}

function Demo({ children }: { children: ReactNode }) {
  return <div className="science-demo panel">{children}</div>;
}
function Gates({ values, setValues }: { values: readonly boolean[]; setValues: (values: boolean[]) => void }) {
  return <fieldset className="science-gates"><legend>Mandatory gates</legend>{gateNames.map((label, index) => <label key={label}><input type="checkbox" checked={values[index]} onChange={event => setValues(values.map((value, i) => i === index ? event.target.checked : value))}/>{label}</label>)}</fieldset>;
}

export function IntegrityCalculator() {
  const [reference, setReference] = useState(sample);
  const [candidate, setCandidate] = useState(sample);
  const [result, setResult] = useState<{ reference: string; candidate: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const update = (setter: (value: string) => void, value: string) => { setter(value); setResult(undefined); setError(''); };
  async function compare() {
    setBusy(true);
    setError('');
    try {
      const [a, b] = await Promise.all([sha256(reference), sha256(candidate)]);
      setResult({ reference: a, candidate: b });
    } catch { setError('SHA-256 requires a secure context such as HTTPS or localhost.'); }
    finally { setBusy(false); }
  }
  return <Demo><div className="phase-fields"><label>Reference text<textarea className="phase-input" value={reference} maxLength={4000} disabled={busy} onChange={event => update(setReference, event.target.value)}/></label><label>Current text<textarea className="phase-input" value={candidate} maxLength={4000} disabled={busy} onChange={event => update(setCandidate, event.target.value)}/></label></div>
    <button type="button" className="button primary" disabled={busy} onClick={compare}>Compare SHA-256</button>
    <div role="status">{error && <p className="warn">{error}</p>}{result && <div className="hash-result"><strong className={result.reference === result.candidate ? 'pass' : 'warn'}>{result.reference === result.candidate ? 'I(E) = 1 · Digests match' : 'I(E) = 0 · Digests differ'}</strong><dl><dt>Reference SHA-256</dt><dd>{result.reference}</dd><dt>Current SHA-256</dt><dd>{result.candidate}</dd></dl></div>}</div>
  </Demo>;
}

export function ProvenanceCalculator() {
  const [eventText, setEventText] = useState(syntheticRecords[1].event);
  const [result, setResult] = useState<{ protectedDigest: string; observedDigest: string; matches: boolean }[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  function update(value: string) { setEventText(value); setResult(undefined); setError(''); }
  async function verify() {
    setBusy(true);
    setError('');
    try {
      const modified = syntheticRecords.map((record, i) => i === 1 ? { ...record, event: eventText } : record);
      const [baseline, observed] = await Promise.all([recordChain(syntheticRecords), recordChain(modified)]);
      setResult(baseline.map((record, index) => ({ protectedDigest: record.digest, observedDigest: observed[index].digest, matches: record.digest === observed[index].digest })));
    } catch { setError('Chain verification requires HTTPS or localhost.'); }
    finally { setBusy(false); }
  }
  const failure = result?.findIndex(record => !record.matches) ?? -1;
  return <Demo>
    <ol className="provenance-chain" aria-label="Linked records">{syntheticRecords.map((record, index) => <li key={record.sequence} data-result={result ? (result[index].matches ? 'match' : 'changed') : 'pending'}><span className="mono">RECORD {record.sequence}</span><strong>{index === 1 ? eventText || '(empty event)' : record.event}</strong>{result && <small>{result[index].matches ? 'Digest matches' : 'Digest changed'}</small>}{index < 2 && <ArrowRight size={14} className="chain-arrow" aria-hidden="true"/>}</li>)}</ol>
    <label className="phase-label">Edit record 2<input className="phase-input" maxLength={240} value={eventText} disabled={busy} onChange={event => update(event.target.value)}/></label>
    <div className="button-row"><button type="button" className="button primary" disabled={busy} onClick={verify}>Verify Against Baseline</button><button type="button" className="button secondary" disabled={busy} onClick={() => update(syntheticRecords[1].event)}>Reset Record</button></div>
    <div role="status">{error && <p className="warn">{error}</p>}{result && <p className={failure >= 0 ? 'warn' : 'pass'}>{failure >= 0 ? 'Verification failed at record ' + (failure + 1) + '. Its digest and downstream digests changed.' : 'All record digests match the demonstration baseline.'}</p>}</div>
    {result && <details><summary>Inspect full record digests</summary>{result.map((record, index) => <dl className="hash-result" key={index}><dt>Record {index + 1} reference</dt><dd>{record.protectedDigest}</dd><dt>Record {index + 1} observed</dt><dd>{record.observedDigest}</dd></dl>)}</details>}
  </Demo>;
}

export function BayesianCalculator() {
  const [prior, setPrior] = useState(.5);
  const [likeA, setA] = useState(.8);
  const [likeB, setB] = useState(.2);
  const posterior = bayes(prior, likeA, likeB);
  return <Demo>
    <p>Hypotheses A and B represent two synthetic sources for a test signal.</p>
    <Range label="Prior probability of A" value={prior} change={setPrior}/>
    <Range label="Signal likelihood if A" value={likeA} change={setA}/>
    <Range label="Signal likelihood if B" value={likeB} change={setB}/>
    <p role="status">{posterior === null ? 'Posterior undefined because the signal has zero marginal probability.' : 'Posterior for source A: ' + pct(posterior)}</p>
    {posterior !== null && <Bars title="Posterior distribution · synthetic hypotheses" bars={[{ label: 'Source A', value: posterior }, { label: 'Source B', value: 1 - posterior }]}/>}
  </Demo>;
}

export function EntropyCalculator() {
  const [raw, setRaw] = useState([.7, .2, .1]);
  const result = entropy(raw);
  const labels = ['Class A', 'Class B', 'Class C'];
  return <Demo>
    {labels.map((label, index) => <Range key={label} label={label + ' relative weight'} value={raw[index]} change={value => setRaw(previous => previous.map((item, i) => i === index ? value : item))}/>)}
    <p role="status">{result ? 'Normalized entropy: ' + digits(result.uncertainty) + ' of 1.' : 'Set at least one positive weight to obtain a probability distribution.'}</p>
    {result && <><Bars title="Normalized predictive distribution · synthetic classes" bars={result.probabilities.map((value, index) => ({ label: labels[index], value }))}/><Bars title="Normalized predictive entropy" bars={[{ label: 'Dispersion', value: result.uncertainty }]}/><p>{result.uncertainty > .9 ? 'Probability is spread relatively evenly across classes.' : result.uncertainty < .3 ? 'Probability is concentrated in a small part of the distribution.' : 'The distribution shows an intermediate level of dispersion.'}</p></>}
  </Demo>;
}

export function ReliabilityCalculator() {
  const [quality, setQuality] = useState(illustrativeQuality);
  const [raw, setRaw] = useState([1, 1, 1, 1, 1]);
  const [gates, setGates] = useState(initialGates);
  const result = reliability(quality, raw, gates);
  return <Demo><div className="fri-controls"><div><h3>Quality inputs</h3>{components.map((label, i) => <Range key={label} label={label} value={quality[i]} change={value => setQuality(previous => previous.map((item, index) => index === i ? value : item))}/>)}</div>
    <div><h3>Relative weights</h3>{components.map((label, i) => <Range key={label} label={label} value={raw[i]} change={value => setRaw(previous => previous.map((item, index) => index === i ? value : item))}/>)}</div></div>
    <Gates values={gates} setValues={setGates}/>
    <div role="status">{result && <p><strong>FRI {result.fri.toFixed(1)} / 100</strong> · Quality score S = {digits(result.score)}</p>}
      {gates.some(gate => !gate) && <p className="warn"><ShieldAlert size={16}/> Autonomous continuation blocked. Failed gates: {gateNames.filter((_, i) => !gates[i]).join(', ')}.</p>}
      {!result && <p>Set at least one positive weight to calculate the index.</p>}
    </div>
    {result && <><p>Normalized weights: {result.weights.map(pct).join(' · ')}. Underlying weights sum to one.</p><Bars title="Hypothetical quality contributions before gating" bars={result.contributions.map((value, index) => ({ label: components[index], value }))}/></>}
  </Demo>;
}

const levels = [.1, .3, .5, .7, .9];
const initialState: InvestigativeState = { gates: initialGates, risk: .2, uncertainty: .2, verified: true, retries: 1 };

export function DecisionCalculator() {
  const [state, setState] = useState(initialState);
  const outcome = adaptiveDecision(state);
  function update(update: Partial<InvestigativeState>) { setState(previous => ({ ...previous, ...update })); }
  const stages = [
    ['Mandatory gates', state.gates.every(Boolean) ? 'Pass' : 'Failed · stop'],
    ['Risk', state.risk === null ? 'Unknown' : state.risk > riskLimit ? 'Above threshold' : 'Within threshold'],
    ['Verification', state.verified ? 'Passed' : state.retries ? 'Attempt available' : 'Budget exhausted'],
    ['Uncertainty', state.uncertainty === null ? 'Unknown' : state.uncertainty > uncertaintyLimit ? 'Above threshold' : 'Within threshold'],
  ];
  const activeStage = outcome.choice === 'Stop' ? 0 : state.risk === null || state.risk > riskLimit ? 1 : !state.verified ? 2 : 3;
  return <Demo>
    <Gates values={state.gates} setValues={gates => update({ gates })}/>
    <div className="phase-fields">
      <div><Range label="Operational risk" value={state.risk ?? 0} disabled={state.risk === null} change={risk => update({ risk })}/><label className="phase-checkbox"><input type="checkbox" checked={state.risk === null} onChange={event => update({ risk: event.target.checked ? null : .2 })}/> Risk unknown</label></div>
      <div><Range label="Predictive uncertainty" value={state.uncertainty ?? 0} disabled={state.uncertainty === null} change={uncertainty => update({ uncertainty })}/><label className="phase-checkbox"><input type="checkbox" checked={state.uncertainty === null} onChange={event => update({ uncertainty: event.target.checked ? null : .2 })}/> Uncertainty unknown</label></div>
    </div>
    <label className="phase-checkbox"><input type="checkbox" checked={state.verified} onChange={event => update({ verified: event.target.checked })}/> Independent verification passed</label>
    <label className="phase-label">Remaining verification attempts<select className="phase-input" value={state.retries} onChange={event => update({ retries: Number(event.target.value) })}><option value={0}>0</option><option value={1}>1</option><option value={2}>2</option></select></label>
    <div role="status" className="decision-output"><strong>{outcome.choice}</strong><p>{outcome.reason}</p></div>
    <ol className="decision-workflow" aria-label="Verification and decision workflow">{stages.map(([title, description], i) => <li key={title} data-inactive={i > activeStage}><CheckCircle2 size={15} aria-hidden="true"/><span>{title}<small>{i > activeStage ? 'Not reached' : description}</small></span></li>)}</ol>
    <div className="decision-table"><table><caption>Hypothetical expected loss · lower is preferable among allowed actions</caption><thead><tr><th scope="col">Action</th><th scope="col">Allowed</th><th scope="col">Loss</th></tr></thead><tbody>{outcome.actions.map(action => <tr key={action}><th scope="row">{action}</th><td>{outcome.allowed.includes(action) ? 'Yes' : 'No'}</td><td>{outcome.allowed.includes(action) ? digits(outcome.losses[action]) : '—'}</td></tr>)}</tbody></table></div>
    <figure className="boundary-chart"><figcaption>Illustrative decision boundaries · select a cell to test its state</figcaption><div className="decision-table"><table aria-label="Decision boundaries by risk and uncertainty"><thead><tr><th scope="col">Risk / uncertainty</th>{levels.map(value => <th scope="col" key={value}>{value.toFixed(1)}</th>)}</tr></thead>
      <tbody>{levels.map(risk => <tr key={risk}><th scope="row">{risk.toFixed(1)}</th>{levels.map(uncertainty => {
        const action = adaptiveDecision({ ...state, risk, uncertainty }).choice;
        const active = state.risk === risk && state.uncertainty === uncertainty;
        return <td key={uncertainty}><button type="button" className={'map-action action-' + action.toLowerCase()} aria-pressed={active} aria-label={action + ' at risk ' + risk + ' and uncertainty ' + uncertainty} onClick={() => update({ risk, uncertainty })}>{action}</button></td>;
      })}</tr>)}</tbody></table></div></figure>
  </Demo>;
}

