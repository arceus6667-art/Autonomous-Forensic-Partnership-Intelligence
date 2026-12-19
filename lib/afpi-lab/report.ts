import { baseline } from './analysis.ts';
import { getArtifact } from './evidence.ts';
import { disclaimer, policy } from './model.ts';
import type { LabState, Report, ResearchCase, Run } from './model.ts';
import { verificationVersion as verifier } from './verification.ts';
const now = () => new Date().toISOString();
const id = (prefix: string) => prefix + '-' + crypto.randomUUID();
export function makeReport(state: LabState, researchCase: ResearchCase, run: Run): Report {
  const at = now();
  const reportId = id('REPORT');
  const artifacts = run.artifactIds.map(artifactId => getArtifact(state, artifactId));
  const integrity = state.integrity.filter(item => run.artifactIds.includes(item.artifactId));
  const included = run.findings.filter(item => {
    const decision = run.reviews.findLast(entry => entry.findingId === item.id)?.decision;
    return item.verification === 'Verified' && (decision === 'Approve' || (decision === undefined && !run.referrals.includes(item.id)));
  });
  const journal = state.journal[researchCase.id];
  const lines = [
    'AFPI Lab research report', reportId + ' | ' + at, '',
    disclaimer,
    '', 'Case ' + researchCase.id + ' | ' + researchCase.name, 'Created: ' + researchCase.created, 'Dataset: ' + researchCase.dataset, 'Objective: ' + researchCase.objective, 'Description: ' + researchCase.description, 'Research notes: ' + researchCase.notes, 'Authorized synthetic research: ' + (researchCase.authorized ? 'declared' : 'pending'),
    '', 'Registered artifacts and integrity', ...artifacts.flatMap(item => [item.id + ' | ' + item.name + ' | ' + item.mime + ' | ' + item.size + ' bytes | ' + item.registered, 'Source: ' + item.source + ' | SHA-256: ' + item.digest]),
    ...integrity.map(item => item.artifactId + ' | ' + item.checked + ' | ' + item.comparison + ' | ' + (item.result ?? (item.match ? 'MATCH' : 'MISMATCH')) + ' | ' + (item.calculatedHash ?? item.observed) + (item.error ? ' | ' + item.error : '')),
    '', 'Analysis findings (' + included.length + ' included, ' + (run.findings.length - included.length) + ' excluded)',
    ...run.findings.map(item => (included.includes(item) ? 'INCLUDED ' : 'EXCLUDED ') + item.id + ' | ' + item.description + ' | records ' + item.support.join(', ') + ' | ' + item.verification),
    '', 'Verification outcomes', ...run.checks.map(item => item.at + ' | ' + item.findingId + ' | ' + (item.outcome ?? item.result) + ' | ' + item.details + (item.limitations ? ' | ' + item.limitations : '')),
    '', 'Prototype human review decisions', ...run.reviews.map(item => item.at + ' | ' + item.findingId + ' | ' + item.decision + ' | ' + item.note),
    '', 'Provenance', ...journal.flatMap(item => [item.seq + ' | ' + item.at + ' | ' + item.label + ' | ' + item.detail + (item.recordId ? '\n' + item.recordId + ' | Case: ' + item.caseId + ' | Actor: ' + item.actorId + ' | Method: ' + item.methodVersion + ' | Artifacts: ' + item.artifactIds.join(', ') : ''), 'Previous: ' + item.previous + ' | Digest: ' + item.digest]),
    '', 'Methods: ' + baseline.version + '; ' + verifier + '; ' + policy + '.', 'Limitations: rules compare parsed synthetic text only. Exact duplicates may be legitimate; scores and outcomes are not forensic validation. The local hash chain has no independent external anchor.',
  ];
  return { id: reportId, at, text: lines.join('\n'), findings: included, snapshot: JSON.stringify({ id: reportId, at, disclaimer, researchCase, artifacts, integrity, candidates: run.findings, included, summaries: run.summaries, verification: run.checks, reviews: run.reviews, journal, methods: [baseline.version, verifier, policy] }) };
}
