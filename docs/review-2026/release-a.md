# Phase 1A · v1.1.0 · 13 December 2026

> Historical release record. Use the [current release and recovery guide](release-automation.md) for new deployments.

Release branch `codex/phase-1a-release`. The [Pages deployment history](https://github.com/awjuliani/metaphysics-quiz/deployments/github-pages) records the deployed revision, operator, time and workflow. The annotated tag identifies the accepted revision.

## Release notes for readers

The quiz has a new design for phones and desktops. You can complete it with a keyboard, change the wording without losing your place, and explore every system tied for a match. The illustrated guide explains how the eight questions fit together and lets you change one answer to see the effect on similarity.

The same 40 systems, questions and scoring rules remain in place. Tied systems now share their rank. Your answers stay in the browser. Sharing starts with the closest result, and you can choose what to feature on a downloadable card. New results do not add to the historical leaderboard. The leaderboard preserves 980 recorded first matches as of 13 December 2026. Repeat visits were possible and ties formerly counted only the first alphabetical match.

## Release record

| Build | Git source | Public files | SHA-256 of site.zip |
|---|---|---:|---|
| Candidate | `03cf8615f996fd160fbb6955c910cd47b18a5d07` | 29 | `a7f3c6f1f9a8f2afdc1b6038aa2a1720a6a07f9173d5a66ef85a1c58a85cb09a` |
| Fallback | `847a6bd85c3c9ab8eb0acde6d1835fc97a4c7033` | 24 | `b1ae91252ed71f469fdd984213b28b29c45ee45fb943bd35b841bb181644b8fb` |

The [public site](https://awjuliani.github.io/metaphysics-quiz/) served all 23 checked v1 HTML, CSS, JavaScript and JSON files byte-for-byte as tagged at `v1.0.0` (`f2dba48`). GitHub reported the same commit for `master`. This read-only comparison establishes the baseline as observed on 13 December. Recheck before publishing. The original client attempts counter writes, so use the read-only fallback for recovery.

The release tool writes a ZIP and manifest to `release-artifacts/<12-character-revision>/`. The manifest records every file hash, the questionnaire, catalogue, scoring, tie policy, presentation, statistics, map and archived model provenance. Original model protocol IDs were not recorded. The ZIP contains only the public files, including the existing Firebase web client configuration. Manifests, reports, screenshots, rules and development files stay outside the site. A later merge can have a different Git SHA while producing the identical public ZIP. Record both the deployed revision and its ZIP digest.

## Production transition

On 13 December 2026, at the repository owner's direction, the release operator used the awjuliani account to switch Pages from the root of master to GitHub Actions. The github-pages environment allows only master. No custom domain or billing changes were needed.

The historical collection contained exactly 40 records matching the catalogue. A private backup at 20:53:45 UTC preceded the write freeze. The deployed rules were reloaded and checked against [firestore.rules](../../firestore.rules). The 20:56:24 UTC snapshot matched the backup for all names, IDs, counts and document timestamps. Both snapshots passed restore tests in a disposable emulator. Legacy write denials were tested in the emulator. No test writes were sent to production. Private backups and the prior rules are stored outside Git. No new submissions are accepted.

The [first deployment](https://github.com/awjuliani/metaphysics-quiz/actions/runs/49163616749) at `3432847` passed the file checks and quiz flow. A returning browser reused the earlier navigation script and styles. We held the tag, versioned all JavaScript and stylesheet references, and isolated the canvas layout from its bitmap dimensions when CSS fails. Bump the asset version and the matching Pages check when changing these assets in future releases.

## Local verification

- The release packager checks committed bytes and frozen data and rejects a mismatched approval digest. The public changes after rehearsal were the cutoff, asset versioning and a canvas sizing safeguard.
- All 17 JS and Python tests passed on each build. All 39 candidate and 22 fallback browser tests passed. The candidate's rules passed the Firestore emulator checks using synthetic data. These checks say nothing about current production permissions.
- The four [frozen files](v1-baseline.json), all 2,621,440 distances and the historical replay CSV were unchanged. There are 35,610 possible profiles with a single closest match and 29,926 with ties. The former display suppressed joint leaders. The map retains its v1 coordinates and [22 of 40 nearest-neighbor discrepancies](README.md#the-map-is-an-overview). The 160 archived responses retain their original 34- or 40-system context.
- Served the candidate build through a network-blocked Chrome fixture under `/metaphysics-quiz/`. At 1280 and 390 pixels, all ten pages and 69 unique rendered internal destinations passed, including the sharing URL. No external requests occurred in those flows. This check does not follow external references or post to social services.
- Before enabling the date, exercised the extracted candidate → fallback → candidate on both widths. Each time, Deism and Subjective Idealism shared the top result and historical counts remained unavailable. The fallback uses remote fonts, D3 and html2canvas. Blocking those assets can affect typography, map rendering or image export. The candidate uses local assets for those features.
- Local screenshots under `release-artifacts/review/` compare the tagged baseline and candidate at both widths with remote resources blocked. Browser emulation does not cover physical devices. The dated build separately matched all 40 live counts, the date and total at both widths in Chrome. No physical phone was used.

## Reproduce before release

From a full checkout including both source revisions, follow the [test setup](../../README.md#verify-compatibility) and [emulator setup](../../README.md#test-the-firestore-rules). Use a clean build directory, leave port 8765 free and keep credentials outside this repository.

```sh
npm ci --ignore-scripts
npm test
node scripts/run-python.js docs/review-2026/audit.py --csv | cmp - docs/review-2026/inferred-model-runs.csv
npm run release:package
node scripts/check-pages.js
npm run test:e2e
npm run test:rules
```

Run the package command on the release tooling branch or the eventual merge. To regenerate the fallback, use a separate clean checkout at `847a6bd`, run `npm run build` there and invoke the release branch's `scripts/package-release.py` by absolute path with Python 3.9+ from that checkout. Verify both SHA-256 values before proceeding. The packager requires the verified cutoff for the candidate and the undated policy for the fallback. Both disable submissions.

## Operator checklist

1. Recheck the [Pages source](https://github.com/awjuliani/metaphysics-quiz/settings/pages) before merging. Branch publishing can deploy the checkout automatically. Retain the master-only environment restriction.
2. Preserve the [historical archive](phase-1.md#leaderboard-transition-and-recovery). Never commit raw backups or reopen the original counters.
3. Test the dated build and compare the leaderboard with the frozen snapshot. Recheck keyboard navigation, sharing, long ties, the guide and the map.
4. **Publish only after approval.** Preserve the commit history through merge so the fallback revision remains reachable. After CI succeeds, run [Quiz checks and manual Pages release](../../.github/workflows/test.yml) from `master`, choose `candidate` and enter the reviewed ZIP SHA-256 above. A manual run tests the selected build, checks its digest and sends only `dist/` to [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). Push and pull request events only run tests in this workflow. It makes no Firestore changes.
5. **Verify and record.** Confirm the deployment URL, then inspect a fresh session and a previously cached session. Check the home, quiz, scoring link, guide, catalogue, comparison, map, AI results, contribution page and leaderboard. Verify the two-way example at 94%, the share URL under the project path and absence of quiz writes. Record the operator, UTC time, Git SHA, digest, workflow URL, snapshot reference, issues and recovery decision in the release record. Assign the public release tag only after acceptance.

## Recovery

If a core flow breaks, stop rollout. For a static regression, dispatch the same workflow on `master` with `fallback` and the fallback ZIP digest above. Verify the deployment and repeat the quiz, ties and counting checks. Keep writes closed throughout. If the problem concerns the database, preserve the evidence and reconcile privately before restoring any counts. Never overwrite a live database from a stale export. If the workflow itself fails, retain the last good deployment and resolve the failure before retrying.
