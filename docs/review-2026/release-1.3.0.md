# v1.3.0 · Systems map · 13 December 2026

Select a system to see all its closest matches. Arrows distinguish one-way and mutual matches. Search by name, follow a neighbor, compare two profiles or share a link to the selected group. Pinch to zoom on the map and use the button beside Reset to enter or leave full screen.

This release covers [items 15 and 16](phase-1.md). For every one of the 40 systems, the closest plotted point is now a true nearest neighbor. The projection still distorts some distances. The lines and lists use the exact v1 scores, including all ties. See the [map review](map-1.3.0.md) for the measurements and limitations. The questions, taxonomy, scoring, archived model runs and read-only historical counts are unchanged.

## Reviewed builds

| Build | Public files at revision | Files | ZIP SHA-256 |
|---|---|---:|---|
| v1.3.0 | `d10ee55771ac5fbdd7a54adb2a7a1fa84ea3d0f6` | 34 | `4a2d04d9ca27a84c9fbd20776fc7aa7288af0a2c014a9924e5c870f3e2fb5920` |
| v1.2.0 | `53eb570e4690039ab4ed58ca3438b066ec9d4ab4` | 33 | `d178986498bac2b980fe6790930c4ce8f2cd581fdd21992f8304500dbe07c1a9` |

The final commit adds browser tests and documentation. Its ZIP must match the v1.3.0 digest above. The [Pages deployment history](https://github.com/awjuliani/metaphysics-quiz/deployments/github-pages) records the operator, revision, timestamp and workflow run. The annotated tag identifies the accepted deployment.

## Verification and publication

1. Run the 20 JavaScript and Python tests, archive replay, isolated Firestore rules test and 58 browser tests. Check the built site under the Pages project path at 390 and 1280 pixels, covering 210 destinations across ten pages.
2. Follow the [operator checklist](release-a.md#operator-checklist). Confirm that GitHub Actions publishes Pages only from master. After CI passes, run the manual workflow from master with `candidate` and the v1.3.0 digest. Leave Firestore unchanged.
3. Verify the served files against the manifest. Test the map with a shared neighborhood link, a previous version's cached assets and a fresh session. Check the 94% quiz tie, 88% comparison, legacy links, correction draft and 980 historical first matches. Confirm that the quiz makes no writes before tagging.

## Recovery

To restore [v1.2.0](release-1.2.0.md), restore its tracked tree in a new reviewed commit on master, isolating any later changes first. Build in a clean directory so the extra map file is absent. Run the v1.2.0 tests, verify the 33-file digest, then deploy that revision using `candidate` on master. Verify the public site again. Keep submissions disabled and retain all release tags.

The manual workflow's `fallback` option selects the older [Phase 1A fallback](release-a.md#recovery), which has a separate digest.
