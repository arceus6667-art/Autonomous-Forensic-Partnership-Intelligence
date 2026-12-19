import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verifyIntegrity } from '../lib/afpi-lab/integrity.ts';
import { digestBytes, encode } from '../lib/afpi-lab/data.ts';
import { appendOperation, fieldsRecorded, requiredProvenanceFields, syntheticChain, validateChain } from '../lib/afpi-lab/provenance.ts';
import { verifyCandidate } from '../lib/afpi-lab/verification.ts';
import { decide } from '../lib/afpi-lab/controller.ts';
import { evaluateGovernance } from '../lib/afpi-lab/governance.ts';
import { defaultWeights, reliabilityIndex } from '../lib/afpi-lab/reliability.ts';
import { configurations, metrics, runStudy, studyCsv } from '../lib/afpi-lab/study.ts';
import { initialState, advance, resetRun } from '../lib/afpi-lab/engine.ts';
import { initialConfig } from '../lib/afpi-lab/model.ts';
import { readSession } from '../lib/afpi-lab/storage.ts';
import { bayes, entropy } from '../lib/science.ts';

const scope = { operation: 'analyze', authorized: true, integrity: true, provenance: true, procedural: true };
const decisionInputs = { governance: scope, humanApprovalRequired: false, requiredVerificationMissing: false, uncertaintyRequired: false, uncertainty: null, risk: null };
const proxy = { provenance: .8, reproducibility: 1, explanation: .7, verification: .5, confidence: null };

test('real integrity comparisons disclose reference and observed hashes or a useful error', async () => {
  const bytes = new TextEncoder().encode('authorized fictional bytes');
  const input = { artifactId: 'SYNTHETIC', referenceHash: await digestBytes(bytes), original: encode(bytes) };
  const match = await verifyIntegrity(input);
  assert.equal(match.result, 'MATCH');
  assert.equal(match.calculatedHash, match.referenceHash);
  assert.ok(Number.isFinite(Date.parse(match.checked)));
  const mismatch = await verifyIntegrity({ ...input, comparison: 'changed-copy' });
  assert.equal(mismatch.result, 'MISMATCH');
  assert.notEqual(mismatch.calculatedHash, match.referenceHash);
  for (const original of [undefined, 'not valid base64!']) {
    const failure = await verifyIntegrity({ ...input, original });
    assert.equal(failure.result, 'ERROR');
    assert.equal(failure.calculatedHash, null);
    assert.ok(failure.error);
  }
});

test('provenance validates canonical records, altered content, missing fields and deleted links', async () => {
  const chain = await syntheticChain();
  const options = { caseId: chain[0].caseId, expectedHead: chain[2].digest, requireNewFields: true };
  assert.equal((await validateChain(chain, options)).valid, true);
  assert.ok(chain.every(record => fieldsRecorded(record) === requiredProvenanceFields.length));
  assert.equal((await validateChain([chain[0], chain[2]], options)).firstInvalid, 2);
  assert.match((await validateChain(chain.slice(0, 2), options)).reason, /tail/i);
  assert.match((await validateChain([chain[0], { ...chain[1], actorId: undefined }, chain[2]], options)).reason, /fields/i);
  const changed = await validateChain([chain[0], { ...chain[1], detail: 'changed' }, chain[2]], options);
  assert.equal(changed.count, 1);
  assert.match(changed.reason, /hash/i);
  const record = await appendOperation([], { caseId: 'test', label: 'decision', detail: 'synthetic', decision: decide(decisionInputs) });
  const reordered = { ...record, decision: { ...record.decision, inputs: Object.fromEntries(Object.entries(record.decision.inputs).reverse()) } };
  assert.equal((await validateChain([reordered])).valid, true);
});

