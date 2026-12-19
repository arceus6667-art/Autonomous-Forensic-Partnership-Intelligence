import assert from 'node:assert/strict';
import { access, readdir, readFile } from 'node:fs/promises';
import { nav } from '../lib/research-content.ts';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const manuscript = 'AFPI_Research_Paper_Parth_Angare.pdf';
const manuscriptPath = join('research', manuscript);
const primary = await readFile(join('public', manuscriptPath));
const legacy = await readFile(join('public', manuscript));
assert.equal(primary.subarray(0, 5).toString(), '%PDF-', 'Manuscript PDF signature');
assert.ok(primary.subarray(-1024).includes(Buffer.from('%%EOF')), 'Manuscript PDF trailer');
assert.deepEqual(legacy, primary, 'Legacy and canonical manuscript bytes');
const routes = ['', 'research', 'architecture', 'mathematics', 'lab', 'applications', 'publications', 'book', 'about'];
assert.deepEqual(nav.map(([, href]) => href.slice(1)), routes, 'The navigation includes all nine routes');
await access(join('app', 'page.tsx'));
await access(join('app', '[section]', 'page.tsx'));
const publicPdfs = (await readdir('public', { recursive: true })).filter((path) => path.toLowerCase().endsWith('.pdf')).sort();
const allowedPdfs = [manuscript, manuscriptPath];
const { book, bookAsset } = await import('../lib/publication-profile.ts');
const preview = book.preview;
const previewPath = preview.kind === 'pdf' && preview.verified ? bookAsset(preview.url, 'pdf') : null;
  if (previewPath) { const localPreview = join(...previewPath.slice(1).split('/'));
  if (!allowedPdfs.includes(localPreview)) allowedPdfs.push(localPreview);
}
assert.deepEqual(publicPdfs, allowedPdfs.sort(), 'Review any extra public PDF for embargo exposure');
console.log(`Navigation includes ${routes.length} routes. Manuscript SHA-256 ${createHash('sha256').update(primary).digest('hex')}.`);
