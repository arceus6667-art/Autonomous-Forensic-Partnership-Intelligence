import assert from 'node:assert/strict';
import { test } from 'node:test';
import { book, bookAsset, collaboration, collaborationLink, ecosystem, launchDate, launchNumbers, platforms, publicationPlatformLink } from '../lib/publication-profile.ts';
import { availableBookResource } from '../lib/book-assets.ts';

test('book launch is bound to 18:30 UTC on January 31 and 00:00 IST on February 1', () => {
  const boundary = Date.parse('2027-01-31T18:30:00Z');
  assert.equal(Date.parse(book.releaseAt), boundary);
  assert.equal(launchDate(book.releaseAt, book.timeZone), 'February 1, 2027');
  assert.deepEqual(launchNumbers(book.releaseAt, boundary - 90_061_000), { released: false, units: [1, 1, 1, 1] });
  assert.deepEqual(launchNumbers(book.releaseAt, boundary - 1), { released: false, units: [0, 0, 0, 1] });
  assert.deepEqual(launchNumbers(book.releaseAt, boundary), { released: true, units: [0, 0, 0, 0] });
  assert.equal(launchNumbers(book.releaseAt, boundary + 10_000).released, true);
});

test('academic links require a configured availability flag, HTTPS, a permitted host and a record path', () => {
  const github = platforms.find(platform => platform.id === 'github');
  assert.ok(publicationPlatformLink(github).includes('Autonomous-Forensic-Partnership-Intelligence'));
  assert.equal(platforms.filter(publicationPlatformLink).length, 1);
  for (const url of ['https://github.com/', 'https://github.com@evil.example/project', 'http://github.com/user/repo', 'https://github.com.evil.example/project', 'https://github.com\\evil.example/project', 'javascript:alert(1)']) {
    assert.equal(publicationPlatformLink({ ...github, url }), null);
  }
  const zenodo = platforms.find(platform => platform.id === 'zenodo');
  assert.equal(publicationPlatformLink({ ...zenodo, url: 'https://doi.org/10.5281/zenodo.25398077' }), null);
  const scholar = platforms.find(platform => platform.id === 'googlescholar');
  assert.equal(publicationPlatformLink({ ...scholar, availability: 'available', url: 'https://scholar.google.com/scholar?q=AFPI' }), null);
});

test('unverified, missing, and wrong-format book resources never produce a release link', () => {
  assert.equal(availableBookResource(book.release), null);
  assert.equal(availableBookResource(book.preview), null);
  assert.equal(availableBookResource({ kind: 'pdf', verified: true, url: '/books/does-not-exist.pdf' }), null);
  assert.equal(availableBookResource({ kind: 'external', verified: false, url: 'https://example.org/book' }), null);
  assert.equal(availableBookResource({ kind: 'external', verified: true, url: 'javascript:alert(1)' }), null);
  assert.deepEqual(availableBookResource({ kind: 'external', verified: true, url: 'https://example.org/book' }), { kind: 'external', url: 'https://example.org/book' });
  assert.equal(bookAsset('/books/author/front-cover.webp', 'cover'), '/books/author/front-cover.webp');
  for (const item of ['/books/../paper.pdf', '/books/%2e%2e/test.pdf', '//books/test.pdf', '/books/test.svg']) assert.equal(bookAsset(item, 'pdf'), null);
});

test('all six collaboration topics produce a usable email draft', () => {
  assert.equal(collaboration.length, 6);
  for (const subject of collaboration) {
    const link = new URL(collaborationLink(subject));
    assert.equal(link.protocol, 'mailto:');
    assert.equal(link.pathname, 'arceus6667@gmail.com');
    assert.equal(link.searchParams.get('subject'), 'AFPI — ' + subject);
    assert.match(link.searchParams.get('body'), /Hello Parth/);
  }
  assert.equal(book.chapters.length, 14);
  assert.equal(ecosystem.length, 6);
});
