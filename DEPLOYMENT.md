# Prepare AFPI for Vercel

## Install and verify locally

Use Node.js 22.18+ and npm. On a registry-connected host:

```sh
npm ci
npm audit --audit-level=high
npm test
npm run typecheck
npm run build
npx playwright install chromium
npm run test:browser
```

The source includes the reviewed lockfile. Use `npm ci` for reproducible CI and builds. Resolve applicable advisories and run the tests again. The browser suite assumes a built production app. To use a locally installed Chrome instead of the bundled browser, set AFPI_TEST_CHROMIUM_PATH to its executable path. To target your preview, use an explicitly supplied `AFPI_TEST_BASE_URL` you control.

## Configure the Vercel project

1. Import the author-approved repository and select the **Next.js** framework preset. Use its Node.js 22 runtime and the configured `npm run build`. Do not set the output directory to `out`.
2. Preserve the release routes under the Next.js serverless runtime. A file-only site cannot enforce the launch.
3. Configure variables in Project Settings, then create a fresh deployment. Defaults remain empty for unknown author inputs.
4. Verify the preview and production deployment separately with the checklist below. Deployment from this workspace was not performed.

| Variable | Scope | Purpose |
| --- | --- | --- |
| `AFPI_SITE_URL` | Public origin value read server-side | Real canonical HTTPS origin, e.g. enter your own domain without a path. Blank disables explicit canonical URLs and sitemap entries. |
| `AFPI_BOOK_PRIVATE_BLOB_URL` | Server only | Exact private Vercel Blob PDF URL. Private host is required. |
| `VERCEL_OIDC_TOKEN` | Vercel-managed | Short-lived token when the project has access to the private store. Preferred when provisioned. |
| `BLOB_READ_WRITE_TOKEN` | Server only, sensitive | Explicit fallback token for the correct private store. |
| `AFPI_BOOK_RELEASE_URL` | Server only | Author-approved HTTPS reading destination, used when no private Blob is configured. |
| `AFPI_BOOK_RELEASE_VERIFIED` | Server only | Explicit `true` after the author verifies the external destination. |
| `AFPI_TEST_BASE_URL` | Local test configuration | Optional production-mode QA origin you control. |

Configure the researcher, manuscript, profile links, covers, public preview, and fixed release instant in `lib/publication-profile.ts`. Keep full book files out of public assets. With private Blob, upload using PDF MIME type, connect the private store to the project, and verify the storage endpoint rejects unauthenticated requests. Launch requires midnight IST on 1 January 2027, equivalent to 18:30 UTC on 31 December 2026.

## Domain and HTTPS

1. Add the real domain in the Vercel project's Domains settings. Apply the A, CNAME, or verification records shown for that project at the authoritative DNS provider.
2. Choose the canonical hostname and configure the desired redirect for its alternate hostname. Set `AFPI_SITE_URL` accordingly and redeploy.
3. Wait for Vercel to show domain and certificate readiness. Validate HTTP-to-HTTPS routing, certificate validity for all published hostnames, canonical URLs, sitemap, Open Graph preview, and production robots access.
4. Confirm the security headers on HTML pages, no-store headers on the release routes, and an HTTP 404 from the direct download route before release.
5. Download the public manuscript, test reader search and expansion on mobile, run a synthetic case to human review, check 2D and reduced-motion alternatives, and run the production Playwright checks.
6. Measure Lighthouse on the real deployment and retain the output and test conditions. This project reports no score without a measured run.

Official references: [Deploying Next.js on Vercel](https://vercel.com/docs/frameworks/nextjs), [Vercel environment variables](https://vercel.com/docs/environment-variables), [Vercel domains](https://vercel.com/docs/domains/working-with-domains), and [Private Vercel Blob](https://vercel.com/docs/vercel-blob/private-storage).

