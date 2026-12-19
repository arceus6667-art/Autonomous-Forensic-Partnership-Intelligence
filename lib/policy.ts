export type Gate = 'pass' | 'fail' | 'unknown';
export type Inputs = {
  integrity: Gate; authorization: Gate; procedure: Gate; verified: Gate;
  risk: number | null; uncertainty: number | null;
  quality: readonly (number | null)[];
};

export const riskThreshold = 0.45;
export const uncertaintyThreshold = 0.35;
export const initial: Inputs = {
  integrity: 'pass', authorization: 'pass', procedure: 'pass', verified: 'pass',
  risk: 0.21, uncertainty: 0.18, quality: [1, 0.9, 0.8, 0.7, 1],
};

export function evaluate(input: Inputs) {
  const gates = [input.integrity, input.authorization, input.procedure];
  const blocked = gates.some(gate => gate !== 'pass');
  const sum = input.quality.reduce<number>((total, value) => total + (value ?? 0), 0);
  const fri = gates.includes('fail') ? 0 : blocked || input.quality.includes(null) ? null : 100 * (sum / input.quality.length);

  if (blocked) return { fri, outcome: 'Hold', reason: 'Integrity, authorization, and procedure each require a recorded pass.' };
  if (input.risk === null || input.risk > riskThreshold) return { fri, outcome: 'Refer', reason: 'Risk is unknown or exceeds the illustrative threshold.' };
  if (input.verified !== 'pass') return { fri, outcome: 'Verify', reason: 'Independent verification must pass before the finding progresses.' };
  if (input.uncertainty === null || input.uncertainty > uncertaintyThreshold) return { fri, outcome: 'Refer', reason: 'Uncertainty is unknown or exceeds the illustrative threshold.' };
  return { fri, outcome: 'Accept for review', reason: 'The finding is eligible for examiner review. Final approval remains with the examiner.' };
}
