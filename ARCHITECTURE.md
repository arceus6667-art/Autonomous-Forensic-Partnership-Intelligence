# AFPI architecture

## Public routes

| Route | Responsibility |
| --- | --- |
| Home | Research introduction, conceptual 3D sequence, links to the complete workflows |
| Research and Publications | Manuscript, PDF reader, citations, references, and research status |
| Architecture and Mathematics | Responsibility layers, accessible 2D navigator, formulas, and calculators |
| AFPI Lab | Synthetic evidence, operation state, governance, outcomes, protocol experiments, and exports |
| Applications and About | Proposed uses, author affiliation, and collaboration contact |
| Book | Provisional jacket, proposed contents, release date, and server-confirmed release status |

## Software boundaries

- Next.js pages compose server-rendered content and interactive client modules. The site keeps academic defaults in `lib/publication-profile.ts`.
- React Three Fiber scenes load on demand. Home and architecture preserve visual descriptions and a 2D alternative. Book art has a static representation. Intersection and document visibility control scene activity.
- The public PDF is delivered from the repository's configured public path. The reader loads its PDF.js worker from the same origin. Data and calculation routes need no external API.
- The private book gate consists of the status and delivery routes, a testable server release service, and an explicitly configured authenticated storage source.

## Lab boundaries

| Module | Responsibility |
| --- | --- |
| Evidence and integrity | Receive bounded synthetic input, store original bytes, compute SHA-256, and verify the recorded digest |
| Provenance | Serialize operations canonically, link digests, and check sequence and head continuity |
| Analysis and independent verification | Derive candidate records and recheck claims with separate deterministic procedures |
| Governance and controller | Enforce mandatory prerequisites and record STOP, VERIFY, ESCALATE, or EXECUTE |
| Review and report | Record examiner decisions and produce an experimental snapshot |
| Study and experiments | Generate or reuse seeded inputs, compare modes, retain raw observations, and compute rates |
| Storage | Browser-local IndexedDB, schema checks, and revision-aware state persistence |

The verifier and analyzer share the same parser and record schema. Their implementations differ, but this does not establish organizational independence or independence of assumptions. The ledger can reveal inconsistencies in its local history. Independent custody and protected checkpoints remain research requirements.

