# v1.9.0 · Catalogue and results

[Editorial decisions](catalogue-1.9/editorial.md) · [Five placements](catalogue-1.9/placements.md) · [Leaderboard operations](../../leaderboard/README.md) · [Release guide](release-automation.md)

## What changes

The approved catalogue is `v1.9-40`. The eight questions, costing, tie geometry and system IDs remain v1. Apply [five placements](../../data/placements-v1.9.json) to a copy of the v1 menu, checking each old value and rejecting identical profiles. Keep the old names as identity keys in that copy. The browser applies the public editorial fields and titles after loading. The old menu stays pinned for study reproduction. Future AI collections using the established questionnaire still see their original direct-choice menu.

The static builder generates `data/systems-v1.9.json` and `data/map-v1.9.json`. The previous catalogue, coordinates and AI files retain their original URLs and contents. The v1.9 map uses the same distance function and a separate projection. Of 65,536 profiles, 29,589 yield ties, the largest has 14 leaders, and 3,218 distinct winning sets are attainable. No two systems coincide. The v1.8 index still accepts its 3,921 original sets.

## AI results

Both protocol tabs use v1.9 scores. The protocol identifies how the responses were collected. The catalogue picker in each model’s score table identifies which placements were used to score them. All 540 evaluations preserve their answers, direct choices, dates and explanations. The original 160 answer sets remain labeled as reconstructed. Each of the 380 revised evaluations uses the recorded answers. The matrices compare answers across runs directly, so the new catalogue does not affect them.

Compared with v1.8’s 40-system scores, the closest set changes for 30 original and 54 revised runs. Every affected run retains at least one previous leader. Two model averages acquire an additional joint leader. In the original protocol Mistral Large 2512 now ties Kashmir Shaivism with Bohm’s Implicate Order. In the revised protocol DeepSeek V4.1 Flash now ties Scientific Materialism with New Materialism. Claude Opus 4.6 in the original protocol changes its most frequent match from Evolutionary Theism to Bohm’s Implicate Order. The Grok 4.2 to 4.3 change in average leader remains Huayan to Scientific Materialism.

The new JSON and CSV exports use the prefix `ai-v1.9` with combined, `-original` and `-revised` files. JSON `common` is the rescore and `original` is the as-administered result. The 34-system evaluations also have `previous` for the v1.8 40-system comparison. For the rest, original already covers v1.8. The CSV reports the original and current leaders, with the previous comparison still available in the old exports. The `archiveVerification` block describes reconstruction against the original files. Do not count a rescore as a new evaluation.

## One public board

The same API serves both clients. The board adds the immutable 980 and the two separately validated aggregate projections. Earlier votes keep their original winners because individual answers were never stored. Keep the alphabetical policy and original title order. Split credits are still private. The response retains the existing public board identifier and includes community counts by catalogue. Only the board summary is public.

The new browser marker is `metaphysics:leaderboard:v1.9-40`. A browser that contributed in v1.8 may contribute once again in v1.9. The opt-out persists across editions. Cached v1.8 clients can still submit, resolve their own pending receipts and read the board. The service scopes receipts, totals, snapshots and transfer blocks by catalogue. All requests share the original atomic daily limit. No database copy or reset is required.

## Deployment order after approval

1. Run the full offline checks and the release preparation from the approved clean commit. Review the package manifest. Recovery is the verified v1.8.0 Pages ZIP with SHA-256 `ed14f129d5f001fbc3a8ef3ade51c870b9d75363387772294cc255987b48eb67`.
2. Check backup status and record the running service revision, configuration and current board total. Build the reviewed service using only the files in [the Docker allowlist](../../leaderboard/Dockerfile.dockerignore), including the new catalogue module and placement data. Deploy the backwards-compatible service before switching Pages. Preserve the existing project, database, runtime account, limits, alphabetical mode and write setting. Never send test votes to production.
3. Verify the hosted GET response has both catalogue keys, all 40 rows, and a total equal to 980 plus both community counts. Compare with the pre-deploy count allowing for organic submissions. Run `npm run build && node scripts/check-pages.js --hosted-leaderboard` before the Pages deployment. A v1.8-only backend cannot accept v1.9 contributions.
4. Publish and verify Pages using the [release guide](release-automation.md). If Pages rolls back, retain the two-series backend and both database collections. An older backend would omit v1.9 totals. Pause writes if recovery is needed, reconcile both projections and receipt lookups, and resume only after verification.
