import { book } from './publication-profile';
import type { ReleaseConfiguration } from './book-release';

export function getBookReleaseConfiguration(): ReleaseConfiguration {
  return {
    releaseAt: book.releaseAt,
    privateBlobUrl: process.env.AFPI_BOOK_PRIVATE_BLOB_URL ?? '',
    privateBlobToken: process.env.VERCEL_OIDC_TOKEN || process.env.BLOB_READ_WRITE_TOKEN,
    externalUrl: process.env.AFPI_BOOK_RELEASE_URL ?? (book.release.kind === 'external' ? book.release.url : ''),
    externalVerified: process.env.AFPI_BOOK_RELEASE_URL ? process.env.AFPI_BOOK_RELEASE_VERIFIED === 'true' : book.release.kind === 'external' && book.release.verified,
  };
}
