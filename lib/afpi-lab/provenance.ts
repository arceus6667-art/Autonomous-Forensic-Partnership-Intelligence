import { digestBytes } from './data.ts';
import type { Operation } from './model.ts';
import type { Decision } from './controller.ts';

const genesis = '0'.repeat(64);
const utf8 = new TextEncoder();
export const provenanceVersion = 'AFPI local provenance 2.0.0';
export const requiredProvenanceFields = ['recordId', 'caseId', 'operationType', 'artifactIds', 'at', 'actorId', 'methodVersion', 'previous', 'digest'] as const;
const hash = /^[a-f0-9]{64}$/;
export type OperationInput = { caseId: string; label: string; detail: string; artifactIds?: string[]; operationType?: string; actorId?: string; methodVersion?: string; decision?: Decision };
type UnsignedOperation = Omit<Operation, 'digest'>;

function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value !== null && typeof value === 'object') {
    const data = value as Record<string, unknown>;
    return '{' + Object.keys(data).filter(key => data[key] !== undefined).sort().map(key => JSON.stringify(key) + ':' + canonical(data[key])).join(',') + '}';
  }
  return JSON.stringify(value) ?? 'null';
}

function fingerprint(entry: UnsignedOperation) {
  const data = entry.schema === 2
    ? canonical(['AFPI laboratory ledger v2', entry.seq, entry.recordId, entry.caseId, entry.operationType, entry.artifactIds, entry.at, entry.actorId, entry.methodVersion, entry.previous, entry.label, entry.detail, entry.decision ?? null])
    : JSON.stringify(['AFPI laboratory ledger v1', entry.seq, entry.at, entry.label, entry.detail, entry.artifactIds, entry.previous]);
  return digestBytes(utf8.encode(data));
}

export async function appendOperation(chain: Operation[], input: OperationInput) {
  const entry: UnsignedOperation = {
    schema: 2, seq: chain.length + 1, recordId: 'OP-' + crypto.randomUUID(), caseId: input.caseId,
    operationType: input.operationType ?? input.label, artifactIds: [...(input.artifactIds ?? [])],
    at: new Date().toISOString(), actorId: input.actorId ?? 'afpi-browser-service',
    methodVersion: input.methodVersion ?? provenanceVersion, previous: chain.at(-1)?.digest ?? genesis,
    label: input.label, detail: input.detail, ...(input.decision ? { decision: input.decision } : {}),
  };
  const operation: Operation = { ...entry, digest: await fingerprint(entry) };
  chain.push(operation);
  return operation;
}

export function fieldsRecorded(entry: Operation) {
  return requiredProvenanceFields.filter(key => {
    const value = entry[key];
    if (key === 'artifactIds') return Array.isArray(value) && value.every(id => typeof id === 'string' && id.trim());
    if (typeof value !== 'string' || !value.trim()) return false;
    if (key === 'previous' || key === 'digest') return hash.test(value);
    if (key === 'at') return Number.isFinite(Date.parse(value));
    return true;
  }).length;
}

export async function validateChain(chain: readonly Operation[], options: { caseId?: string; expectedHead?: string; requireNewFields?: boolean } = {}) {
  let previous = genesis;
  let count = 0;
  let reason = '';
  for (const entry of chain) {
    if (entry.schema !== undefined && entry.schema !== 2) { reason = 'Unrecognized provenance format.'; break; }
    if ((entry.schema === 2 || options.requireNewFields) && fieldsRecorded(entry) !== requiredProvenanceFields.length) { reason = 'Required provenance fields are missing.'; break; }
    if (entry.schema === 2 && options.caseId && entry.caseId !== options.caseId) { reason = 'The record belongs to a different case.'; break; }
    if (entry.seq !== count + 1 || entry.previous !== previous) { reason = 'A record is missing, reordered, or linked to the wrong predecessor.'; break; }
    if (await fingerprint(entry) !== entry.digest) { reason = 'Stored record hash does not match its canonical content.'; break; }
    previous = entry.digest;
    count++;
  }
  if (!reason && options.expectedHead && options.expectedHead !== previous) reason = 'The expected head does not match. The tail may be missing.';
  return { valid: !reason, count, total: chain.length, firstInvalid: reason ? count + 1 : null, reason };
}

export async function syntheticChain() {
  const chain: Operation[] = [];
  for (const label of ['Synthetic registration', 'Synthetic integrity check', 'Synthetic review']) {
    await appendOperation(chain, { caseId: 'SYNTHETIC-PROVENANCE-DEMO', label, detail: 'Fictional educational record.', artifactIds: ['SYNTHETIC-ARTIFACT'] });
  }
  return chain;
}

