# Prototype security

## Scope and input handling

Process only authorized synthetic inputs. IndexedDB resides in the browser. The site does not transmit lab files, ingest arbitrary PDFs into the reader, collect accounts, or invoke third-party analytics. The public manuscript is the configured author-supplied file. A collaboration link opens an email draft using the visitor's mail client.

The evidence parser enforces size, type, text, record and schema limits. Imported text stays data. Rule engines use parsed records and do not execute evidence. Session imports validate shape, stored state, digest and provenance relationships. React escapes displayed evidence. JSON-LD serializes editorial content and escapes angle brackets. External research links require an enabled verified destination on the expected host. The full release endpoint accepts no visitor-supplied storage path or redirect.

## HTTP behavior

The shared headers include Content Security Policy, MIME sniffing protection, frame restrictions, referrer policy, permissions policy and production HSTS. Production scripts are limited to self-hosted assets and compatible inline framework scripts, with WebAssembly enabled for PDF.js. General JavaScript eval is only permitted in the development CSP. Inline style support is retained for rendering. A policy that permits inline framework scripts is defense in depth rather than a substitute for output encoding. Verify the effective headers through the production host and reverse proxy.

The PDF.js dependency is pinned to 6.5.438. [Mozilla's reviewed advisory](https://github.com/advisories/GHSA-hq66-cqwq-w95j) identifies 6.2.108 as the patched version for the announced 2026 PDF.js issue. AFPI renders the configured manuscript using the PDF display API, has no PDF scripting manager, and leaves general JavaScript eval disabled under the production CSP. KaTeX 0.19.1 addresses the advisory reported during the dependency audit. The final lockfile returned zero known vulnerabilities in npm audit at the time of testing. Keep the lockfile audited when updating dependencies.

## Embargo boundary

Place a full embargoed book in a **private** Vercel Blob store. Keep it out of Git and of public assets, including `public/books`. Preview material in that directory is intentionally public. The status route and download route each compare the real server time with the configured launch instant. Both send no-store headers. Before launch, the routes neither contact Blob nor expose its location. After launch, the download endpoint streams the configured PDF or redirects to the configured verified release page. The private source host and PDF type are constrained, redirects from private storage are disabled, and upstream errors are masked.

Use a server-only Vercel OIDC credential or Blob token and attach only the intended private store. A third-party release site must enforce its own embargo for anyone visiting it directly.

## Residual exposure

The local session and ledger can be altered by anyone with sufficient access to the browser profile. Clearing the browser or changing devices can remove access to stored sessions. The prototype has no signed forensic chain-of-custody guarantee or centralized user management. HTTPS, dependency auditing, the private-storage integration, and browser protections must be checked at deployment.

