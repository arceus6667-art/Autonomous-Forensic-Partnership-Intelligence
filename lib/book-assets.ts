import { closeSync, openSync, readSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { bookAsset, httpsUrl } from './publication-profile.ts';
import type { BookResource } from './publication-profile.ts';

export function availableBookAsset(path: string, type: 'cover' | 'pdf') {
  const asset = bookAsset(path, type);
  if (!asset) return null;
  const file = join(process.cwd(), 'public', asset.slice(1));
  try {
    if (!statSync(file).isFile()) return null;
    if (type === 'pdf') {
      const handle = openSync(file, 'r');
      try {
        const header = Buffer.alloc(5);
        if (readSync(handle, header, 0, header.length, 0) !== header.length || header.toString('ascii') !== '%PDF-') return null;
      } finally { closeSync(handle); }
    }
    return asset;
  } catch { return null; }
}

export function availableBookResource(resource: BookResource) {
  if (!resource.verified) return null;
  if (resource.kind === 'pdf') {
    const url = availableBookAsset(resource.url, 'pdf');
    return url ? { url, kind: 'pdf' as const } : null;
  }
  const url = httpsUrl(resource.url);
  return url ? { url: url.href, kind: 'external' as const } : null;
}
