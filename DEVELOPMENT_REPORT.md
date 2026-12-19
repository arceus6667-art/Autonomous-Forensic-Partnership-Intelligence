# AFPI Phase 6 development report

**Beyond Assistance. Towards Accountable Intelligence.**

Proposed by Parth Jitendra Angare, Department of Artificial Intelligence and Machine Learning, Thakur College of Engineering and Technology, Mumbai, India.

AFPI 1.5.0 · 19 December 2026 · Production build verified locally

## Scope of delivery

The source integrates nine public routes, the three-dimensional home and architecture experiences, the original manuscript and PDF reader, the mathematical explorer, and the synthetic laboratory. The laboratory retains local evidence ingestion, integrity and provenance checks, independent deterministic verification, mandatory governance, adaptive autonomy, human review, reports and exports, and a four-configuration experimental dashboard. Publications, researcher information, prospective applications, and the upcoming book share the same publication configuration.

The release endpoint enforces 1 February 2027 at 00:00 IST from the server. It returns no book before that instant. After launch it can stream an authenticated private Blob PDF or redirect to an approved HTTPS destination. When no book is configured, visitors see the scheduled-launch message without a download. The full book belongs in private storage. The cover in the delivered site is provisional.

Integration changes also include shared Web Crypto SHA-256, display-only PDF.js, keyboard focus and mobile navigation improvements, reduced-motion and two-dimensional alternatives, lazy 3D loading and offscreen rendering controls, security headers, a branded share image, page metadata, crawler directives, a sitemap for the configured origin, and manuscript structured data. The application now uses the Next.js server runtime instead of static export so the book gate remains enforceable. The archive includes a lockfile, configuration template, developer and deployment guides, and JSON and CSV from the verification rerun.

## Verification performed

| Check | Observed result |
| --- | --- |
| Production build and TypeScript | Next.js 16.5.3 compiled, type-checked, and produced all nine routes and both dynamic release endpoints. The independent typecheck command also passed. |
| Node.js unit and integration suite | 44 passed. Cases cover digest consistency and mismatch, altered or missing provenance, supported and rejected verification, invalid probabilities and weights, unavailable confidence, zero denominators, governance precedence, escalation, persistence and exports, seeded evaluation, and release cutoff and storage behavior. |
| Browser tests | 15 cases passed, zero failed, with one desktop skip for the mobile-only keyboard check. Chromium 159 ran desktop and Pixel 7 emulation. Coverage included all nine primary routes, active navigation, page width, keyboard menu, the full document-reader interaction sequence, reduced-motion architecture, server headers, the social image, the math calculator, countdown and book release UI, and Case D reaching human review. |
| Real manuscript | Verified the 10-page author PDF with independent text extraction and a desktop and mobile browser. Tested page navigation, zoom, thumbnails, search, accessible fullscreen fallback, focus return, and byte-for-byte download equality. Both public paths contain the same 223,808 bytes. |
| WebGL smoke test | With software WebGL in Chromium, visible canvases loaded on Home, Architecture, and Book. The 3D book's open and reset controls responded. Device-specific GPU performance is still unmeasured. |
| Release boundary | Exercised the instant before launch, the exact cutoff, and the period after launch with no file, with a verified redirect, and with a mocked authenticated private store. Tested the visitor UI in America/Los_Angeles and the running local endpoint before launch. Production Blob access needs real deployment credentials to validate. |
| Synthetic reproducibility | Repeated 36 runs across sizes 25, 100, and 250, three repetitions per size and configuration, seed 42. Fixture digests, reference observations, finding counts, derived metrics, and deterministic outcomes matched the Phase 4 reference. Runtime measurements were collected anew. |
| Dependency audit | Updated PDF.js to 6.5.438 and KaTeX to 0.19.1. The subsequent npm audit reported zero known vulnerabilities for the locked dependency graph. |
| Research records | Confirmed access to the configured GitHub repository. Some publisher DOI redirects could not be rechecked end to end. The AFPI Zenodo identifier was not publicly verified during this review and remains inactive. |

Manuscript SHA-256 is `34b6d38e035998974c240d27e334ec4b84c747db120bc844adb01576f0d32ea0`.

### Local Lighthouse observations

Single Lighthouse 13.9.1 mobile-emulation runs against the locally built production server. These scores describe those runs and will vary with hosting, workload, browser, and hardware. Accessibility scores cover automated rules only.

| Page | Performance | Accessibility | Best practices | SEO |
| --- | ---: | ---: | ---: | ---: |
| Home | 100 | 100 | 100 | 100 |
| Research | 100 | 100 | 100 | 100 |

## Remaining verification and author inputs

- The site has been prepared for Vercel. It has not been published from this workspace. The production domain, public HTTPS certificate and redirects, live security headers, search indexing, and private Blob integration still need deployment verification. The local build uses the Next.js localhost metadata fallback until a real origin is configured.
- The final cover, final book PDF or approved reading URL, and any public preview were not supplied. The previous book still needs its verified publication links and any cover or description the author wishes to publish. Unprovided academic profile URLs are inactive. The author has not selected a software license.
- Testing used desktop Chromium, mobile emulation, and software WebGL. Native fullscreen behavior across mobile browsers, real-device visual performance, manual screen-reader assessment, and a complete external-link availability check remain open.
- Lab inputs are limited to authorized synthetic data. Browser storage offers no independently secured forensic evidence custody, and the verifier shares the fixture format and rule specification with the analysis engine. Synthetic runs provide no estimate of real-world error, calibrated predictive confidence, evidential truth, or legal admissibility.
- Independent scientific evaluation, human-participant comparisons, empirical calibration of any predictive model, and peer review remain pending or unverified.

Start with `README.md`. Follow `DEPLOYMENT.md` for Vercel, domain, HTTPS, environment configuration and private storage. Use `REPRODUCIBILITY.md` and the bundled example files to repeat the experiment.

