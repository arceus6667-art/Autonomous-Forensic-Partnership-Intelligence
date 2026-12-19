import { artifactFormat, checkConfig, decode, digestBytes, generate, parse } from './data.ts';
import { validateChain as inspectChain } from './provenance.ts';
import { configurations, validateStudyOptions } from './study.ts';
import type { Study, StudyOptions } from './study.ts';
import { maxBytes } from './model.ts';
import type { LabState, Operation } from './model.ts';

const databaseName = 'AFPI-Lab';
const meta = 'workspace';
const files = 'original-byte-representations';
export const maxSessionBytes = 32 * 1024 * 1024;

function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(meta);
      request.result.createObjectStore(files);
    };
    request.onerror = () => reject(request.error ?? new Error('IndexedDB could not open.'));
    request.onblocked = () => reject(new Error('Close other AFPI Lab tabs to update local storage.'));
    request.onsuccess = () => resolve(request.result);
  });
}
export async function load(): Promise<LabState | null> {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction([meta, files], 'readonly');
      const state = transaction.objectStore(meta).get('active');
      const originals = transaction.objectStore(files).get('active');
      transaction.oncomplete = () => resolve(state.result ? { ...state.result, originals: originals.result ?? {} } : null);
      transaction.onabort = () => reject(transaction.error ?? new Error('Local storage read failed.'));
    });
  } finally { db.close(); }
}
export async function persist(state: LabState, expected: number) {
  const db = await open();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([meta, files], 'readwrite');
      const store = transaction.objectStore(meta);
      const request = store.get('active');
      let conflict = false;
      request.onsuccess = () => {
        if ((request.result?.revision ?? 0) !== expected) {
          conflict = true;
          transaction.abort();
          return;
        }
        const { originals, ...metadata } = state;
        store.put(metadata, 'active');
        transaction.objectStore(files).put(originals, 'active');
      };
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(conflict ? new Error('Another tab changed this workspace. Reload the lab before continuing.') : transaction.error ?? new Error('Local storage write failed.'));
    });
  } finally { db.close(); }
}

type Dictionary = Record<string, unknown>;
const object = (value: unknown): value is Dictionary => !!value && typeof value === 'object' && !Array.isArray(value);
const strings = (value: unknown, limits = 5000): value is string => typeof value === 'string' && value.length <= limits;
const when = (value: unknown) => strings(value, 40) && Number.isFinite(Date.parse(value));
const hex = (value: unknown) => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
const list = (value: unknown, cap: number): value is unknown[] => Array.isArray(value) && value.length <= cap;
const textList = (value: unknown, cap: number) => list(value, cap) && value.every(item => strings(item, 200));
const integer = (value: unknown, lower: number, upper: number) => typeof value === 'number' && Number.isSafeInteger(value) && value >= lower && value <= upper;
const ref = (value: unknown, prefix: string): value is string => typeof value === 'string' && value.startsWith(prefix + '-') && /^[A-Z]+-[a-f0-9-]{36}$/.test(value);
const reject = (): never => { throw new Error('Invalid or incomplete AFPI Lab session archive.'); };
const observationShape = (value: unknown) => object(value) && (value.kind === 'missing' || value.kind === 'duplicate') && integer(value.record, 1, 500) && list(value.support, 2) && value.support.every(item => integer(item, 1, 500)) && textList(value.fields, 64);
const findingShape = (value: unknown) => object(value) && observationShape(value) && ref(value.artifactId, 'ART') && strings(value.id, 160) && strings(value.description) && strings(value.method, 120) && strings(value.limitations) && ['Pending','Verified','Rejected','Inconclusive','Not supported'].includes(String(value.verification));
const summaryShape = (value: unknown) => object(value) && ref(value.artifactId, 'ART') && integer(value.count, 1, 500) && integer(value.invalidTimestamps, 0, 500) && typeof value.structured === 'boolean' && list(value.categories, 500) && value.categories.every(item => list(item, 2) && item.length === 2 && strings(item[0], maxBytes) && integer(item[1], 1, 500)) && list(value.chronological, 500) && value.chronological.every(item => object(item) && integer(item.record, 1, 500) && when(item.timestamp));
const reviewShape = (value: unknown) => object(value) && strings(value.findingId, 160) && when(value.at) && strings(value.note, 4000) && ['Approve','Reject','Re-verify'].includes(String(value.decision));
const checkShape = (value: unknown) => object(value) && strings(value.findingId, 160) && when(value.at) && strings(value.details) && ['Verified','Rejected','Inconclusive','Not supported'].includes(String(value.result)) && (value.outcome === undefined || ['VERIFIED','REJECTED','INCONCLUSIVE','NOT_SUPPORTED'].includes(String(value.outcome)));

