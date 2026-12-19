import type { GovernanceResult } from './governance.ts';

export type Measures = { provenance: number | null; reproducibility: number | null; explanation: number | null; verification: number | null; confidence: number | null };
export const defaultWeights = { provenance: .2, reproducibility: .2, explanation: .2, verification: .2, confidence: .2 };
export const ratio = (numerator: number, denominator: number) => denominator > 0 ? numerator / denominator : null;
export const components = Object.keys(defaultWeights) as (keyof Measures)[];

export function reliabilityIndex(values: Measures, weights: Record<keyof Measures, number>, governance: GovernanceResult) {
  const w = components.map(key => weights[key]);
  const weightSum = w.reduce((total, value) => total + value, 0);
  if (w.some(value => !Number.isFinite(value) || value < 0 || value > 1) || Math.abs(weightSum - 1) > 1e-9) {
    throw new Error('Reliability weights must be bounded, nonnegative, and sum to one.');
  }
  if (components.some(key => values[key] !== null && (!Number.isFinite(values[key]) || values[key]! < 0 || values[key]! > 1))) throw new Error('Reliability components must be bounded numbers or unavailable.');
  const gate = (key: string) => governance.gates.length === 5 && governance.gates.find(item => item.name === key)?.pass === true ? 1 : 0;
  const I = gate('integrity');
  const A = gate('authorization');
  const M = gate('operation') * gate('provenance') * gate('procedure');
  const G = I * A * M;
  const available = components.filter(key => values[key] !== null && weights[key] > 0);
  const sum = available.reduce((total, key) => total + weights[key] * values[key]!, 0);
  const observedWeight = available.reduce((total, key) => total + weights[key], 0);
  const S = components.some(key => values[key] === null && weights[key] > 0) ? null : Math.min(1, sum / weightSum);
  return { I, A, M, G, S, fri: G === 0 ? 0 : S === null ? null : 100 * G * S,
    illustrative: G === 0 ? 0 : observedWeight ? 100 * G * Math.min(1, sum / observedWeight) : null,
    excluded: components.filter(key => values[key] === null && weights[key] > 0),
  };
}

