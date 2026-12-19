import { maxBytes, maxRecords, requiredFields } from './model.ts';
import type { Config, Format, Observation } from './model.ts';

export type Row = Record<string, string>;
export type Parsed = { rows: Row[]; fields: string[]; structured: boolean };
const mimeTypes = { json: 'application/json', csv: 'text/csv', log: 'text/plain', txt: 'text/plain' };
const formats = Object.keys(mimeTypes);
const events = {
  application: ['started', 'settings_saved', 'stopped'],
  file: ['document_created', 'metadata_read', 'document_archived'],
  system: ['status_ready', 'status_waiting', 'status_recovered'],
  verification: ['sample_registered', 'checksum_compared', 'record_reviewed'],
  document: ['draft_created', 'classification_set', 'draft_revised'],
} as const;

export function checkConfig(config: Config) {
  const start = Date.parse(config.start);
  const end = Date.parse(config.end);
  if (!Number.isInteger(config.count) || config.count < 1 || config.count > maxRecords ||
      !Number.isSafeInteger(config.seed) || config.seed < 0 || config.seed > 0xffffffff ||
      !Number.isFinite(start) || !Number.isFinite(end) || start > end || !Object.hasOwn(events, config.type) ||
      [config.missing, config.duplicates].some(value => !Number.isFinite(value) || value < 0 || value > 100)) {
    throw new Error('Use 1–500 records, a seed between 0 and 4294967295, percentages from 0 to 100, and a valid timestamp range.');
  }
}

export function generate(config: Config) {
  checkConfig(config);
  const start = Date.parse(config.start);
  const end = Date.parse(config.end);
  let seed = config.seed >>> 0;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const duplicateCount = Math.min(config.count - 1, Math.round(config.count * config.duplicates / 100));
  const originals = config.count - duplicateCount;
  const missingCount = Math.min(originals, Math.round(config.count * config.missing / 100));
  const indexes = Array.from({ length: originals }, (_, i) => i);
  for (let i = indexes.length - 1; i > 0; i--) {
    const target = Math.floor(random() * (i + 1));
    [indexes[i], indexes[target]] = [indexes[target], indexes[i]];
  }
  const missing = new Set(indexes.slice(0, missingCount));
  const list = events[config.type];
  const rows: Row[] = Array.from({ length: originals }, (_, i) => ({
    id: 'SYN-' + (i + 1), timestamp: new Date(start + Math.floor((end - start) * random())).toISOString(),
    device: 'DEVICE-' + (1 + Math.floor(random() * 8)), event: list[Math.floor(random() * list.length)],
    status: missing.has(i) ? '' : 'educational',
  }));
  const truth: Observation[] = [];
  for (const [index, row] of rows.entries()) if (!row.status) truth.push({ kind: 'missing', record: index + 1, support: [index + 1], fields: ['status'] });
  for (let index = 0; index < duplicateCount; index++) {
    const source = Math.floor(random() * originals);
    const record = rows.length + 1;
    rows.push({ ...rows[source] });
    truth.push({ kind: 'duplicate', record, support: [source + 1, record], fields: [] });
    if (!rows[source].status) truth.push({ kind: 'missing', record, support: [record], fields: ['status'] });
  }
  return { rows, truth };
}

export { digestBytes } from '../sha256.ts';
export function encode(bytes: Uint8Array) {
  return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''));
}
export function decode(value: string) {
  return Uint8Array.from(atob(value), char => char.charCodeAt(0));
}
export function artifactFormat(name: string): Format {
  const extension = name.toLowerCase().split('.').at(-1) ?? '';
  if (!name.includes('.') || !formats.includes(extension) || /\.(exe|dll|bat|cmd|ps1|sh|js|vbs|py|html|msi)\./i.test(name)) {
    throw new Error('Choose a TXT, JSON, CSV, or synthetic .log file.');
  }
  return extension as Format;
}
export function artifactMime(format: Format) { return mimeTypes[format]; }

