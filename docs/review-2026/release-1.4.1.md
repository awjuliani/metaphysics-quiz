# v1.4.1 · Tetralemma glyphs · 13 December 2026

Compare, quiz results and How it works share one set of glyphs for exact, adjacent and opposite answers. Each row places the glyph to the right of its label and marks the two positions being compared. Totals and definitions use representative examples. The taxonomy, scoring, map layout, AI archive and historical counts remain unchanged.

## Reviewed builds

| Release | Public files | ZIP SHA-256 |
|---|---:|---|
| v1.4.1 | 34 | `8901b22725be4ab50a433d1c0833ede7197d85e900ef94d1a9970185bbce4de9` |
| v1.4.0 | 34 | `390fc9cc16ea70a033f395b83d2d830ac03234232219bdcd917198479e1fc9c6` |

The annotated tag records the accepted revision and workflow run. The [Pages deployment history](https://github.com/awjuliani/metaphysics-quiz/deployments/github-pages) records the operator and deployment time.

## Verification and publication

1. Follow the [operator checklist](release-a.md#operator-checklist). Local checks passed for 20 JavaScript and Python tests, the archive replay, the isolated Firestore rules test and 64 browser tests. The Pages path check covered ten pages and 210 local destinations at 390 and 1280 pixels. Both widths also passed a rehearsal with cached v1.4.0 assets.
2. Confirm GitHub Actions is the Pages source and only master can deploy. After CI passes, run the manual workflow on master with `candidate` and the v1.4.1 digest above. Leave Firestore unchanged.
3. Check the site root and every public file against the manifest. On phone and desktop layouts, check all three relationships in Compare, switch between the 94% tied results and try the scoring example. Check the 88% comparison, map controls, 980 historical first matches and absence of quiz writes before tagging.

## Recovery

Restore the tracked [v1.4.0](release-1.4.0.md) tree at `acc3590b9f642fd35bd91dd58debe3bd96d17517` in a new reviewed commit on master. Isolate any later changes first. Run the v1.4.0 tests and build from a clean checkout. Verify the previous digest above, deploy with `candidate` and check the live site again. Preserve both tags and keep submissions disabled.

The workflow's `fallback` option selects the older [Phase 1A build](release-a.md#recovery).
