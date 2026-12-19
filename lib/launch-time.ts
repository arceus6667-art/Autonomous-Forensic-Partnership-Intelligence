export function launchNumbers(releaseAt: string, now: number) {
  const instant = Date.parse(releaseAt);
  if (!Number.isFinite(instant) || !Number.isFinite(now)) return null;
  const seconds = Math.max(0, Math.ceil((instant - now) / 1000));
  return { released: now >= instant, units: [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60] };
}

export function launchDate(releaseAt: string, timeZone: string) {
  return new Intl.DateTimeFormat('en-US', { timeZone, month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(releaseAt));
}

export const bookReleaseEndpoint = '/api/book-release/';
export const bookDownloadEndpoint = '/api/book-release/download/';
export type ReleaseStatus = {
  state: 'scheduled' | 'ready' | 'missing' | 'unavailable';
  serverNow: number;
  kind?: 'pdf' | 'external';
};