test('independent verification distinguishes supported, rejected, unavailable, and unsupported claims', () => {
  const source = { artifactId: 'F', dataset: { rows: [{ id: '1', status: '' }, { id: '1', status: '' }], fields: ['id', 'status'], structured: true } };
  const candidate = { artifactId: 'F', kind: 'duplicate', record: 2, fields: [], support: [1, 2] };
  assert.equal(verifyCandidate(candidate, source).outcome, 'VERIFIED');
  assert.equal(verifyCandidate({ ...candidate, support: [1, 3] }, source).outcome, 'REJECTED');
  assert.equal(verifyCandidate({ ...candidate, artifactId: 'wrong' }, source).outcome, 'REJECTED');
  assert.equal(verifyCandidate(candidate, { artifactId: 'F', error: 'missing bytes' }).outcome, 'INCONCLUSIVE');
  assert.equal(verifyCandidate({ ...candidate, kind: 'unsupported-claim' }, source).outcome, 'NOT_SUPPORTED');
  assert.equal(verifyCandidate(candidate, source, ['missing']).outcome, 'NOT_SUPPORTED');
});

test('probability inputs respect bounds and numerical tolerance', () => {
  assert.ok(Math.abs(bayes(.3, .9, .2) - .27 / .41) < 1e-12);
  for (const args of [[.5, 0, 0], [-1, .5, .5], [.5, 1.5, .5], [.5, .5, NaN]]) assert.equal(bayes(...args), null);
  assert.equal(entropy([0, 0, 0]), null);
  assert.ok(Math.abs(entropy([1, 1, 1]).uncertainty - 1) < 1e-12);
  assert.equal(entropy([0, 1, 0]).uncertainty, 0);
  assert.deepEqual(entropy([Number.MAX_VALUE, Number.MAX_VALUE]).probabilities, [.5, .5]);
});

test('FRI validates weights and component bounds and distinguishes absent confidence', () => {
  const gates = evaluateGovernance(scope);
  const result = reliabilityIndex(proxy, defaultWeights, gates);
  assert.equal(result.fri, null);
  assert.equal(result.S, null);
  assert.ok(Math.abs(result.illustrative - 75) < 1e-10);
  assert.deepEqual(result.excluded, ['confidence']);
  assert.ok(Math.abs(reliabilityIndex({ ...proxy, confidence: .5 }, defaultWeights, gates).fri - 70) < 1e-10);
  for (const confidence of [.9, -.1, NaN]) assert.throws(() => reliabilityIndex(proxy, { ...defaultWeights, confidence }, gates), /weights/i);
  assert.throws(() => reliabilityIndex({ ...proxy, verification: 1.1 }, defaultWeights, gates), /bounded/i);
  const denied = evaluateGovernance({ ...scope, integrity: false });
  assert.equal(reliabilityIndex({ ...proxy, confidence: 1 }, defaultWeights, denied).fri, 0);
  assert.equal(reliabilityIndex(proxy, defaultWeights, denied).illustrative, 0);
});

test('autonomy applies the specified gate, human, verification, uncertainty, and threshold order', () => {
  for (const override of [{ authorized: false }, { integrity: false }, { provenance: false }, { procedural: false }, { operation: 'unlisted' }]) {
    const stop = decide({ ...decisionInputs, governance: { ...scope, ...override }, humanApprovalRequired: true, requiredVerificationMissing: true });
    assert.equal(stop.outcome, 'STOP');
    assert.ok(stop.explanation.length);
  }
  assert.equal(decide({ ...decisionInputs, humanApprovalRequired: true, requiredVerificationMissing: true }).outcome, 'ESCALATE');
  assert.equal(decide({ ...decisionInputs, requiredVerificationMissing: true, uncertaintyRequired: true }).outcome, 'VERIFY');
  assert.equal(decide({ ...decisionInputs, uncertaintyRequired: true }).outcome, 'ESCALATE');
  assert.equal(decide({ ...decisionInputs, risk: .451 }).outcome, 'ESCALATE');
  assert.equal(decide({ ...decisionInputs, uncertainty: .351 }).outcome, 'ESCALATE');
  assert.equal(decide({ ...decisionInputs, risk: .45, uncertainty: .35 }).outcome, 'EXECUTE');
});

