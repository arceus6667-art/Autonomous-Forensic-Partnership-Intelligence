import { evaluateGovernance, governanceVersion } from './governance.ts';
import type { GovernanceInput, GovernanceResult, SupportedOperation } from './governance.ts';
import type { Integrity } from './model.ts';

export const controllerVersion = 'AFPI autonomy 1.1.0';
export const thresholds = { risk: .45, uncertainty: .35 } as const;
export const workflowOperations: readonly SupportedOperation[] = ['integrity-check', 'authorize', 'analyze', 'queue-verification', 'verify', 'assess-review', 'prepare-report'];
export type DecisionInputs = {
  governance: GovernanceInput; humanApprovalRequired: boolean; requiredVerificationMissing: boolean;
  uncertaintyRequired: boolean; uncertainty: number | null; risk: number | null; integrityEvidence?: Integrity[];
};
export type Decision = { outcome: 'STOP' | 'VERIFY' | 'ESCALATE' | 'EXECUTE'; explanation: string; version: string; governanceVersion: string; inputs: DecisionInputs; governance: GovernanceResult; thresholds: typeof thresholds };

export function decide(inputs: DecisionInputs): Decision {
  const governance = evaluateGovernance(inputs.governance);
  const result = (outcome: Decision['outcome'], explanation: string): Decision => ({ outcome, explanation, version: controllerVersion, governanceVersion, inputs, governance, thresholds });
  if (!governance.pass) return result('STOP', governance.gates.filter(gate => !gate.pass).map(gate => gate.reason).join(' '));
  if (inputs.humanApprovalRequired) return result('ESCALATE', 'The requested operation requires a recorded human decision.');
  if (inputs.requiredVerificationMissing) return result('VERIFY', 'Run independent verification before continuing.');
  const valid = (value: number | null) => value !== null && Number.isFinite(value) && value >= 0 && value <= 1;
  if (inputs.uncertaintyRequired && !valid(inputs.uncertainty)) return result('ESCALATE', 'Calibrated uncertainty is unavailable for an operation that requires it.');
  if ((valid(inputs.risk) && inputs.risk! > thresholds.risk) || (valid(inputs.uncertainty) && inputs.uncertainty! > thresholds.uncertainty)) {
    return result('ESCALATE', 'A supplied synthetic risk or uncertainty value exceeds its threshold.');
  }
  if ((inputs.risk !== null && !valid(inputs.risk)) || (inputs.uncertainty !== null && !valid(inputs.uncertainty))) return result('ESCALATE', 'A supplied risk or uncertainty value is outside the supported range.');
  return result('EXECUTE', 'All applicable gates and verification prerequisites are satisfied.');
}

export class WorkflowBlocked extends Error {
  readonly decision: Decision;
  constructor(decision: Decision) { super(decision.explanation); this.name = 'WorkflowBlocked'; this.decision = decision; }
}

