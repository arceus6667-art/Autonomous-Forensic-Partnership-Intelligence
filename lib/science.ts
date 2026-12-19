import { digestBytes } from './sha256.ts';
export const components = ['Provenance completeness', 'Reproducibility', 'Explanation adequacy', 'Calibrated confidence', 'Independent verification quality'];
export const gateNames = ['Integrity verified', 'Authorization verified', 'Procedural controls satisfied'];
export const illustrativeQuality = [.95, .85, .8, .75, .9];

export async function sha256(value: string) {
  return digestBytes(new TextEncoder().encode(value));
}

function normalize(values: readonly number[]) {
  if (values.some(value => !Number.isFinite(value) || value < 0)) return null;
  const sum = values.reduce((total, value) => total + value, 0);
  if (sum === 0) return null;
  if (Number.isFinite(sum)) return values.map(value => value / sum);
  const peak = values.reduce((maximum, value) => Math.max(maximum, value), 0);
  const scaled = values.map(value => value / peak);
  const scaledSum = scaled.reduce((total, value) => total + value, 0);
  return scaled.map(value => value / scaledSum);
}

export function bayes(prior: number, likeA: number, likeB: number) {
  if ([prior, likeA, likeB].some(value => !Number.isFinite(value) || value < 0 || value > 1)) return null;
  const evidence = prior * likeA + (1 - prior) * likeB;
  return evidence > 0 ? prior * likeA / evidence : null;
}

export function entropy(values: readonly number[]) {
  const probabilities = normalize(values);
  if (!probabilities || probabilities.length < 2) return null;
  const uncertainty = -probabilities.reduce((sum, value) => value === 0 ? sum : sum + value * Math.log(value), 0) / Math.log(probabilities.length);
  return { probabilities, uncertainty: Math.min(1, Math.max(0, uncertainty)) };
}

export function reliability(values: readonly number[], rawWeights: readonly number[], gates: readonly boolean[]) {
  const weights = normalize(rawWeights);
  if (weights?.length !== components.length || values.length !== components.length || gates.length !== gateNames.length || values.some(value => !Number.isFinite(value) || value < 0 || value > 1)) return null;
  const contributions = weights.map((weight, index) => weight * values[index]);
  const score = contributions.reduce((sum, component) => sum + component, 0);
  const failed = gateNames.filter((_, index) => !gates[index]);
  return { contributions, weights, score, failed, fri: failed.length ? 0 : 100 * score };
}

export type RecordInput = { sequence: number; event: string; evidence: string };
const genesis = '0'.repeat(64);

export async function recordChain(records: readonly RecordInput[]) {
  let previous = genesis;
  const chain = [];
  for (const { sequence, event, evidence } of records) {
    const evidenceDigest = await sha256(evidence);
    // Fixed-order JSON tuple separates every field before UTF-8 encoding and hashing.
    const encoded = JSON.stringify(['AFPI provenance v1', previous, [sequence, event], evidenceDigest]);
    const digest = await sha256(encoded);
    chain.push({ previous, digest, evidenceDigest, sequence, event });
    previous = digest;
  }
  return chain;
}

export const riskLimit = .45;
export const uncertaintyLimit = .35;
export type Action = 'Execute' | 'Verify' | 'Escalate' | 'Stop';
export type InvestigativeState = { gates: readonly boolean[]; risk: number | null; uncertainty: number | null; verified: boolean; retries: number };
const actions: readonly Action[] = ['Execute', 'Verify', 'Escalate', 'Stop'];

export function adaptiveDecision(state: InvestigativeState) {
  const blocked = state.gates.length !== gateNames.length || state.gates.some(gate => !gate);
  const highRisk = state.risk === null || state.risk > riskLimit;
  const uncertain = state.uncertainty === null || state.uncertainty > uncertaintyLimit;
  const [allowed, reason]: [readonly Action[], string] = blocked
    ? [['Stop'], 'A mandatory gate failed. Suspend the operation.']
    : highRisk
      ? [['Escalate', 'Stop'], 'Risk is unknown or over the illustrative threshold.']
      : !state.verified
        ? state.retries > 0
          ? [['Verify', 'Escalate', 'Stop'], 'Independent verification is incomplete. A verification attempt is available.']
          : [['Escalate', 'Stop'], 'Independent verification exhausted the allowed attempts.']
        : uncertain
          ? [['Escalate', 'Stop'], 'Uncertainty is unknown or over the illustrative threshold.']
          : [['Execute', 'Escalate', 'Stop'], 'The approved routine operation is eligible to proceed. Final reporting still requires examiner approval.'];
  const risk = state.risk ?? 1;
  const uncertainty = state.uncertainty ?? 1;
  const losses: Record<Action, number> = {
    Execute: .1 + .55 * risk + .3 * uncertainty,
    Verify: .29 + .12 * risk,
    Escalate: .53 + .04 * uncertainty,
    Stop: .88,
  };
  const choice = allowed.reduce((best, candidate) => losses[candidate] < losses[best] ? candidate : best);
  return { allowed, choice, reason, losses, actions };
}
