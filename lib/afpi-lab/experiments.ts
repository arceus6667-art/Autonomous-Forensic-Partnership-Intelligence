import { baseline } from './analysis.ts';
import { getArtifact, verifiedInput } from './evidence.ts';
import { appendOperation, validateChain } from './provenance.ts';
import { verifyCandidate } from './verification.ts';
import type { Experiment, LabState, Operation, ResearchCase } from './model.ts';
const now = () => new Date().toISOString();
const id = (prefix: string) => prefix + '-' + crypto.randomUUID();
export async function runComparison(state: LabState, researchCase: ResearchCase, artifactId: string, mode: Experiment['mode'], manual?: { detected: string[]; durationMs: number }) {
  const artifact = getArtifact(state, artifactId);
  if (!artifact.truth) throw new Error('Choose a generated dataset with known reference answers.');
  if (!researchCase.authorized) throw new Error('This experiment requires synthetic research authorization.');
  const started = performance.now();
  const chain: Operation[] = [];
  const record = (label: string, detail: string) => appendOperation(chain, { caseId: artifact.caseId, label, detail, artifactIds: [artifactId] });
  const dataset = await verifiedInput(state, artifact);
  const key = (item: { kind: string; record: number }) => item.kind + ':' + item.record;
  let detected: string[];
  let verifications = 0;
  let reviews = 0;
  const referrals: Experiment["referrals"] = [];
  await record('Dataset identified', artifact.digest + ' · ' + researchCase.objective);
  if (mode === 'A') {
    if (!manual || !Number.isFinite(manual.durationMs) || manual.durationMs < 0 || manual.detected.some(item => !/^(missing|duplicate):[1-9][0-9]*$/.test(item) || Number(item.split(':')[1]) > dataset.rows.length)) throw new Error('Complete a timed manual review before recording Mode A.');
    detected = [...new Set(manual.detected)];
    await record('Manual review submitted', detected.length + ' record classifications supplied by the participant.');
  } else {
    const result = baseline.classify(dataset, artifact);
    await record('Baseline executed', baseline.version + ' produced ' + result.findings.length + ' candidates.');
    if (mode === 'C') {
      await record('Integrity and authorization checked', 'Registered digest matched. Synthetic scope declared.');
      const checked = result.findings.map(finding => ({ finding, result: verifyCandidate(finding, { artifactId, dataset }).outcome }));
      verifications = checked.length;
      detected = checked.filter(item => item.result === 'VERIFIED').map(item => key(item.finding));
      for (const item of checked) {
        if (researchCase.escalates || item.result === 'REJECTED') referrals.push({
          findingId: item.finding.id,
          reason: researchCase.escalates ? 'Controlled uncertainty requires human review.' : 'Independent verification did not reproduce the claim.',
        });
      }
      reviews = referrals.length;
      await record('Independent verification performed', verifications + ' comparisons against registered records.');
      await record('Escalation evaluated', reviews + ' research review requests identified. No participant decisions recorded.');
    } else detected = result.findings.map(key);
  }
  const reference = new Set(artifact.truth.map(key));
  const correct = detected.filter(item => reference.has(item)).length;
  await record('Reference scoring completed', 'Scored against generator truth for this artifact.');
  const provenance = (await validateChain(chain, { caseId: artifact.caseId })).count / chain.length;
  const result: Experiment = { id: id('EXP'), caseId: artifact.caseId, artifactId, datasetDigest: artifact.digest, objective: researchCase.objective, mode, at: now(), durationMs: mode === 'A' ? manual!.durationMs : performance.now() - started, correct, incorrect: detected.length - correct, missing: reference.size - correct, verifications, reviews, referrals, provenance, detected, chain };
  state.experiments.push(result);
  return result;
}

