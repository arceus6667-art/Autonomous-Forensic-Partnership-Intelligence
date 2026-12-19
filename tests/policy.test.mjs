import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initial, evaluate, riskThreshold, uncertaintyThreshold } from '../lib/policy.ts';

test('reproduces the manuscript illustration of 88 and queues examiner review', () => {
  assert.ok(Math.abs(evaluate(initial).fri - 88) < 1e-12);
  assert.equal(evaluate(initial).outcome, 'Accept for review');
});

test('failed integrity takes precedence over risky or unverified observations', () => {
  const result = evaluate({ ...initial, integrity: 'fail', risk: 0.99, verified: 'unknown' });
  assert.equal(result.outcome, 'Hold');
  assert.equal(result.fri, 0);
});

test('unknown authorization holds and leaves the index undefined', () => {
  const result = evaluate({ ...initial, authorization: 'unknown' });
  assert.equal(result.outcome, 'Hold');
  assert.equal(result.fri, null);
});

test('risk referrals take precedence over independent verification', () => {
  for (const risk of [null, riskThreshold + 0.01]) {
    assert.equal(evaluate({ ...initial, risk, verified: 'unknown' }).outcome, 'Refer');
  }
});

test('verification takes precedence over uncertainty referral', () => {
  const result = evaluate({ ...initial, verified: 'fail', uncertainty: null });
  assert.equal(result.outcome, 'Verify');
});

test('unknown or high uncertainty refers, while threshold equality can progress', () => {
  assert.equal(evaluate({ ...initial, uncertainty: null }).outcome, 'Refer');
  assert.equal(evaluate({ ...initial, uncertainty: uncertaintyThreshold + 0.01 }).outcome, 'Refer');
  assert.equal(evaluate({ ...initial, risk: riskThreshold, uncertainty: uncertaintyThreshold }).outcome, 'Accept for review');
});

test('missing required quality input leaves the index undefined', () => {
  assert.equal(evaluate({ ...initial, quality: [1, null, 0.8, 0.7, 1] }).fri, null);
});
