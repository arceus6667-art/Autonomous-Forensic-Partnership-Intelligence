import { baseline } from './analysis.ts';
import { decide } from './controller.ts';
import type { Decision } from './controller.ts';
import { digestBytes, encode, generate, parse } from './data.ts';
import { verifyIntegrity } from './integrity.ts';
import { observationKey, version } from './model.ts';
import type { Artifact, Config, Finding, Operation } from './model.ts';
import { appendOperation, fieldsRecorded, requiredProvenanceFields, validateChain } from './provenance.ts';
import { defaultWeights, ratio, reliabilityIndex } from './reliability.ts';
import { verifyCandidate, verificationVersion, independence } from './verification.ts';
import type { Outcome } from './verification.ts';
import type { Measures } from './reliability.ts';

export const configurations = ['Baseline rule-based analysis', 'Analysis with independent verification', 'Analysis with provenance tracking', 'Complete AFPI research workflow'] as const;
export type Configuration = typeof configurations[number];
export const studyVersion = 'AFPI isolated ablation runner 1.0.0';
export type StudyOptions = {
  dataset: Config; sizes: number[]; repetitions: number;
  method: 'all-rules' | 'missing-only' | 'duplicate-only'; verification: 'all-supported' | 'missing-only';
};
export type Counts = { tp: number; fp: number; fn: number; unsupported: number; reported: number; recorded: number; required: number; reproduced: number; evaluated: number };
export function metrics(counts: Counts) {
  const precision = ratio(counts.tp, counts.tp + counts.fp);
  const recall = ratio(counts.tp, counts.tp + counts.fn);
  return { precision, recall, f1: precision === null || recall === null ? null : ratio(2 * precision * recall, precision + recall),
    unsupportedRate: ratio(counts.unsupported, counts.reported), provenanceCompleteness: ratio(counts.recorded, counts.required),
    reproducibility: ratio(counts.reproduced, counts.evaluated),
  };
}
export const formulaDefinitions = {
  precision: 'TP / (TP + FP)', recall: 'TP / (TP + FN)', f1: '2 × precision × recall / (precision + recall)',
  unsupportedRate: 'Reported findings rejected, inconclusive, or unsupported by the independent reference assessment / reported findings',
  provenanceCompleteness: 'Populated required fields across the registration, analysis, and output events / required fields across those same three events',
  reproducibility: 'Exact canonical repeat signatures / union of the current and first repetition’s evaluated signatures for the same configuration and size. First repetition has no comparison.',
  explanation: 'Populated finding ID, artifact ID, record references, rule version, description, limitations checklist fields / required checklist fields',
  coverage: 'VERIFIED or REJECTED independent outcomes / candidate findings',
  verificationQuality: 'Verified findings / candidate findings, only when the configuration executes verification',
  escalation: 'Recorded escalation decisions / evaluated controller decisions, only when the controller is active',
};
export type Row = {
  configuration: Configuration; size: number; repetition: number; durationMs: number; counts: Counts; metrics: ReturnType<typeof metrics>;
  verification: Record<Outcome, number> | null; coverage: number | null; escalation: number | null; decision: Decision | null;
  reliability: ReturnType<typeof reliabilityIndex> | null; proxies: Measures | null; explanation: number | null;
  reported: string[]; observed: { key: string; fields: string[]; support: number[]; assessment: Outcome; workflowOutcome: Outcome | null }[];
  provenance: Operation[];
};
export type Study = {
  id: string; at: string; version: string; software: string; options: StudyOptions;
  methods: { analysis: string; verification: string; independence: string }; reliabilityWeights: typeof defaultWeights; formulas: typeof formulaDefinitions;
  datasets: { config: Config; digest: string; expected: string[] }[]; measurements: Row[]; limitations: string[];
};

export function validateStudyOptions(options: StudyOptions) {
  if (!Number.isInteger(options.repetitions) || options.repetitions < 2 || options.repetitions > 10 ||
      !Array.isArray(options.sizes) || options.sizes.length < 1 || options.sizes.length > 3 || new Set(options.sizes).size !== options.sizes.length ||
      options.sizes.some(size => !Number.isInteger(size) || size < 1 || size > 500) ||
      !['all-rules','missing-only','duplicate-only'].includes(options.method) || !['all-supported','missing-only'].includes(options.verification)) {
    throw new Error('Choose two to ten repetitions, one to three distinct sizes (1–500), and supported methods.');
  }
  generate(options.dataset);
}

