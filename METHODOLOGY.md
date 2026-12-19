# Experimental methodology

The implemented laboratory uses fictional, deterministic inputs. The manuscript describes a broader research proposal. The software sample provides evidence about the tested rules and workflows only.

## Procedure

1. Choose a seed, size, expected missing-value and duplicate levels, verification policy, and repetition count.
2. Generate fixtures and retain their SHA-256 digests. The generator records the planted reference observations.
3. Feed unchanged fixture bytes to each configuration for a given seed and size.
4. Compare baseline rules, independent verification, provenance tracking, and the complete workflow in the isolated study runner. Normal research-case governance stays active.
5. Record observed findings, verification outcomes, escalation, measured elapsed time, and the rate denominators.
6. Match reported findings against the reference observations and repeat with the same settings.

## Metrics and interpretation

Precision is TP/(TP+FP), recall is TP/(TP+FN), and F1 is the harmonic mean when defined. Empty denominators return N/A. Unsupported findings are assessed against the reference verification procedure. Provenance completeness uses recorded required fields over total required fields. Reproducibility measures repeat agreement on supported observations, with the first repetition as the baseline.

Configuration order, browser scheduling, hardware, and concurrent work can affect time measurements. For human review modes, participant measures exist only after the timed review is submitted. The automated ablation export is not a human-subjects study.

## Remaining validation

Specify and freeze the protocol before collecting outcomes. Use appropriately authorized datasets, independent ground truth, source-level splits, uncertainty estimates, and reviewer agreement checks. Examine repeatability across implementations and conditions. Validate calibration and threshold sensitivity before considering any operational adaptation. Seek independent review of scientific and legal assumptions.

