import type { Report } from './model.ts';

function ascii(text: string) {
  return text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e\n]/gu, char => char === '\t' || char === '\r' ? ' ' : '[U+' + char.codePointAt(0)!.toString(16).toUpperCase() + ']');
}
function wrap(line: string) {
  const lines = [];
  while (line.length > 92) {
    const boundary = line.lastIndexOf(' ', 92);
    const cut = boundary > 35 ? boundary : 92;
    lines.push(line.slice(0, cut));
    line = line.slice(cut).trimStart();
  }
  lines.push(line);
  return lines;
}
export function reportPdf(text: string) {
  const lines = ascii(text).split('\n').flatMap(wrap);
  const objects: string[] = ['<< /Type /Catalog /Pages 2 0 R >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>'];
  const pages: number[] = [];
  const escape = (line: string) => line.replace(/[\\()]/g, '\\$&');
  for (let offset = 0; offset < lines.length; offset += 52) {
    const index = objects.length + 1;
    pages.push(index);
    const commands = 'BT /F1 9 Tf 13 TL 42 747 Td\n' + lines.slice(offset, offset + 52).map(line => '(' + escape(line) + ') Tj T*').join('\n') + '\nET';
    objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ' + (index + 1) + ' 0 R >>', '<< /Length ' + commands.length + ' >>\nstream\n' + commands + '\nendstream');
  }
  objects[1] = '<< /Type /Pages /Count ' + pages.length + ' /Kids [' + pages.map(page => page + ' 0 R').join(' ') + '] >>';
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const [index, object] of objects.entries()) {
    offsets.push(pdf.length);
    pdf += (index + 1) + ' 0 obj\n' + object + '\nendobj\n';
  }
  const xref = pdf.length;
  return pdf + 'xref\n0 ' + offsets.length + '\n0000000000 65535 f \n' + offsets.slice(1).map(offset => String(offset).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
}
function cell(value: string) {
  const safe = /^[\s]*[=+\-@]/.test(value) ? "'" + value : value;
  return '"' + safe.replace(/"/g, '""') + '"';
}
export function findingsCsv(report: Report) {
  return [['Finding ID', 'Artifact ID', 'Description', 'Supporting records', 'Method version', 'Verification', 'Limitations'], ...report.findings.map(finding => [finding.id, finding.artifactId, finding.description, finding.support.join(';'), finding.method, finding.verification, finding.limitations])].map(row => row.map(cell).join(',')).join('\r\n') + '\r\n';
}
export function download(name: string, body: string, mime: string) {
  const url = URL.createObjectURL(new Blob([body], { type: mime }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

