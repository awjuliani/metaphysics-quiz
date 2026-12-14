# v1.4.0 · Organization and navigation · 13 December 2026

The menu and footer group links under Systems, How it works, Research and Project. The homepage links directly to the catalogue, map and illustrated guide. On desktop, a gold underline marks the active section. The menu includes a shortcut to scoring and an animated close icon. Long pages offer a back-to-top control. Both interactions respect reduced motion.

Quiz results open the selected system on the map in a new tab, including when a reader changes the selected match in a tie. Each comparison selector links to the corresponding system. Existing URLs, the [v1.3 map projection](map-1.3.0.md), taxonomy, scoring, model archive and historical counts remain unchanged.

## Reviewed builds

| Release | Public files | ZIP SHA-256 |
|---|---:|---|
| v1.4.0 | 34 | `390fc9cc16ea70a033f395b83d2d830ac03234232219bdcd917198479e1fc9c6` |
| v1.3.0 | 34 | `4a2d04d9ca27a84c9fbd20776fc7aa7288af0a2c014a9924e5c870f3e2fb5920` |

The annotated release tag identifies the accepted commit and links to its workflow run. The [Pages deployment history](https://github.com/awjuliani/metaphysics-quiz/deployments/github-pages) records the operator, time and revision.

## Verification and publication

1. Follow the [operator checklist](release-a.md#operator-checklist). Run the 20 JavaScript and Python tests, archive replay, isolated Firestore rules test and 63 browser tests. Check all ten pages under the Pages project path at 390 and 1280 pixels. Rehearse the transition with v1.3.0 assets cached.
2. Confirm that Pages uses GitHub Actions and the deployment environment allows only master. After CI passes, dispatch the manual workflow on master using `candidate` and the v1.4.0 digest. This release requires no Firestore changes.
3. Compare every deployed file against the manifest. Check the homepage, grouped navigation, scoring link, back-to-top control, 94% tie, 88% comparison, map links, old bookmarks, correction draft and 980 historical first matches. Confirm that the quiz makes no writes before tagging.

## Recovery

Restore the tracked [v1.3.0](release-1.3.0.md) tree at `72e168ade5a0ab423a8be4e8c780fa1d15ced081` in a new reviewed commit on master. Isolate any later changes first. Rebuild in a clean directory, run the v1.3.0 tests and confirm the previous ZIP digest above. Publish that revision with `candidate` and recheck the public site. Keep submissions disabled and preserve both release tags.

The manual workflow's `fallback` option selects the older [Phase 1A build](release-a.md#recovery), which has a separate digest.