function csv(text: string): string[][] {
  const result: string[][] = [];
  let line: string[] = [];
  let value = '';
  let quoted = false;
  let closed = false;
  function endField() { line.push(value); value = ''; closed = false; if (line.length > 64) throw new Error('A record exceeds 64 fields.'); }
  function endLine() { endField(); if (line.some(Boolean)) result.push(line); line = []; }
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { value += '"'; i++; }
      else if (char === '"') { quoted = false; closed = true; }
      else value += char;
    } else if (char === ',') endField();
    else if (char === '\r' || char === '\n') { if (char === '\r' && text[i + 1] === '\n') i++; endLine(); }
    else if (closed) throw new Error('Unexpected text after a quoted CSV field.');
    else if (char === '"') {
      if (value) throw new Error('Unexpected quote in a CSV field.');
      quoted = true;
    } else value += char;
  }
  if (quoted) throw new Error('Unclosed CSV quote.');
  if (line.length || value || closed) endLine();
  return result;
}
const primitives = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value).trim();
  throw new Error('Use flat records with text, numbers, booleans, or null.');
};

export function parse(bytes: Uint8Array, format: Format): Parsed {
  if (!bytes.length || bytes.length > maxBytes) throw new Error('Files must contain 1–131,072 bytes.');
  let text: string;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { throw new Error('Files must contain valid UTF-8 text.'); }
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text) || /^\s*(?:#!|<\?php|<\s*(?:!doctype|html|script|svg)\b|MZ\b|\[autorun\]|@echo\s+off|-----BEGIN )/i.test(text)) {
    throw new Error('Executable, script-like, or binary input is unsupported.');
  }
  if ((format === 'txt' || format === 'log') && /^\s*(?:console\.(?:log|error)\s*\(|(?:const|let|var)\s+\w+\s*=|(?:function|def)\s+\w+\s*\(|param\s*\(|Write-Host\s|import\s+\w+\s+from\s|powershell(?:\.exe)?\s)/i.test(text)) {
    throw new Error('Recognized script syntax is unsupported in synthetic text files.');
  }
  let rows: Row[];
  let fieldList: string[] = [];
  if (format === 'json') {
    const raw: unknown = JSON.parse(text);
    if (!Array.isArray(raw)) throw new Error('JSON must be an array of flat records.');
    rows = raw.map(row => {
      if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error('JSON must contain flat record objects.');
      const entries = Object.entries(row);
      if (entries.length > 64 || entries.some(([key]) => !key.trim() || key.length > 80)) throw new Error('Use at most 64 field names of 1–80 characters per row.');
      return Object.fromEntries(entries.map(([key, value]) => [key, primitives(value)]));
    });
  } else if (format === 'csv') {
    const [header, ...data] = csv(text);
    fieldList = header?.map(value => value.trim()) ?? [];
    if (!fieldList.length || fieldList.some(value => !value || value.length > 80) || new Set(fieldList).size !== fieldList.length) throw new Error('CSV needs a header with unique, non-empty field names.');
    rows = data.map(entry => {
      if (entry.length > fieldList.length) throw new Error('A CSV record has more fields than the header.');
      return Object.fromEntries(fieldList.map((key, i) => [key, (entry[i] ?? '').trim()]));
    });
  } else {
    const lines = text.split(/\r?\n/).filter(line => line.trim());
    if (format === 'log') {
      fieldList = [...requiredFields];
      rows = lines.map(line => {
        const values = line.split('|');
        if (values.length !== 5) throw new Error('Each synthetic log line must use id|timestamp|device|event|status.');
        return Object.fromEntries(fieldList.map((key, i) => [key, values[i].trim()]));
      });
    } else {
      fieldList = ['message'];
      rows = lines.map(message => ({ message: message.trim() }));
    }
  }
  if (!rows.length || rows.length > maxRecords) throw new Error('Files must contain 1–500 records.');
  const union = [...new Set([...fieldList, ...rows.flatMap(row => Object.keys(row))])].sort();
  if (union.length > 64) throw new Error('A dataset supports at most 64 distinct fields.');
  const fields = union.includes('id') && union.includes('event') && union.includes('timestamp') ? [...new Set([...requiredFields, ...union])] : union;
  if (!fields.length) throw new Error('At least one structured field is required.');
  return { rows, fields, structured: format !== 'txt' };
}

