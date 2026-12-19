import assert from 'node:assert/strict';
import { test } from 'node:test';
import { baseline, crossCheck } from '../lib/afpi-lab/analysis.ts';
import { artifactFormat, decode, generate, parse } from '../lib/afpi-lab/data.ts';
import { advance, checkIntegrity, createCase, deleteCase, experiment, getRun, initialState, inspectChain, register, resetRun, review } from '../lib/afpi-lab/engine.ts';
import { findingsCsv, reportPdf } from '../lib/afpi-lab/export.ts';
import { disclaimer, empty, initialConfig, observationKey, pendingReferrals } from '../lib/afpi-lab/model.ts';
import { readSession } from '../lib/afpi-lab/storage.ts';

const utf8 = new TextEncoder();
const sample = { name: 'Fictional case', objective: 'Measure two rule outcomes', description: '', dataset: 'Synthetic data', authorized: true, notes: '', escalates: false };

test('generator is reproducible and independent analysis reproduces all planted reference observations', async () => {
  const generated = generate(initialConfig);
  assert.deepEqual(generated, generate(initialConfig));
  assert.notDeepEqual(generated.rows, generate({ ...initialConfig, seed: initialConfig.seed + 1 }).rows);
  const state = await initialState();
  for (const artifact of state.artifacts) {
    const dataset = parse(decode(state.originals[artifact.id]), artifact.format);
    const results = baseline.classify(dataset, artifact);
    assert.deepEqual(results.findings.map(observationKey).sort(), artifact.truth.map(observationKey).sort());
    assert.ok(results.findings.every(item => crossCheck(dataset, item).result === 'Verified'));
    const candidate = results.findings.find(item => item.kind === 'duplicate');
    assert.equal(crossCheck(dataset, { ...candidate, support: [500, candidate.record] }).result, 'Rejected');
  }
});

test('ingestion respects authorization, type, file-size, and text constraints; CSV and logs parse', async () => {
  const state = empty();
  const unauthorized = await createCase(state, { ...sample, authorized: false });
  await assert.rejects(register(state, unauthorized.id, 'sample.txt', utf8.encode('synthetic'), 'fixture'), /authorization/);
  assert.throws(() => artifactFormat('example.ps1.txt'), /Choose/);
  assert.throws(() => artifactFormat('run.exe'), /Choose/);
  assert.throws(() => parse(utf8.encode('#!/bin/sh\necho test'), 'txt'), /unsupported/);
  assert.throws(() => parse(utf8.encode('console.log("script")'), 'txt'), /unsupported/);
  assert.throws(() => parse(new Uint8Array(131073), 'txt'), /bytes/);
  assert.deepEqual(parse(utf8.encode('id,note\r\n1,"fictional, note"\r\n2,"newline\nin note"'), 'csv').rows, [{ id: '1', note: 'fictional, note' }, { id: '2', note: 'newline\nin note' }]);
  assert.equal(parse(utf8.encode('SYN-1|2026-01-01T10:00:00Z|DEVICE-1|created|ok'), 'log').rows[0].event, 'created');
});

test('original and altered-copy integrity results use different bytes without changing registration', async () => {
  const state = await initialState();
  const artifact = state.artifacts[0];
  const original = state.originals[artifact.id];
  assert.equal((await checkIntegrity(state, artifact.id)).match, true);
  assert.equal((await checkIntegrity(state, artifact.id, 'changed-copy')).match, false);
  assert.equal(state.originals[artifact.id], original);
  assert.equal((await inspectChain(state.journal[artifact.caseId])).valid, true);
  state.journal[artifact.caseId][0].detail = 'rewritten operation';
  assert.equal((await inspectChain(state.journal[artifact.caseId])).valid, false);
});

test('a failed registered digest blocks the authorization gate', async () => {
  const state = await initialState();
  const artifact = state.artifacts[0];
  state.originals[artifact.id] = btoa('different bytes');
  await advance(state, artifact.caseId);
  await assert.rejects(advance(state, artifact.caseId), /Authorization/);
  assert.equal(getRun(state, artifact.caseId).stage, 1);
});