function validDecision(value: unknown) {
  if (!object(value) || !['STOP','VERIFY','ESCALATE','EXECUTE'].includes(String(value.outcome)) || !strings(value.explanation, 10000) ||
      !strings(value.version, 120) || !strings(value.governanceVersion, 120) || !object(value.governance) || !object(value.inputs) ||
      !object(value.thresholds) || !list(value.governance.gates, 5) || value.governance.gates.length !== 5 || typeof value.governance.pass !== 'boolean') return false;
  const names = new Set(['authorization', 'integrity', 'operation', 'provenance', 'procedure']);
  return value.governance.gates.every(gate => object(gate) && typeof gate.name === 'string' && names.delete(gate.name) &&
    typeof gate.pass === 'boolean' && strings(gate.reason, 10000));
}
async function ledger(value: unknown, caseId?: string) {
  if (!list(value, 5000) || !value.every(item => object(item) && integer(item.seq, 1, 5000) && when(item.at) && strings(item.label, 120) && strings(item.detail, 10000) && textList(item.artifactIds, 40) && hex(item.previous) && hex(item.digest) && (item.decision === undefined || validDecision(item.decision)))) return false;
  return (await inspectChain(value as Operation[], { caseId })).valid;
}

export async function readSession(value: unknown): Promise<LabState> {
  if (!object(value) || value.type !== 'afpi-lab-session' || !object(value.workspace)) return reject();
  const workspace = value.workspace;
  if (workspace.schema !== 1 || !list(workspace.cases, 40) || !list(workspace.artifacts, 40) || !list(workspace.integrity, 5000) || !list(workspace.runs, 40) || !list(workspace.experiments, 2000) ||
      !object(workspace.originals) || !object(workspace.journal) || !object(workspace.reports)) return reject();
  const state = workspace as unknown as LabState;
  const cases = new Set<string>();
  const artifacts = new Map<string, string>();
  for (const item of state.cases) {
    if (!object(item) || !ref(item.id, 'CASE') || cases.has(item.id) || !when(item.created) || ![item.name,item.objective,item.description,item.dataset,item.notes].every(field => strings(field, 4000)) || typeof item.authorized !== 'boolean' || typeof item.escalates !== 'boolean') return reject();
    cases.add(item.id);
  }
  for (const item of state.artifacts) {
    if (!object(item) || !ref(item.id, 'ART') || artifacts.has(item.id) || !cases.has(item.caseId) || !strings(item.name, 255) ||
        !hex(item.digest) || !when(item.registered) || !strings(item.mime, 100) || !strings(item.source, 4000) || !integer(item.size, 1, maxBytes)) return reject();
    if (artifactFormat(item.name) !== item.format) return reject();
    const bytes = state.originals[item.id];
    if (!strings(bytes, Math.ceil(maxBytes * 4 / 3) + 4)) return reject();
    const decoded = decode(bytes);
    if (decoded.length !== item.size || await digestBytes(decoded) !== item.digest) return reject();
    const records = parse(decoded, item.format).rows;
    if (item.config) checkConfig(item.config);
    if ((item.truth && (!item.config || !list(item.truth, 1000) || !item.truth.every(observationShape))) || (item.config && !item.truth)) return reject();
    if (item.config) {
      const reference = generate(item.config);
      if (JSON.stringify(reference.rows) !== JSON.stringify(records) || JSON.stringify(reference.truth) !== JSON.stringify(item.truth)) return reject();
    }
    artifacts.set(item.id, item.caseId);
  }
  if (Object.keys(state.originals).length !== artifacts.size) return reject();
  if (!state.integrity.every(item => object(item) && artifacts.has(item.artifactId) && when(item.checked) && (hex(item.observed) || (item.result === 'ERROR' && item.observed === '' && strings(item.error))) && typeof item.match === 'boolean' && ['registered','changed-copy'].includes(item.comparison))) return reject();
  const seen = new Set<string>();
  for (const run of state.runs) {
    if (!object(run) || !cases.has(run.caseId) || seen.has(run.caseId) || !integer(run.stage, 0, 7) || !textList(run.artifactIds, 10) || !run.artifactIds.length || run.artifactIds.some(id => artifacts.get(id) !== run.caseId) ||
        !list(run.findings, 10000) || !run.findings.every(item => findingShape(item) && run.artifactIds.includes(item.artifactId)) ||
        !list(run.summaries, 10) || !run.summaries.every(summaryShape) ||
        !list(run.checks, 10000) || !run.checks.every(checkShape) ||
        !list(run.reviews, 10000) || !run.reviews.every(reviewShape) ||
        !textList(run.referrals, 10000)) return reject();
    const findingIds = new Set(run.findings.map(finding => finding.id));
    if (findingIds.size !== run.findings.length || run.referrals.some(id => !findingIds.has(id)) || [...run.checks, ...run.reviews].some(item => !findingIds.has(item.findingId))) return reject();
    seen.add(run.caseId);
  }
  for (const [caseId, chain] of Object.entries(state.journal)) {
    if (!cases.has(caseId) || !await ledger(chain, caseId)) return reject();
  }
  for (const [caseId, reports] of Object.entries(state.reports)) {
    if (!cases.has(caseId) || !list(reports, 1000) || !reports.every(item => object(item) && ref(item.id, 'REPORT') && when(item.at) && strings(item.text, maxSessionBytes) && strings(item.snapshot, maxSessionBytes) && list(item.findings, 10000) && item.findings.every(findingShape))) return reject();
  }
  for (const item of state.experiments) {
    if (!object(item) || !ref(item.id, 'EXP') || artifacts.get(item.artifactId) !== item.caseId ||
        !['A','B','C'].includes(item.mode) || !when(item.at) || !hex(item.datasetDigest) || !strings(item.objective, 4000) ||
        ![item.durationMs,item.correct,item.incorrect,item.missing,item.verifications,item.reviews,item.provenance].every(field => typeof field === 'number' && Number.isFinite(field) && field >= 0) ||
        item.provenance > 1 || !textList(item.detected, 1000) || !list(item.referrals, 1000) || item.referrals.length !== item.reviews || !item.referrals.every(referral => object(referral) && strings(referral.findingId, 160) && strings(referral.reason)) || !await ledger(item.chain, item.caseId)) return reject();
  }
  return {
    schema: 1, revision: 0, cases: state.cases, artifacts: state.artifacts, integrity: state.integrity, runs: state.runs,
    journal: state.journal, reports: state.reports, experiments: state.experiments, studies: await importStudies(workspace.studies), originals: state.originals,
  };
}


