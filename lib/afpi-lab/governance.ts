export const governanceVersion = 'AFPI governance 1.1.0';
export const supportedOperations = ['integrity-check', 'authorize', 'analyze', 'queue-verification', 'verify', 'assess-review', 'prepare-report', 'review-finding', 'run-comparison'] as const;
export type SupportedOperation = (typeof supportedOperations)[number];
export type GateName = 'authorization' | 'integrity' | 'operation' | 'provenance' | 'procedure';
export type Gate = { name: GateName; pass: boolean; reason: string };
export type GovernanceInput = {
  operation: string; authorized: boolean; integrity: boolean; provenance: boolean; procedural: boolean;
  integrityReason?: string; provenanceReason?: string; proceduralReason?: string;
};
export type GovernanceResult = { gates: Gate[]; pass: boolean };

export function evaluateGovernance(input: GovernanceInput): GovernanceResult {
  const supported = (supportedOperations as readonly string[]).includes(input.operation);
  const gates: Gate[] = [
    { name: 'authorization', pass: input.authorized, reason: input.authorized ? 'Authorized synthetic research scope recorded.' : 'The synthetic research authorization declaration is missing.' },
    { name: 'integrity', pass: input.integrity, reason: input.integrityReason ?? (input.integrity ? 'Required registered bytes match their reference hashes.' : 'Required bytes did not match the registered reference or could not be read.') },
    { name: 'operation', pass: supported, reason: supported ? 'Operation is supported by this prototype.' : 'Unsupported operation: ' + input.operation + '.' },
    { name: 'provenance', pass: input.provenance, reason: input.provenanceReason ?? (input.provenance ? 'Required provenance identified and chain validated.' : 'Required provenance fields or a valid chain are missing.') },
    { name: 'procedure', pass: input.procedural, reason: input.proceduralReason ?? (input.procedural ? 'Workflow prerequisites satisfied.' : 'Applicable workflow prerequisites are incomplete.') },
  ];
  return { gates, pass: gates.every(gate => gate.pass) };
}

