import assert from 'node:assert/strict';
import test from 'node:test';
import { bookReleaseSource, bookReleaseStatus, deliverBook } from '../lib/book-release.ts';
import { securityHeaders } from '../lib/http-headers.ts';
import { book } from '../lib/publication-profile.ts';

const { releaseAt } = book;
const boundary = Date.parse(releaseAt);
const base = { releaseAt, privateBlobUrl: '', externalUrl: '', externalVerified: false };
const fixture = { ...base, privateBlobUrl: 'https://sample.private.blob.vercel-storage.com/publication.pdf', privateBlobToken: 'fixture-key' };
const external = { ...base, externalUrl: 'https://books.example.org/afpi', externalVerified: true };

test('server refuses all prelaunch delivery and never contacts the private store', async () => {
  const mustNotFetch = async () => { assert.fail('Unexpected private storage request'); };
  const status = await bookReleaseStatus(fixture, boundary - 1, mustNotFetch);
  assert.deepEqual(await status.json(), { state: 'scheduled', serverNow: boundary - 1 });
  const denied = await deliverBook(fixture, boundary - 1, mustNotFetch);
  assert.equal(denied.status, 404);
  assert.equal(denied.headers.has('Location'), false);
  assert.match(denied.headers.get('cache-control'), /no-store/);
  assert.equal((await deliverBook(external, boundary - 1, mustNotFetch)).status, 404);
});

test('launch switch is exact across published offsets, with no delivery for missing content', async () => {
  const offset = Date.parse('2027-01-31T10:30:00-08:00');
  assert.equal(boundary, offset);
  assert.equal(bookReleaseSource(external, offset - 1).state, 'scheduled');
  assert.equal(bookReleaseSource(external, offset).state, 'ready');
  assert.deepEqual(await (await bookReleaseStatus(base, boundary + 1)).json(), { state: 'missing', serverNow: boundary + 1 });
  assert.equal((await deliverBook(base, boundary)).status, 404);
  const redirect = await deliverBook(external, boundary);
  assert.equal(redirect.status, 303);
  assert.equal(redirect.headers.get('Location'), external.externalUrl);
  assert.equal((await deliverBook({ ...external, externalVerified: false }, boundary)).status, 404);
});

test('private storage never reveals its location, credentials, or storage errors to visitors', async () => {
  const requests = [];
  const storage = async (url, options) => {
    requests.push([url, options.method]);
    assert.equal(options.headers.Authorization, 'Bearer fixture-key');
    assert.equal(options.redirect, 'error');
    return new Response(options.method === 'HEAD' ? null : '%PDF-1.7 test fixture', { headers: { 'Content-Type': 'application/pdf' } });
  };
  const status = await bookReleaseStatus(fixture, boundary, storage);
  assert.deepEqual(await status.json(), { state: 'ready', serverNow: boundary, kind: 'pdf' });
  const download = await deliverBook(fixture, boundary, storage);
  assert.equal(download.status, 200);
  assert.match(download.headers.get('Content-Disposition'), /^attachment/);
  assert.match(download.headers.get('Cache-Control'), /no-store/);
  assert.equal(await download.text(), '%PDF-1.7 test fixture');
  assert.deepEqual(requests.map(item => item[1]), ['HEAD', 'GET']);
  const missing = async () => new Response('private detail', { status: 404 });
  assert.equal((await (await bookReleaseStatus(fixture, boundary, missing)).json()).state, 'missing');
  const denied = async () => new Response('private detail', { status: 403 });
  assert.deepEqual(await (await deliverBook(fixture, boundary, denied)).json(), { state: 'unavailable' });
});

test('private source and external destination validation cannot forward credentials to other hosts', async () => {
  const mustNotFetch = async () => { assert.fail('Unexpected outbound request'); };
  for (const privateBlobUrl of ['https://evil.test/book.pdf', 'https://sample.public.blob.vercel-storage.com/book.pdf', 'https://sample.private.blob.vercel-storage.com/book.html', 'https://sample.private.blob.vercel-storage.com/book.pdf?token=unsafe']) {
    assert.equal((await deliverBook({ ...fixture, privateBlobUrl }, boundary, mustNotFetch)).status, 503);
  }
  assert.equal((await deliverBook({ ...fixture, privateBlobToken: '' }, boundary, mustNotFetch)).status, 503);
  for (const externalUrl of ['http://example.org/afpi','javascript:alert(1)','https://name:pass@host.test/afpi']) {
    assert.equal((await deliverBook({ ...external, externalUrl }, boundary, mustNotFetch)).status, 404);
  }
});

test('production headers isolate frames and disable general JavaScript eval', () => {
  const headers = Object.fromEntries(securityHeaders().map(({ key, value }) => [key, value]));
  assert.match(headers['Content-Security-Policy'], /frame-ancestors 'none'/);
  assert.match(headers['Content-Security-Policy'], /object-src 'none'/);
  assert.doesNotMatch(headers['Content-Security-Policy'], /'unsafe-eval'/);
  assert.equal(headers['X-Content-Type-Options'], 'nosniff');
  assert.ok(headers['Strict-Transport-Security']);
});

