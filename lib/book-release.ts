import { httpsUrl } from './https-url.ts';
import type { ReleaseStatus } from './launch-time.ts';

export type ReleaseConfiguration = { releaseAt: string; privateBlobUrl: string; privateBlobToken?: string; externalUrl: string; externalVerified: boolean };
type Source = { kind: 'pdf'; url: string; token: string } | { kind: 'external'; url: string };
const headers = { 'Cache-Control': 'private, no-store, max-age=0', 'X-Content-Type-Options': 'nosniff' };

export function bookReleaseSource(config: ReleaseConfiguration, now: number) {
  const instant = Date.parse(config.releaseAt);
  if (!Number.isFinite(instant) || !Number.isFinite(now)) return { state: 'unavailable' as const };
  if (now < instant) return { state: 'scheduled' as const };
  if (config.privateBlobUrl) {
    const url = httpsUrl(config.privateBlobUrl);
    if (!url || !/^[a-z0-9-]+\.private\.blob\.vercel-storage\.com$/i.test(url.hostname) || url.search || url.hash ||
        !/\.pdf$/i.test(url.pathname) || !config.privateBlobToken) return { state: 'unavailable' as const };
    const source: Source = { kind: 'pdf', url: url.href, token: config.privateBlobToken };
    return { state: 'ready' as const, source };
  }
  const url = config.externalVerified ? httpsUrl(config.externalUrl) : null;
  if (url) {
    const source: Source = { kind: 'external', url: url.href };
    return { state: 'ready' as const, source };
  }
  return { state: 'missing' as const };
}

async function privatePdf(source: Extract<Source, { kind: 'pdf' }>, method: 'HEAD' | 'GET', fetcher: typeof fetch) {
  return fetcher(source.url, {
    method, redirect: 'error', cache: 'no-store',
    headers: { Authorization: 'Bearer ' + source.token },
    signal: AbortSignal.timeout(30000),
  });
}

function upstreamState(response: Response): 'ready' | 'missing' | 'unavailable' {
  if (response.status === 404) return 'missing';
  const mime = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  return response.status === 200 && mime === 'application/pdf' ? 'ready' : 'unavailable';
}

export async function bookReleaseStatus(config: ReleaseConfiguration, now = Date.now(), fetcher = fetch) {
  const plan = bookReleaseSource(config, now);
  let status: ReleaseStatus = { state: plan.state, serverNow: now };
  if (plan.state === 'ready') {
    if (plan.source.kind === 'external') status.kind = 'external';
    else {
      try {
        const response = await privatePdf(plan.source, 'HEAD', fetcher);
        const state = upstreamState(response);
        status = { state, serverNow: now, ...(state === 'ready' ? { kind: 'pdf' } : {}) };
      } catch { status = { state: 'unavailable', serverNow: now }; }
    }
  }
  return Response.json(status, { headers });
}

export async function deliverBook(config: ReleaseConfiguration, now = Date.now(), fetcher = fetch) {
  const plan = bookReleaseSource(config, now);
  if (plan.state !== 'ready') return Response.json({ state: plan.state }, { status: plan.state === 'unavailable' ? 503 : 404, headers });
  if (plan.source.kind === 'external') return new Response(null, { status: 303, headers: { ...headers, Location: plan.source.url } });
  try {
    const response = await privatePdf(plan.source, 'GET', fetcher);
    const state = upstreamState(response);
    if (state !== 'ready' || !response.body) {
      void response.body?.cancel().catch(() => {});
      return Response.json({ state: state === 'ready' ? 'unavailable' : state }, { status: state === 'missing' ? 404 : 503, headers });
    }
    return new Response(response.body, { headers: {
      ...headers, 'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="Beyond_Assistance.pdf"',
    } });
  } catch {
    return Response.json({ state: 'unavailable' }, { status: 503, headers });
  }
}

