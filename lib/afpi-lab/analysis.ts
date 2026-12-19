import { method } from './model.ts';
import type { AnalysisSummary, Artifact, Finding, Observation } from './model.ts';
import type { Parsed, Row } from './data.ts';
import { displayOutcome, verifyCandidate } from './verification.ts';

function values(fields: string[], row: Row) {
  return fields.map(field => Object.hasOwn(row, field) ? row[field] : '');
}
function canonical(fields: string[], row: Row) { return JSON.stringify(values(fields, row)); }
const limitations = 'Results depend on exact normalized field equality and the selected schema. Repeated rows can be legitimate. These rules make no causal or identity inference.';

export interface AnalysisProvider {
  version: string;
  classify(dataset: Parsed, artifact: Artifact): { findings: Finding[]; summary: AnalysisSummary };
}
export const baseline: AnalysisProvider = {
  version: method,
  classify({ rows, fields, structured }, artifact) {
    const observed = new Map<string, number>();
    const categories = new Map<string, number>();
    const chronological: AnalysisSummary['chronological'] = [];
    const findings: Finding[] = [];
    function add(item: Observation, description: string) {
      findings.push({ ...item, id: artifact.id + ':' + item.kind + ':' + item.record, artifactId: artifact.id, description, method, limitations, verification: 'Pending' });
    }
    for (const [index, row] of rows.entries()) {
      const record = index + 1;
      const category = row.event || row.status || 'Uncategorized';
      categories.set(category, (categories.get(category) ?? 0) + 1);
      if (row.timestamp && Number.isFinite(Date.parse(row.timestamp))) chronological.push({ record, timestamp: new Date(row.timestamp).toISOString() });
      const missing = fields.filter(field => !Object.hasOwn(row, field) || row[field] === '');
      if (missing.length) add({ kind: 'missing', record, support: [record], fields: missing }, 'Missing fields in record ' + record + ': ' + missing.join(', '));
      const key = canonical(fields, row);
      const first = observed.get(key);
      if (first !== undefined) add({ kind: 'duplicate', record, support: [first, record], fields: [] }, 'Record ' + record + ' duplicates record ' + first + '.');
      else observed.set(key, record);
    }
    chronological.sort((a, b) => a.timestamp.localeCompare(b.timestamp) || a.record - b.record);
    return { findings, summary: { artifactId: artifact.id, count: rows.length, categories: [...categories], chronological, invalidTimestamps: fields.includes('timestamp') ? rows.length - chronological.length : 0, structured } };
  },
};

export function crossCheck(dataset: Parsed, finding: Finding) {
  const result = verifyCandidate(finding, { artifactId: finding.artifactId, dataset });
  return { result: displayOutcome[result.outcome], details: result.details };
}
