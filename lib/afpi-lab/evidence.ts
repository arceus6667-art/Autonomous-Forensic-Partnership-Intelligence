import { artifactFormat, artifactMime, decode, digestBytes, encode, generate, parse } from './data.ts';
import type { Artifact, Config, LabState } from './model.ts';
export type RegistrationInput = { caseId: string; authorized: boolean; fileName: string; bytes: Uint8Array<ArrayBuffer>; source: string; config?: Config };
const id = (prefix: string) => prefix + '-' + crypto.randomUUID();
const now = () => new Date().toISOString();
export function getArtifact(state: LabState, artifactId: string) {
  const artifact = state.artifacts.find(item => item.id === artifactId);
  if (!artifact) throw new Error('Select a registered artifact.');
  return artifact;
}
export async function registerEvidence(state: Pick<LabState, "artifacts" | "originals">, request: RegistrationInput) {
  const { caseId, authorized, fileName, bytes, source, config } = request;
  if (!authorized) throw new Error('Declare authorization for synthetic research before registering artifacts.');
  if (state.artifacts.length >= 40 || state.artifacts.filter(item => item.caseId === caseId).length >= 10) throw new Error('Workspace limit: 40 artifacts total and 10 per case.');
  if (!source.trim()) throw new Error('Describe the fictional or synthetic source.');
  const format = artifactFormat(fileName);
  const parsed = parse(bytes, format);
  const generated = config ? generate(config) : undefined;
  if (generated && JSON.stringify(parsed.rows) !== JSON.stringify(generated.rows)) throw new Error('The dataset does not match its generator configuration.');
  const artifact: Artifact = {
    id: id('ART'), caseId, name: fileName, format, mime: artifactMime(format), size: bytes.length,
    registered: now(), digest: await digestBytes(bytes), source: source.trim(), config, truth: generated?.truth,
  };
  state.originals[artifact.id] = encode(bytes);
  state.artifacts.push(artifact);
  return artifact;
}
export function evidenceInput(state: LabState, artifact: Artifact) { return parse(decode(state.originals[artifact.id]), artifact.format); }
export async function verifiedInput(state: LabState, artifact: Artifact) {
  const bytes = decode(state.originals[artifact.id]);
  if (await digestBytes(bytes) !== artifact.digest) throw new Error('Integrity gate blocked access to changed registered bytes.');
  return parse(bytes, artifact.format);
}