const signature = (finding: Finding) => JSON.stringify([observationKey(finding), finding.support, [...finding.fields].sort()]);
const emptyVerification = () => ({ VERIFIED: 0, REJECTED: 0, INCONCLUSIVE: 0, NOT_SUPPORTED: 0 });

export async function runStudy(options: StudyOptions, onMeasurement?: (completed: number, total: number) => Promise<void> | void): Promise<Study> {
  validateStudyOptions(options);
  options = structuredClone(options);
  const id = 'STUDY-' + crypto.randomUUID();
  const at = new Date().toISOString();
  const measurements: Row[] = [];
  const datasets: Study['datasets'] = [];
  const total = options.sizes.length * options.repetitions * configurations.length;
  const activeVerification = options.verification === 'missing-only' ? ['missing'] : ['missing', 'duplicate'];

  for (const size of options.sizes) {
    const config = { ...options.dataset, count: size };
    const generated = generate(config);
    const bytes = new TextEncoder().encode(JSON.stringify(generated.rows));
    const digest = await digestBytes(bytes);
    const truth = new Map(generated.truth.map(item => [observationKey(item), JSON.stringify([item.support, [...item.fields].sort()])]));
    datasets.push({ config, digest, expected: [...truth.keys()] });
    const dataset = parse(bytes, 'json');
    const artifact: Artifact = { id: 'SYNTHETIC-' + config.seed + '-' + size, caseId: id, name: 'isolated-generator.json', format: 'json', mime: 'application/json', size: bytes.length, registered: at, digest, source: 'Isolated educational ablation fixture' };
    const firstRuns = new Map<Configuration, Set<string>>();
    const encoded = encode(bytes);
    for (let repetition = 1; repetition <= options.repetitions; repetition++) {
      for (let index = 0; index < configurations.length; index++) {
        const configuration = configurations[(index + repetition - 1) % configurations.length];
        const full = configuration === configurations[3];
        const trace = full || configuration === configurations[2];
        const recheck = full || configuration === configurations[1];
        const provenance: Operation[] = [];
        const record = (label: string, detail: string, methodVersion: string) => appendOperation(provenance, { caseId: id, label, detail, artifactIds: [artifact.id], methodVersion });
        const start = performance.now();
        if (trace) await record('Dataset registered', digest, studyVersion);
        const found = baseline.classify(dataset, artifact).findings.filter(finding => options.method === 'all-rules' || (options.method === 'missing-only' ? finding.kind === 'missing' : finding.kind === 'duplicate'));
        if (trace) await record('Rule analysis', found.length + ' candidates', baseline.version);
        const checked = recheck ? found.map(finding => verifyCandidate(finding, { artifactId: artifact.id, dataset }, activeVerification)) : null;
        const verification = checked?.reduce((counts, item) => { counts[item.outcome]++; return counts; }, emptyVerification()) ?? null;
        let decision: Decision | null = null;
        if (full) {
          const integrity = await verifyIntegrity({ artifactId: artifact.id, referenceHash: digest, original: encoded });
          const chain = await validateChain(provenance, { caseId: id, requireNewFields: true });
          decision = decide({
            governance: { operation: 'prepare-report', authorized: true, integrity: integrity.match, provenance: chain.valid && !!chain.count, procedural: true },
            humanApprovalRequired: !!checked?.some(item => item.outcome !== 'VERIFIED'),
            requiredVerificationMissing: checked === null,
            uncertaintyRequired: false, uncertainty: null, risk: null,
          });
        }
        // This AFPI configuration does not publish an autonomous report while waiting for review.
        const reported = decision && decision.outcome !== 'EXECUTE' ? [] : !checked ? found : found.filter((_, position) => checked[position].outcome === 'VERIFIED');
        if (trace) await record('Experimental output', reported.length + ' reported findings' + (decision ? ' · ' + decision.outcome : ''), decision?.version ?? (recheck ? verificationVersion : studyVersion));
        const durationMs = performance.now() - start;

        // Scoring is equally applied after timing, including to configurations without a verifier.
        const independent = found.map(finding => verifyCandidate(finding, { artifactId: artifact.id, dataset }));
        const reportedKeys = new Set(reported.map(observationKey));
        const correct = reported.filter(finding => truth.get(observationKey(finding)) === JSON.stringify([finding.support, [...finding.fields].sort()])).length;
        const unsupported = found.filter((finding, position) => reportedKeys.has(observationKey(finding)) && independent[position].outcome !== 'VERIFIED').length;
        const signatures = new Set(found.map(signature));
        const first = firstRuns.get(configuration);
        if (!first) firstRuns.set(configuration, signatures);
        const counts = { tp: correct, fp: reported.length - correct, fn: truth.size - correct, unsupported, reported: reported.length,
          recorded: provenance.reduce((sum, entry) => sum + fieldsRecorded(entry), 0), required: requiredProvenanceFields.length * 3,
          reproduced: first ? [...signatures].filter(key => first.has(key)).length : 0, evaluated: first ? new Set([...first, ...signatures]).size : 0 };
        const measured = metrics(counts);
        const explanation = ratio(found.reduce((sum, finding) => sum + [finding.id, finding.artifactId, finding.support.length, finding.method, finding.description, finding.limitations].filter(Boolean).length, 0), found.length * 6);
        const proxies: Measures | null = decision ? {
          provenance: measured.provenanceCompleteness, reproducibility: measured.reproducibility,
          explanation, verification: verification ? ratio(verification.VERIFIED, found.length) : null, confidence: null,
        } : null;
        const reliability = decision && proxies ? reliabilityIndex(proxies, defaultWeights, decision.governance) : null;
        measurements.push({ configuration, size, repetition, durationMs, counts, metrics: measured, verification,
          coverage: verification ? ratio(verification.VERIFIED + verification.REJECTED, found.length) : null,
          escalation: decision ? (decision.outcome === 'ESCALATE' ? 1 : 0) : null,
          decision, reliability, proxies, explanation, reported: reported.map(observationKey), provenance,
          observed: found.map((finding, position) => ({ key: observationKey(finding), fields: finding.fields, support: finding.support, assessment: independent[position].outcome, workflowOutcome: checked?.[position].outcome ?? null })),
        });
        await onMeasurement?.(measurements.length, total);
      }
    }
  }
  return { id, at, options, version: studyVersion, software: version, methods: { analysis: baseline.version, verification: verificationVersion, independence }, reliabilityWeights: { ...defaultWeights }, formulas: formulaDefinitions,
    datasets, measurements, limitations: [
      'Fictional generated records and two deterministic rule families only. Results do not establish real-world validity.',
      'Ablation occurs in this isolated runner on generator bytes and cannot disable controls in a research case.',
      'Scoring and dataset setup occur outside the measured interval. Timing depends on browser, hardware, scheduling, and runtime optimization. Configuration order rotates by repetition.',
      'The baseline, verification and provenance variants are counterfactual research configurations. Their outputs have no authority to enter a live research report.',
      'Reproducibility here is deterministic repeat agreement. The documented prototype proxies are uncalibrated, share parser assumptions, and do not establish methodological or evidentiary independence.',
      'The manuscript FRI is unavailable when a weighted component is unavailable, unless mandatory gates set it to zero. The illustrative variant renormalizes weights across available components. There are no calibrated confidence values.',
    ] };
}

