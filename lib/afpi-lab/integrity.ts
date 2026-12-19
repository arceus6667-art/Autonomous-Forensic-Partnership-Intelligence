import { decode, digestBytes } from './data.ts';
import type { Integrity } from './model.ts';

export const integrityVersion = 'SHA-256 integrity 1.1.0';
export type IntegrityInput = { artifactId: string; referenceHash: string; original?: string; comparison?: Integrity['comparison'] };

export async function verifyIntegrity(input: IntegrityInput): Promise<Integrity> {
  const checked = new Date().toISOString();
  const comparison = input.comparison ?? 'registered';
  try {
    if (!input.original) throw new Error('Registered bytes are missing.');
    if (!/^[a-f0-9]{64}$/.test(input.referenceHash)) throw new Error('The stored reference hash is invalid.');
    const original = decode(input.original);
    const bytes = comparison === 'changed-copy' ? new Uint8Array([...original, 32]) : original;
    const calculatedHash = await digestBytes(bytes);
    const match = calculatedHash === input.referenceHash;
    return { artifactId: input.artifactId, referenceHash: input.referenceHash, calculatedHash, observed: calculatedHash, checked, match, result: match ? 'MATCH' : 'MISMATCH', comparison };
  } catch (error) {
    return { artifactId: input.artifactId, referenceHash: input.referenceHash, calculatedHash: null, observed: '', checked, match: false, result: 'ERROR', comparison, error: error instanceof Error ? error.message : 'Hash verification failed.' };
  }
}

