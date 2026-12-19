# Reproducing the experiments

Use the AFPI source version recorded in the result, a matching Node.js major version, and the downloaded JSON options:

```sh
node scripts/afpi-study.mjs examples/AFPI_Phase_4_Reproducibility.json repeat-output
```

The reference Phase 4 sample used seed 42, dataset sizes 25, 100 and 250, three repetitions at each size, two analysis rules, and full supported verification. It produced 36 measured rows across four configurations. The included JSON and CSV come from the Phase 6 verification rerun. It reproduced fixture digests, observations, counts, and derived metrics. Durations were measured anew for each run.

Start by comparing seed, size, expected missingness and duplication levels, method version, and the dataset hash. Compare per-configuration counts and observed records next. Inspect metric denominators and retain N/A values. Treat measured duration as platform-specific.

For new results, open AFPI Lab, choose **Experiments**, and export JSON and CSV. JSON carries settings, timestamps, observations, counts, policy decisions, and rates. CSV includes flattenable measurement columns. Audit the cited observations against the fixture bytes and record runtime, hardware, and scheduling conditions when making timing comparisons.

To reproduce a human-review path, start Case D, follow the authorization, integrity, analysis, and verification events in the lab, then explicitly approve, reject, or request re-verification. Preserve the original export before starting a repeat session.

