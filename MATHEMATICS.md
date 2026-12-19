# Mathematical assumptions

| Construct | Definition and domain |
| --- | --- |
| Evidence integrity | Compare the SHA-256 digest over the actual bytes with a trusted stored digest. Missing references or errors fail the operational integrity check. |
| Provenance | SHA-256 over canonical serialized records with the prior digest included. An independent expected head is needed to detect a dropped tail relative to that checkpoint. |
| Bayes | P(H given E) = P(E given H) × P(H) / P(E). Treat the competing case as the complement in the two-hypothesis calculator. Require finite probabilities in [0, 1] and nonzero evidence likelihood. |
| Normalized entropy | Normalize a nonnegative finite vector with positive total mass. Calculate Shannon entropy divided by log of the number of categories. Set the contribution of a zero probability to zero. The normalized expression is unavailable for a singleton because its denominator is zero. |
| Forensic Reliability Index | Combine bounded weighted proxies into S, with normalized available weights in the illustrative variant. Manuscript FRI = 100 × G × S, where mandatory authorization, integrity, and procedural gates determine G. Gate failure forces zero. |
| Autonomy | STOP follows a failed mandatory check. Missing verification triggers verification or review according to the recorded ordered controls. Human requirements and applicable thresholds drive escalation. |
| Precision, recall and F1 | Precision and recall depend on the observed confusion counts. F1 is the harmonic mean where defined. Unavailable estimates remain N/A. |
| Reproducibility | Repeat agreement on supported findings against the first repetition. Timing is observed separately and may vary. |

The mathematical explorer includes illustrative thresholds. The experimental study uses measured synthetic inputs and reports proxy coverage. An uncalibrated confidence value is unavailable. Renormalizing available weights yields a labeled illustrative variant and cannot override governance. Floating-point comparisons in tests use tolerances.