test('an actual research workflow produces a persistent report snapshot and exportable outputs', async () => {
  const state = await initialState();
  const item = state.cases[0];
  assert.equal(getRun(state, item.id).stage, 0);
  for (let i = 1; i <= 7; i++) assert.equal((await advance(state, item.id)).stage, i);
  const [report] = state.reports[item.id];
  assert.ok(report.text.includes(disclaimer));
  assert.equal(JSON.parse(report.snapshot).disclaimer, disclaimer);
  assert.ok(report.findings.length > 0);
  assert.ok(findingsCsv(report).includes('Supporting records'));
  const pdf = reportPdf(report.text);
  assert.match(pdf, /^%PDF-1\.4/);
  const xref = Number(pdf.match(/startxref\n(\d+)/)[1]);
  assert.ok(pdf.slice(xref).startsWith('xref\n'));
  assert.ok(pdf.includes('experimental research prototype'));
  await resetRun(state, item.id);
  assert.equal(getRun(state, item.id).stage, 0);
  assert.equal(state.reports[item.id].length, 1);
});

test('uncertainty routes case D to human review, records a recheck, and excludes rejected findings', async () => {
  const state = await initialState();
  const item = state.cases.find(entry => entry.demo === 'D');
  for (let i = 0; i < 6; i++) await advance(state, item.id);
  const run = getRun(state, item.id);
  const id = pendingReferrals(run)[0];
  assert.ok(id);
  await assert.rejects(advance(state, item.id), /waiting for review/);
  await review(state, item.id, id, 'Re-verify', 'Reproduce the supporting record.');
  assert.equal(run.stage, 3);
  await advance(state, item.id); await advance(state, item.id); await advance(state, item.id);
  for (const candidate of pendingReferrals(run)) await review(state, item.id, candidate, candidate === id ? 'Reject' : 'Approve', 'Participant decision from synthetic records.');
  await advance(state, item.id);
  assert.equal(run.reviews.filter(item => item.findingId === id).length, 2);
  assert.ok(state.reports[item.id][0].findings.every(item => item.id !== id));
});

test('experiment modes score identical bytes and prevent fabricated manual timing by default', async () => {
  const state = await initialState();
  const artifact = state.artifacts.find(item => item.caseId === state.cases[3].id);
  await assert.rejects(experiment(state, artifact.id, 'A'), /manual review/);
  assert.equal(state.experiments.length, 0);
  const detected = artifact.truth.map(observationKey);
  const manual = await experiment(state, artifact.id, 'A', { detected: detected.slice(1), durationMs: 1234 });
  const assisted = await experiment(state, artifact.id, 'B');
  const afpi = await experiment(state, artifact.id, 'C');
  assert.equal(manual.durationMs, 1234);
  assert.equal(manual.missing, 1);
  assert.equal(assisted.correct, detected.length);
  assert.equal(afpi.verifications, detected.length);
  assert.equal(afpi.reviews, detected.length);
  assert.equal(afpi.referrals.length, detected.length);
  assert.equal(afpi.provenance, 1);
  assert.equal(afpi.datasetDigest, assisted.datasetDigest);
  assert.equal(afpi.objective, manual.objective);
});

test('session archives preserve state and reject changed original bytes and reference answers', async () => {
  const state = await initialState();
  const artifact = state.artifacts[0];
  await experiment(state, artifact.id, 'B');
  await advance(state, artifact.caseId);
  const exported = JSON.parse(JSON.stringify({ type: 'afpi-lab-session', workspace: state }));
  const imported = await readSession(exported);
  assert.deepEqual(imported.artifacts, state.artifacts);
  assert.deepEqual(imported.experiments, state.experiments);
  imported.artifacts[0].truth.pop();
  await assert.rejects(readSession(exported), /Invalid/);
  const corrupted = JSON.parse(JSON.stringify({ type: 'afpi-lab-session', workspace: state }));
  corrupted.workspace.originals[artifact.id] = btoa('different');
  await assert.rejects(readSession(corrupted), /Invalid/);
});

test('deleting a case removes its original bytes and derived research state', async () => {
  const state = await initialState();
  const artifact = state.artifacts[0];
  await experiment(state, artifact.id, 'B');
  deleteCase(state, artifact.caseId);
  assert.equal(state.cases.length, 3);
  assert.ok(!state.originals[artifact.id] && !state.journal[artifact.caseId]);
  assert.ok(!state.experiments.length && !getRun(state, artifact.caseId));
});
