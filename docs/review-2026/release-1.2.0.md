# v1.2.0 · Catalogue and comparison · 13 December 2026

Search the 40 systems by name or recommended reading, copy a link to a profile or comparison, and open just the dimensions on which two systems differ. Each comparison pairs the original statements with a diagram of the positions. Tied results link to profiles and comparisons in a new tab. A correction link prepares an editable GitHub draft using the public classification and site version.

This release covers [items 11, 12 and 14](phase-1.md#release-b--make-results-useful-beyond-the-quiz). Editing completed answers remains deferred. The questions, taxonomy, distances, archived runs and read-only historical counts are unchanged.

## Reviewed builds

| Build | Source of public files | Files | ZIP SHA-256 |
|---|---|---:|---|
| v1.2.0 | `54cc7ed47638b3a85d12f21f52ca378947b457e3` | 33 | `d178986498bac2b980fe6790930c4ce8f2cd581fdd21992f8304500dbe07c1a9` |
| v1.1.1 | `6d5d9d2c51b07f1e5f7e043fe5544dc618335984` | 29 | `7b2bc5dfc97f2347d49d0e9830f1186a15559c48e0b533935b9d6b3141d651cf` |

The release preparation commit adds tests, documentation and packaging checks. Its ZIP must match the v1.2.0 digest above. The [Pages deployment history](https://github.com/awjuliani/metaphysics-quiz/deployments/github-pages) records the operator, revision, timestamp and workflow run. The annotated tag identifies the accepted deployment.

## Verification and publication

Local checks covered 19 JavaScript and Python tests, 45 browser tests, the frozen archive replay and 167 internal destinations under the Pages prefix on ten pages at 390 and 1280 pixels. Chrome and WebKit layout checks used simulated viewports.

1. Check that Pages uses GitHub Actions. Follow the [release checklist](release-a.md#operator-checklist) using the v1.2.0 digest above. On master, run the manual workflow with `candidate` after CI passes. No Firestore deployment is required.
2. Compare the public files to the manifest. Check the quiz, tied comparison, old bookmarks, correction preview, and the 980 historical first matches. Verify cache refresh and the absence of quiz writes. Tag only after acceptance.

## Recovery

For a v1.2.0 regression, restore the v1.1.1 tree in a new reviewed commit on top of master. If later changes have landed, isolate the release changes first. Build in a clean directory, run the v1.1.1 tests and confirm that its ZIP matches the 29-file digest above. Publish that revision using `candidate` on master and recheck the public site. Preserve the release tags and keep submissions disabled.

The manual `fallback` choice selects the earlier 24-file Phase 1A build. Use its [separate recovery instructions and digest](release-a.md#recovery) only when that older fallback is intended.
