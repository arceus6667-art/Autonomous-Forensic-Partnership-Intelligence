import type { Parsed, Row } from './data.ts';

export const verificationVersion = 'AFPI independent source recheck 1.1.0';
export const independence = 'The verifier uses separate record-level comparison and does not use the analysis signature index or accept an analysis result as proof. Both methods share the same parser, normalized fields, exact equality semantics, and synthetic schema assumptions.';
export const outcomes = ['VERIFIED', 'REJECTED', 'INCONCLUSIVE', 'NOT_SUPPORTED'] as const;
export type Outcome = (typeof outcomes)[number];
export type VerificationCandidate = { artifactId: string; kind: string; record: number; support: readonly number[]; fields: readonly string[] };
export type VerificationSource = { artifactId: string; dataset?: Parsed; error?: string };
export type VerificationResult = { outcome: Outcome; details: string; limitations: string; methodVersion: string };
const column = (record: Row, field: string) => Object.hasOwn(record, field) ? record[field] : '';

export function verifyCandidate(candidate: VerificationCandidate, source: VerificationSource, enabled: readonly string[] = ['missing', 'duplicate']): VerificationResult {
  const report = (outcome: Outcome, details: string): VerificationResult => ({ outcome, details, limitations: independence, methodVersion: verificationVersion });
  if ((candidate.kind !== 'missing' && candidate.kind !== 'duplicate') || !enabled.includes(candidate.kind)) {
    return report('NOT_SUPPORTED', 'No enabled independent verification method covers this finding type.');
  }
  if (candidate.artifactId !== source.artifactId) return report('REJECTED', 'The candidate refers to a different artifact.');
  if (!source.dataset) return report('INCONCLUSIVE', source.error ?? 'Referenced source bytes could not be resolved.');
  const { rows, fields } = source.dataset;
  const exists = (record: number) => Number.isInteger(record) && record > 0 && record <= rows.length;
  if (!exists(candidate.record) || !candidate.support.every(exists) || !candidate.support.includes(candidate.record)) {
    return report('REJECTED', 'One or more required record references are missing or invalid.');
  }
  const target = rows[candidate.record - 1];
  let matches: boolean;
  if (candidate.kind === 'missing') {
    const populated = new Set(Object.entries(target).filter(([, value]) => value !== '').map(([key]) => key));
    const missing = fields.filter(name => !populated.has(name));
    matches = missing.length > 0 && missing.length === candidate.fields.length && missing.every(field => candidate.fields.includes(field)) && candidate.support.length === 1 && candidate.support[0] === candidate.record;
  } else {
    const first = rows.findIndex((row, index) => index < candidate.record - 1 && fields.every(field => column(row, field) === column(target, field)));
    matches = first >= 0 && candidate.fields.length === 0 && candidate.support.length === 2 && candidate.support[0] === first + 1 && candidate.support[1] === candidate.record;
  }
  return report(matches ? 'VERIFIED' : 'REJECTED', matches ? 'The claim was reproduced from the referenced records.' : 'The source comparison did not reproduce the recorded claim.');
}

export const displayOutcome = { VERIFIED: 'Verified', REJECTED: 'Rejected', INCONCLUSIVE: 'Inconclusive', NOT_SUPPORTED: 'Not supported' } as const;

