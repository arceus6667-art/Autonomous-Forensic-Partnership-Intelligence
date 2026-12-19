import { baseline } from './analysis.ts';
import { generate } from './data.ts';
import { getArtifact, registerEvidence, evidenceInput, verifiedInput } from './evidence.ts';
import { verifyIntegrity, integrityVersion } from './integrity.ts';
import { appendOperation, validateChain } from './provenance.ts';
import { decide, workflowOperations, WorkflowBlocked } from './controller.ts';
import type { DecisionInputs } from './controller.ts';
import { verifyCandidate, displayOutcome, verificationVersion as verifier } from './verification.ts';
import { recordReview, reviewVersion } from './review.ts';
import { makeReport } from './report.ts';
import { runComparison } from './experiments.ts';
import { demoNames, empty, initialConfig, pendingReferrals, policy } from './model.ts';
import type { Config, Experiment, LabState, ResearchCase, Review, Run } from './model.ts';
import type { OperationInput } from './provenance.ts';

export const now = () => new Date().toISOString();
const id = (prefix: string) => prefix + '-' + crypto.randomUUID();
const utf8 = new TextEncoder();
export { getArtifact };
export const inspectChain = validateChain;
export async function log(state: LabState, caseId: string, label: string, detail: string, artifactIds: string[] = [], extra: Partial<Pick<OperationInput, 'methodVersion' | 'operationType' | 'actorId' | 'decision'>> = {}) {
  return appendOperation(state.journal[caseId] ??= [], { caseId, label, detail, artifactIds, ...extra });
}
export function getCase(state: LabState, caseId: string) {
  const researchCase = state.cases.find(item => item.id === caseId);
  if (!researchCase) throw new Error('Select a research case.');
  return researchCase;
}
export function getRun(state: LabState, caseId: string) {
  return state.runs.find(item => item.caseId === caseId);
}
export async function createCase(state: LabState, fields: Omit<ResearchCase, 'id' | 'created'>) {
  if (state.cases.length >= 40) throw new Error('This workspace supports up to 40 cases.');
  if (!fields.name.trim() || !fields.objective.trim()) throw new Error('Enter a case name and research objective.');
  const researchCase = { ...fields, id: id('CASE'), created: now() };
  state.cases.push(researchCase);
  await log(state, researchCase.id, 'Case created', fields.authorized ? 'Synthetic research authorization declared.' : 'Authorization declaration pending.');
  return researchCase;
}
export async function authorize(state: LabState, caseId: string) {
  const researchCase = getCase(state, caseId);
  if (researchCase.authorized) return;
  researchCase.authorized = true;
  await log(state, caseId, 'Authorization declared', policy + ': researcher declared authorized synthetic non-sensitive use.');
}
export async function register(state: LabState, caseId: string, fileName: string, bytes: Uint8Array<ArrayBuffer>, source: string, config?: Config) {
  const artifact = await registerEvidence(state, { caseId, authorized: getCase(state, caseId).authorized, fileName, bytes, source, config });
  const existing = getRun(state, caseId);
  if (!existing) addRun(state, caseId, [artifact.id]);
  else if (existing.stage === 0) existing.artifactIds.push(artifact.id);
  await log(state, caseId, 'Registered', fileName + ' · ' + artifact.digest + ' · ' + source.trim(), [artifact.id], { methodVersion: 'EvidenceRegistry 1.1.0' });
  return artifact;
}
export async function registerGenerated(state: LabState, caseId: string, config: Config) {
  const fixture = generate(config);
  return register(state, caseId, 'afpi-' + config.type + '-' + config.seed + '.json', utf8.encode(JSON.stringify(fixture.rows)), 'Deterministic AFPI synthetic generator', config);
}
export async function restoreDemos(state: LabState) {
  for (const [index, [demo, name, objective]] of demoNames.entries()) {
    if (state.cases.some(item => item.demo === demo)) continue;
    const generated = await createCase(state, { name, objective, description: 'Fictional AFPI demonstration case.', dataset: 'Built-in demonstration ' + demo, authorized: true, notes: '', escalates: demo === 'D', demo });
    const config: Config = { ...initialConfig, seed: initialConfig.seed + index, type: (['file', 'application', 'document', 'verification'] as const)[index] };
    await registerGenerated(state, generated.id, config);
  }
}
function addRun(state: LabState, caseId: string, artifactIds: string[]) {
  const run: Run = { caseId, stage: 0, artifactIds, findings: [], summaries: [], checks: [], reviews: [], referrals: [] };
  state.runs.push(run);
  return run;
}
export async function resetRun(state: LabState, caseId: string) {
  getCase(state, caseId);
  const artifacts = state.artifacts.filter(item => item.caseId === caseId).map(item => item.id);
  state.runs = state.runs.filter(run => run.caseId !== caseId);
  if (artifacts.length) addRun(state, caseId, artifacts);
  const chain = state.journal[caseId] ?? [];
  if ((await validateChain(chain, { caseId })).valid) for (const artifactId of artifacts) {
    const legacy = chain.some(entry => entry.schema === undefined && entry.label === 'Registered' && entry.artifactIds.includes(artifactId));
    const current = chain.some(entry => entry.schema === 2 && ['Registered', 'Registry reference rechecked'].includes(entry.label) && entry.artifactIds.includes(artifactId));
    if (legacy && !current) {
      const check = await checkIntegrity(state, artifactId);
      if (check.match) await log(state, caseId, 'Registry reference rechecked', 'Legacy artifact bytes matched their stored reference during this recheck. Earlier ledger entries retain their original metadata.', [artifactId], { methodVersion: integrityVersion });
    }
  }
  await log(state, caseId, 'Workflow reset', 'Started a fresh workflow using the registered artifacts. Historical ledger and saved reports retained.', artifacts);
}
export async function checkIntegrity(state: LabState, artifactId: string, comparison: 'registered' | 'changed-copy' = 'registered') {
  const artifact = getArtifact(state, artifactId);
  const result = await verifyIntegrity({ artifactId, referenceHash: artifact.digest, original: state.originals[artifactId], comparison });
  state.integrity.push(result);
  await log(state, artifact.caseId, 'Integrity Checked', comparison + ' · ' + result.result + ' · reference ' + artifact.digest + ' · ' + (result.calculatedHash ?? result.error), [artifactId], { methodVersion: integrityVersion });
  return result;
}
async function gateOperation(state: LabState, researchCase: ResearchCase, operation: string, artifactIds: string[], requirements: {
  procedural: boolean; humanApprovalRequired?: boolean; requiredVerificationMissing?: boolean; uncertaintyRequired?: boolean;
}) {
  const caseId = researchCase.id;
  const chain = state.journal[caseId] ?? [];
  const provenance = await validateChain(chain, { caseId });
  const registered = artifactIds.every(id => chain.some(record => record.schema === 2 &&
    ['Registered', 'Registry reference rechecked'].includes(record.label) && record.artifactIds.includes(id)));
  const diagnostic = operation === 'integrity-check';
  const current = diagnostic ? [] : await Promise.all(artifactIds.map(artifactId => {
    const artifact = getArtifact(state, artifactId);
    return verifyIntegrity({ artifactId, referenceHash: artifact.digest, original: state.originals[artifactId] });
  }));
  const failures = current.filter(item => !item.match);
  const inputs: DecisionInputs = {
    governance: {
      operation, authorized: researchCase.authorized, integrity: !failures.length,
      integrityReason: diagnostic ? 'Diagnostic operation; integrity is evaluated by this step.' :
        failures.length ? 'Authorization and autonomous continuation blocked by integrity: ' + failures.map(item => item.artifactId + ' ' + (item.error ?? 'reference mismatch')).join('; ') : undefined,
      provenance: provenance.valid && registered,
      provenanceReason: !provenance.valid ? provenance.reason : registered ? undefined : 'A complete artifact registration record is missing. For a legacy case, reset the workflow to recheck its registered bytes and record a current attestation.',
      procedural: artifactIds.length > 0 && requirements.procedural,
      proceduralReason: requirements.procedural ? undefined : 'Required workflow records or review steps for ' + operation + ' are missing.',
    },
    humanApprovalRequired: requirements.humanApprovalRequired ?? false,
    requiredVerificationMissing: requirements.requiredVerificationMissing ?? false,
    uncertaintyRequired: requirements.uncertaintyRequired ?? false,
    uncertainty: null, risk: null, ...(current.length ? { integrityEvidence: current } : {}),
  };
  const decision = decide(inputs);
  await log(state, caseId, 'Autonomy decision', decision.outcome + ' · ' + decision.explanation, artifactIds, { operationType: operation, methodVersion: decision.version, decision });
  return decision;
}
export const canAdvance = (run: Run) => run.stage < 7 && !(run.stage === 6 && pendingReferrals(run).length);
export async function advance(state: LabState, caseId: string) {
  const researchCase = getCase(state, caseId);
  const run = getRun(state, caseId);
  if (!run || !canAdvance(run)) throw new Error('The workflow is waiting for review or already complete.');
  const next = run.stage + 1;
  const operation = workflowOperations[next - 1];
  const chain = state.journal[caseId] ?? [];
  const covered = (label: string) => run.artifactIds.every(artifactId => chain.some(record => record.label === label && record.artifactIds.includes(artifactId)));
  const stepControls = [
    true, covered('Integrity Checked'), covered('Authorized'), run.summaries.length === run.artifactIds.length,
    covered('Verification Pending'), covered('Verified or Rejected'), covered('Human Review Required') && !pendingReferrals(run).length,
  ];
  const decision = await gateOperation(state, researchCase, operation, run.artifactIds, {
    procedural: stepControls[next - 1],
    humanApprovalRequired: next === 6 && run.findings.some(item => item.verification !== 'Verified'),
    requiredVerificationMissing: next === 7 && run.findings.some(item => item.verification === 'Pending'),
    uncertaintyRequired: next === 6 && researchCase.escalates && run.findings.length > 0,
  });
  if (decision.outcome !== 'EXECUTE' && !(next === 6 && decision.outcome === 'ESCALATE')) throw new WorkflowBlocked(decision);
  if (next === 1) {
    for (const artifactId of run.artifactIds) await checkIntegrity(state, artifactId);
  } else if (next === 2) {
    await log(state, caseId, 'Authorized', policy + ': scope declaration and original integrity checks passed.', run.artifactIds);
  } else if (next === 3) {
    for (const artifactId of run.artifactIds) {
      const artifact = getArtifact(state, artifactId);
      const result = baseline.classify(await verifiedInput(state, artifact), artifact);
      run.findings.push(...result.findings);
      run.summaries.push(result.summary);
    }
    await log(state, caseId, 'Analyzed', baseline.version + ' produced ' + run.findings.length + ' candidate findings.', run.artifactIds);
  } else if (next === 4) {
    const waiting = run.findings.filter(item => item.verification === 'Pending').length;
    await log(state, caseId, 'Verification Pending', waiting + ' candidate findings queued for record-level comparison.', run.artifactIds);
  } else if (next === 5) {
    const pending = run.findings.filter(item => item.verification === 'Pending');
    for (const artifactId of new Set(pending.map(item => item.artifactId))) {
      const artifact = getArtifact(state, artifactId);
      const dataset = await verifiedInput(state, artifact);
      for (const finding of pending.filter(item => item.artifactId === artifactId)) {
        const check = verifyCandidate(finding, { artifactId, dataset });
        finding.verification = displayOutcome[check.outcome];
        run.checks.push({ ...check, result: finding.verification, findingId: finding.id, at: now() });
      }
    }
    await log(state, caseId, 'Verified or Rejected', verifier + ' processed ' + pending.length + ' candidate findings.', run.artifactIds);
  } else if (next === 6) {
    const referred = run.findings.filter(item => researchCase.escalates || item.verification !== 'Verified').map(item => item.id);
    run.referrals = [...new Set([...run.referrals, ...referred])];
    await log(state, caseId, 'Human Review Required', run.referrals.length ? run.referrals.length + ' findings referred under ' + policy + '.' : 'No referrals under the selected synthetic policy.', run.artifactIds);
  } else {
    await log(state, caseId, 'Report Prepared', 'Research report snapshot created after workflow review.', run.artifactIds);
    (state.reports[caseId] ??= []).push(makeReport(state, researchCase, run));
  }
  run.stage = next;
  return run;
}
export async function review(state: LabState, caseId: string, findingId: string, decision: Review['decision'], note: string) {
  const researchCase = getCase(state, caseId);
  const run = getRun(state, caseId);
  const requested = run?.findings.find(item => item.id === findingId);
  const scope = await gateOperation(state, researchCase, 'review-finding', requested ? [requested.artifactId] : [],
    { procedural: Boolean(run && run.stage === 6 && requested && pendingReferrals(run).includes(findingId) && note.trim()) });
  if (scope.outcome !== 'EXECUTE') throw new WorkflowBlocked(scope);
  const finding = recordReview(run, findingId, decision, note);
  await log(state, caseId, 'Prototype human review', findingId + ' · ' + decision + ' · ' + note.trim(), [finding.artifactId], { actorId: 'local-research-reviewer', methodVersion: reviewVersion });
}
export function deleteCase(state: LabState, caseId: string) {
  getCase(state, caseId);
  const artifactIds = new Set(state.artifacts.filter(item => item.caseId === caseId).map(item => item.id));
  for (const key of artifactIds) delete state.originals[key];
  state.cases = state.cases.filter(item => item.id !== caseId);
  state.artifacts = state.artifacts.filter(item => item.caseId !== caseId);
  state.integrity = state.integrity.filter(item => !artifactIds.has(item.artifactId));
  state.runs = state.runs.filter(item => item.caseId !== caseId);
  state.experiments = state.experiments.filter(item => item.caseId !== caseId);
  delete state.journal[caseId];
  delete state.reports[caseId];
}
export async function initialState() {
  const state = empty();
  await restoreDemos(state);
  return state;
}
export function getDataset(state: LabState, artifactId: string) { return evidenceInput(state, getArtifact(state, artifactId)); }

export async function experiment(state: LabState, artifactId: string, mode: Experiment['mode'], manual?: { detected: string[]; durationMs: number }) {
  const artifact = getArtifact(state, artifactId);
  const researchCase = getCase(state, artifact.caseId);
  const decision = await gateOperation(state, researchCase, 'run-comparison', [artifactId], { procedural: Boolean(artifact.truth) });
  if (decision.outcome !== 'EXECUTE') throw new WorkflowBlocked(decision);
  const result = await runComparison(state, researchCase, artifactId, mode, manual);
  await log(state, artifact.caseId, 'Experiment recorded', result.id + ' · Mode ' + mode + ' · ' + artifact.digest, [artifactId]);
  return result;
}