test('a live integrity failure records STOP with a governance explanation and inhibits analysis', async () => {
  const state = await initialState();
  const artifact = state.artifacts[0];
  await advance(state, artifact.caseId);
  state.originals[artifact.id] = encode(new TextEncoder().encode('changed'));
  await assert.rejects(advance(state, artifact.caseId), /blocked by integrity/i);
  const saved = state.journal[artifact.caseId].at(-1);
  assert.equal(saved.decision.outcome, 'STOP');
  assert.equal(saved.caseId, artifact.caseId);
  assert.equal((await validateChain(state.journal[artifact.caseId])).valid, true);
});

test('zero denominators are explicit and measured rates satisfy the specified formulas', () => {
  const counts = { tp: 2, fp: 1, fn: 2, unsupported: 1, reported: 3, recorded: 18, required: 27, reproduced: 3, evaluated: 4 };
  const measured = metrics(counts);
  assert.ok(Math.abs(measured.precision - 2 / 3) < 1e-12);
  assert.ok(Math.abs(measured.recall - .5) < 1e-12);
  assert.ok(Math.abs(measured.f1 - 4 / 7) < 1e-12);
  assert.equal(measured.reproducibility, .75);
  assert.ok(Object.values(metrics(Object.fromEntries(Object.keys(counts).map(key => [key, 0])))).every(value => value === null));
});

test('ablations share seeded fixtures and measure four configurations without changing laboratory state', async () => {
  const options = { dataset: initialConfig, sizes: [12, 22], repetitions: 2, method: 'all-rules', verification: 'missing-only' };
  const study = await runStudy(options);
  assert.equal(study.measurements.length, 16);
  assert.deepEqual(new Set(study.measurements.map(item => item.configuration)), new Set(configurations));
  for (const size of options.sizes) {
    const rows = study.measurements.filter(item => item.size === size);
    assert.equal(rows.filter(item => item.repetition === 1 && item.metrics.reproducibility === null).length, 4);
    assert.equal(rows.filter(item => item.repetition === 2 && item.metrics.reproducibility === 1).length, 4);
    assert.equal(rows.find(item => item.configuration === configurations[0]).metrics.provenanceCompleteness, 0);
    assert.equal(rows.find(item => item.configuration === configurations[2]).metrics.provenanceCompleteness, 1);
    const full = rows.find(item => item.configuration === configurations[3]);
    assert.equal(full.decision.outcome, 'ESCALATE');
    assert.equal(full.counts.reported, 0);
    assert.equal(full.metrics.precision, null);
    assert.ok(full.verification.NOT_SUPPORTED > 0);
  }
  assert.ok(study.measurements.every(item => Number.isFinite(item.durationMs) && item.durationMs >= 0));
  assert.match(studyCsv(study), /illustrativeFRI/);
  const workspace = await initialState();
  workspace.studies = [study];
  const restored = await readSession(JSON.parse(JSON.stringify({ type: 'afpi-lab-session', workspace })));
  assert.equal(restored.studies[0].id, study.id);
});


test('phase-three ledgers remain readable and require a fresh provenance attestation before new execution', async () => {
  const state = await initialState();
  const caseId = state.cases[0].id;
  const legacy = [];
  for (const current of state.journal[caseId]) {
    const { seq, at, label, detail, artifactIds } = current;
    const previous = legacy.at(-1)?.digest ?? '0'.repeat(64);
    const digest = await digestBytes(new TextEncoder().encode(JSON.stringify(['AFPI laboratory ledger v1', seq, at, label, detail, artifactIds, previous])));
    legacy.push({ seq, at, label, detail, artifactIds, previous, digest });
  }
  state.journal[caseId] = legacy;
  assert.equal((await validateChain(legacy, { caseId })).valid, true);
  await assert.rejects(advance(state, caseId), /complete artifact registration/);
  await resetRun(state, caseId);
  assert.ok(state.journal[caseId].some(operation => operation.label === 'Registry reference rechecked'));
  assert.equal((await advance(state, caseId)).stage, 1);
  assert.equal((await validateChain(state.journal[caseId], { caseId })).valid, true);
});