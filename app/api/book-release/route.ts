import { bookReleaseStatus } from '@/lib/book-release';
import { getBookReleaseConfiguration } from '@/lib/book-release-config';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export function GET() { return bookReleaseStatus(getBookReleaseConfiguration()); }