function numeric(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}
async function importStudies(value: unknown): Promise<Study[]> {
  if (value === undefined) return [];
  if (!list(value, 8)) return reject();
  const result: Study[] = [];
  for (const item of value) {
    if (!object(item) || !ref(item.id, 'STUDY') || !when(item.at) || !strings(item.software, 60) || !strings(item.version, 120) ||
        !object(item.options) || !object(item.methods) || !['analysis','verification','independence'].every(key => strings((item.methods as Dictionary)[key])) ||
        !object(item.formulas) || !list(item.limitations, 15) || !item.limitations.every(note => strings(note, 3000)) || !list(item.measurements, 120) || !list(item.datasets, 3)) return reject();
    const options = item.options as unknown as StudyOptions;
    validateStudyOptions(options);
    if (item.measurements.length !== options.sizes.length * options.repetitions * configurations.length || item.datasets.length !== options.sizes.length) return reject();
    for (const dataset of item.datasets) {
      if (!object(dataset) || !object(dataset.config) || !hex(dataset.digest) || !textList(dataset.expected, 1000)) return reject();
      const size = (dataset.config as Dictionary).count;
      if (typeof size !== 'number' || !options.sizes.includes(size)) return reject();
      const expected = generate({ ...options.dataset, count: size });
      const bytes = new TextEncoder().encode(JSON.stringify(expected.rows));
      if (await digestBytes(bytes) !== dataset.digest || JSON.stringify(expected.truth.map(entry => entry.kind + ':' + entry.record)) !== JSON.stringify(dataset.expected)) return reject();
    }
    const seen = new Set<string>();
    for (const row of item.measurements) {
      if (!object(row) || !configurations.some(name => name === row.configuration) || typeof row.size !== 'number' || !options.sizes.includes(row.size) ||
          !integer(row.repetition, 1, options.repetitions) || !numeric(row.durationMs) || !object(row.counts) || !object(row.metrics) ||
          !['tp','fp','fn','unsupported','reported','recorded','required','reproduced','evaluated'].every(key => numeric((row.counts as Dictionary)[key])) ||
          !['precision','recall','f1','unsupportedRate','provenanceCompleteness','reproducibility'].every(key => (row.metrics as Dictionary)[key] === null || numeric((row.metrics as Dictionary)[key])) ||
          (row.verification !== null && (!object(row.verification) || !['VERIFIED','REJECTED','INCONCLUSIVE','NOT_SUPPORTED'].every(key => numeric((row.verification as Dictionary)[key])))) ||
          (row.reliability !== null && (!object(row.reliability) || !textList(row.reliability.excluded, 5) || !['fri','illustrative'].every(key => (row.reliability as Dictionary)[key] === null || numeric((row.reliability as Dictionary)[key])))) ||
          ![row.escalation,row.coverage].every(number => number === null || numeric(number)) || !textList(row.reported, 1000) ||
          !list(row.observed, 1000) || (row.decision !== null && !validDecision(row.decision)) || !await ledger(row.provenance, item.id)) return reject();
      const key = row.size + ':' + row.repetition + ':' + row.configuration;
      if (seen.has(key)) return reject();
      seen.add(key);
    }
    result.push(item as unknown as Study);
  }
  return result;
}