import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adaptiveDecision, bayes, entropy, illustrativeQuality, recordChain, reliability, sha256 } from '../lib/science.ts';

const base = { gates: [true, true, true], risk: .2, uncertainty: .2, verified: true, retries: 1 };

test('SHA-256 matches the standard abc test vector and distinguishes byte changes', async () => {
  assert.equal(await sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.notEqual(await sha256('abc'), await sha256('abc '));
});
test('editing a linked event changes that link and downstream records', async () => {
  const records = ['Intake', 'Copy', 'Verification'].map((event, i) => ({ sequence: i + 1, event, evidence: 'sample-' + i }));
  const baseline = await recordChain(records);
  const edited = await recordChain(records.map((record, i) => i === 1 ? { ...record, event: 'Changed copy' } : record));
  assert.equal(baseline[0].digest, edited[0].digest);
  assert.notEqual(baseline[1].digest, edited[1].digest);
  assert.notEqual(baseline[2].digest, edited[2].digest);
  assert.equal(edited[2].previous, edited[1].digest);
});
test('provenance encoding separates strings with identical concatenations', async () => {
  const [left] = await recordChain([{ sequence: 1, event: 'a|b', evidence: 'c' }]);
  const [right] = await recordChain([{ sequence: 1, event: 'a', evidence: 'b|c' }]);
  assert.notEqual(left.digest, right.digest);
});
test('Bayes handles both the example and zero marginal probability', () => {
  assert.equal(bayes(.5, .8, .2), .8);
  assert.equal(bayes(.5, 0, 0), null);
  assert.equal(bayes(0, 1, .1), 0);
});
test('entropy normalizes weights and handles boundaries and invalid distributions', () => {
  assert.deepEqual(entropy([9, 1]).probabilities, [.9, .1]);
  assert.equal(entropy([1, 1, 1]).uncertainty, 1);
  assert.equal(entropy([1, 0, 0]).uncertainty, 0);
  assert.equal(entropy([0, 0, 0]), null);
  assert.equal(entropy([2, -1]), null);
});
test('FRI normalizes weights, reproduces the example, and reports failed gates', () => {
  const pass = reliability(illustrativeQuality, [1, 1, 1, 1, 1], [true, true, true]);
  assert.ok(Math.abs(pass.fri - 85) < 1e-10);
  assert.ok(Math.abs(pass.weights.reduce((a, b) => a + b) - 1) < 1e-10);
  const fail = reliability(illustrativeQuality, [1, 1, 1, 1, 1], [true, false, false]);
  assert.equal(fail.fri, 0);
  assert.deepEqual(fail.failed, ['Authorization verified', 'Procedural controls satisfied']);
  assert.equal(reliability(illustrativeQuality, [0, 0, 0, 0, 0], base.gates), null);
  assert.equal(reliability(illustrativeQuality, [-1, 1, 1, 1, 1], base.gates), null);
});
test('the constrained policy applies mandatory gates before loss minimization', () => {
  const decision = adaptiveDecision({ ...base, gates: [false, true, true] });
  assert.deepEqual(decision.allowed, ['Stop']);
  assert.equal(decision.choice, 'Stop');
  assert.ok(decision.losses.Execute < decision.losses.Stop);
});
test('unverified observations may be verified, with escalation after budget exhaustion', () => {
  assert.equal(adaptiveDecision({ ...base, verified: false }).choice, 'Verify');
  assert.equal(adaptiveDecision({ ...base, verified: false, retries: 0 }).choice, 'Escalate');
});
test('risk and uncertainty constraints take priority, while exact thresholds allow execution', () => {
  for (const state of [{ risk: null }, { risk: .46 }, { uncertainty: null }, { uncertainty: .36 }]) {
    assert.equal(adaptiveDecision({ ...base, ...state }).choice, 'Escalate');
  }
  assert.equal(adaptiveDecision({ ...base, risk: .45, uncertainty: .35 }).choice, 'Execute');
});