export function studyCsv(study: Study) {
  const fields = ['studyId', 'seed', 'size', 'repetition', 'configuration', 'durationMs', 'tp', 'fp', 'fn', 'precision', 'recall', 'f1', 'unsupportedRate', 'provenanceCompleteness', 'reproducibility', 'verified', 'rejected', 'inconclusive', 'notSupported', 'coverage', 'escalation', 'decision', 'confidence', 'manuscriptFRI', 'illustrativeFRI', 'dateUTC', 'software', 'runner', 'analysisMethod', 'analysisVersion', 'verificationConfig', 'verificationVersion', 'missingTarget', 'duplicateTarget', 'datasetHash', 'observations', 'reportedKeys'] as const;
  const quote = (value: string | number | null | undefined) => '"' + String(value ?? 'N/A').replace(/"/g, '""') + '"';
  return [fields.join(','), ...study.measurements.map(row => [
    study.id, study.options.dataset.seed, row.size, row.repetition, row.configuration, row.durationMs, row.counts.tp, row.counts.fp, row.counts.fn,
    row.metrics.precision, row.metrics.recall, row.metrics.f1, row.metrics.unsupportedRate, row.metrics.provenanceCompleteness, row.metrics.reproducibility,
    row.verification?.VERIFIED, row.verification?.REJECTED, row.verification?.INCONCLUSIVE, row.verification?.NOT_SUPPORTED,
    row.coverage, row.escalation, row.decision?.outcome, null, row.reliability?.fri, row.reliability?.illustrative,
    study.at, study.software, study.version, study.options.method, study.methods.analysis, study.options.verification, study.methods.verification,
    study.options.dataset.missing, study.options.dataset.duplicates, study.datasets.find(item => item.config.count === row.size)?.digest,
    JSON.stringify(row.observed), JSON.stringify(row.reported),
  ].map(quote).join(','))].join('\r\n') + '\r\n';
}

