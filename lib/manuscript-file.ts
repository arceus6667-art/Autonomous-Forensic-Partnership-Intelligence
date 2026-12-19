import { closeSync, openSync, readSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { paperPath } from './manuscript';

export function hasManuscript() {
  if (!/^\/research\/[a-zA-Z0-9_-]+\.pdf$/i.test(paperPath)) return false;
  const file = join(process.cwd(), 'public', paperPath.slice(1));
  try {
    if (!statSync(file).isFile()) return false;
    const handle = openSync(file, 'r');
    try {
      const header = Buffer.alloc(5);
      return readSync(handle, header, 0, header.length, 0) === header.length && header.toString('ascii') === '%PDF-';
    } finally {
      closeSync(handle);
    }
  } catch {
    return false;
  }
}
