import { pendingReferrals } from './model.ts';
import type { Review, Run } from './model.ts';
export const reviewVersion = 'Prototype human review 1.1.0';
const now = () => new Date().toISOString();
export function recordReview(run: Run | undefined, findingId: string, decision: Review['decision'], note: string) {
  const finding = run?.findings.find(item => item.id === findingId);
  if (!run || !finding || run.stage !== 6 || !pendingReferrals(run).includes(findingId)) throw new Error('This finding is not awaiting review.');
  if (!note.trim()) throw new Error('Add a brief review rationale.');
  run.reviews.push({ findingId, at: now(), decision, note: note.trim() });
  if (decision === 'Re-verify') { finding.verification = 'Pending'; run.stage = 3; }
  return finding;
}
