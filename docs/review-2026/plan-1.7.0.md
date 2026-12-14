# v1.7.0 · Maintenance before the next taxonomy

**Proposal · 14 December 2026.** Keep the v1 questionnaire, all 40 systems, scoring, published studies, public links, downloads and visual design intact. No new model calls, production database changes or automatic publishing on an ordinary push.

## Where release time went

The [v1.6.0 release](release-1.6.0.md) used the same revision, `dae5afa`, for three GitHub test jobs. Times below are elapsed job seconds, with selected steps shown separately.

| Run | Chromium setup | Browser suite | Whole test job |
|---|---:|---:|---:|
| [Master push](https://github.com/awjuliani/metaphysics-quiz/actions/runs/49218259715) | 17 | 51 | 94 |
| [Manual release](https://github.com/awjuliani/metaphysics-quiz/actions/runs/49218580808) | 21 | 66 | 123 |
| [Tag push](https://github.com/awjuliani/metaphysics-quiz/actions/runs/49218976315) | 20 | 55 | 109 |
| Total | 58 | 172 | 326 |

The separate publish job took 10 seconds. The final local browser suite took about 66 seconds. The remainder of the approximately 13-minute conversation included preparing five commits, local checks, operator actions, waiting and live verification. These figures overlap in places. Do not add them together as an end-to-end benchmark.

Measure two intervals separately going forward. Start the release clock at a clean release-ready revision on master and stop after live verification and tagging. Also record development and commit preparation time. Aim for **under four minutes from a fresh master push** and **under two minutes with green CI already complete**, excluding human approval delays. Report queue time, active time and retries separately. Treat these as targets until measured.

## A · Make the release repeatable

1. **Centralize versioning.** One release version should drive the contribution form, generated asset URLs, combined AI report request, package manifest and checks. Today there are 75 version references across ten HTML files. Use one deterministic transformation for preview and build. Keep public paths stable. Check the transformed files against committed inputs and preserve the independent public-file allowlist and export hashes.
2. **Keep release checks in Git.** Turn the temporary v1.6.0 cache rehearsal, live checksum comparison and read-only smoke tests into maintained commands. Share scenarios with [the Pages checks](../../scripts/check-pages.js) where practical. Keep the offline simulated data separate from live assertions. Emit a release record with the commit, file hashes, ZIP digest, workflow URLs, timestamps, test outcomes and previous verified version. Keep detailed evidence outside the public payload.
3. **Separate verification from publication.** Run full CI on master and pull requests. Avoid a second branch push run for the same open PR and exclude tag pushes from the full job. A tag-only check can verify the tag target against the deployment. Keep a manual run available for troubleshooting. Do not cancel an active publish job.
4. **Use one explicit release action.** A proposed local `npm run release -- 1.7.0` checks the version, clean tree, remote master, existing tags, reviewed local digest and exact successful master push run. It can wait for CI. A manual GitHub workflow remains available. Publishing stays restricted to master and the existing github-pages environment. Routine changes to master do not go live.
5. **Keep the deployment small.** For this project prefer regenerating the deterministic static package from the verified commit and checking its digest over managing a second long-lived artifact store. Skip the full test suite at dispatch. The workflow must independently verify the successful push run belongs to this repository, workflow, event, master branch and exact SHA. Require an identical approved digest and recheck the current master SHA before deployment. Run no code from a PR with publish permissions. Never deploy a package selected solely by a caller-supplied run ID.
6. **Verify before tagging.** Compare the live root and all public files to the manifest, test fresh and returning phone and desktop sessions, verify no quiz writes, then create the annotated tag. Bound retries for Pages propagation. Stop on mismatches and preserve diagnostics. Retrying should resume verification without another deployment when the correct package is live. Never move an existing tag.
7. **Replace the Phase 1A fallback.** Retain the previous verified ZIP and manifest with their digest before publishing. Rehearse recovery against v1.6.0 before retiring the hardcoded fallback. Recovery should explicitly select a known release and verify its digest in the protected workflow. Keep the documented source-based recovery path if an artifact expires. Never change Firestore during a site rollback.

Test the new flow without deploying first. Demonstrate rejection of a stale SHA, a failed or unrelated CI run, a modified file, a missing prior package and a conflicting tag. A failed live check must leave the version untagged. The first release using the new workflow should retain the manual recovery option.

## B · Shorten the feedback loop

- Provide a fast local check for everyday edits and one full check for release rehearsals. Use targeted browser tests during development. Keep the complete scoring digest, all ties, archive replay, data permissions and desktop/mobile coverage in CI.
- Split [the original browser suite](https://github.com/awjuliani/metaphysics-quiz/blob/v1.6.0/tests/site.spec.js) into quiz, navigation, catalogue and leaderboard scenarios. Share browser fixtures and measure worker utilization before increasing concurrency. Preserve real scrolling, touch, keyboard, sharing and reduced-motion tests.
- [Archive reconstruction](../../scripts/ai-archive.js) invokes Git and Python. Reuse immutable inputs within a test worker, cloning before mutation. Avoid rebuilding the complete public report just to count dropdown options. Keep one independent historical replay and separate expected results for frozen cases.
- Move exhaustive arithmetic checks to data tests when the browser adds no information. Retain checks for rendered rounding, ordering, missing denominators, quote attribution, and link behavior. Use a single independently reviewed roster fixture for release totals. Keep sentinel examples such as the Opus 4.7 invalid direct choice. Adding one reviewed model should not require editing unrelated navigation tests.
- Time the same revision with cold and warm caches. Compare medians across multiple runs. Optimize browser installation only if it still matters after eliminating duplicate jobs. The Firestore check took 3–6 seconds per job and is a low priority for performance.

### Local measurements · 14 December 2026

Three consecutive runs per setup on the same Mac, with dependencies already installed and two Playwright workers. Each run started its own Node processes, server and browser contexts. The first column includes the first run after setup. The other columns use the same checkout with warm filesystem caches. No OS caches were flushed. Times include npm startup and process shutdown.

| Command and setup | First | Second | Third | Median |
|---|---:|---:|---:|---:|
| 1.7A unit and data tests | 7.46 s | 7.31 s | 7.45 s | 7.45 s |
| 1.7B unit and data tests | 5.81 s | 5.76 s | 5.77 s | 5.77 s |
| 1.7A browser suite, desktop Chrome | 63.28 s | 63.22 s | 61.58 s | 63.22 s |
| 1.7B browser suite, pinned Chromium shell | 23.87 s | 23.11 s | 23.18 s | 23.18 s |
| 1.7B fast check | 4.76 s | 4.81 s | 4.79 s | 4.79 s |

The 1.7A baseline was commit `5c7fb16`. Both setups ran all 82 browser scenarios with no retries. The browser improvement includes a change of runtime. A separate diagnostic run of the reorganized suite with installed Chrome passed in 48.5 seconds, including a delay while Chrome's updater process finished. The original workers spent about 42 and 24 seconds in tests, respectively. Under the new defaults they spent about 21 and 19 seconds. Keep the two-worker limit. These local measurements exclude GitHub queueing, dependency downloads and production deployment time.

The [testing instructions](../../README.md#verify-compatibility) list the focused suites and the full release rehearsal. The historical CSV byte comparison now runs inside `npm test`, including in CI. The [roster fixture](../../tests/roster.js) is reviewed independently of the generator. Check all individual scores in the data suite and retain browser coverage for display paths, including all explanations and unavailable direct choices.

## C · Retire superseded paths

- Replace the old live runners `quiz_llm.py` and `run_batch_quiz.py`, their model list and OpenAI SDK requirement with the existing study pipeline. First map supported use cases, including sequential requests and direct-choice validation. Port valuable failure tests and document differences. Keep the historical prompt reference pinned to Git and preserve the original data. No paid collection is needed.
- Keep the active [map generator](../../scripts/map-layout.js) and original coordinates. Move the optional MDS and t-SNE experiments and scientific dependencies out of the main setup instructions. Preserve them for research unless explicitly retired.
- **Recommended decision** — serve the historical leaderboard from a small static file. Compare all 40 IDs and counts to the verified archive, including zeros. Publish only public aggregates and the cutoff date, never a database backup, timestamps or user records. Pin the file digest and test all rows, sorting, ties, total of 980 and the failure state. Remove runtime Firebase loading and the unused submission hook after parity checks. Verify that a local preview and live site agree without contacting Firebase. Leave the production database, access rules, historical backups and old-client write protection intact.
- Keep historical URLs even when the current UI no longer fetches those files. Review CSS against all routes, interaction states, breakpoints and themes before deleting selectors. Update the README and link superseded operator instructions to the current release guide.

### Historical leaderboard verification

All three saved snapshots from the original [write freeze](release-a.md#production-transition) matched their recorded checksums. The original document IDs, names and counts agreed across all 40 systems. Each historical ID resolved to the correct catalogue name, including the apostrophe in Ash'arism Occasionalism. The static file uses permanent public IDs. Only the aggregate counts and cutoff date were extracted.

The [public file](../../data/first-matches-v1.json) has SHA-256 `ade61f633133ec4b4ec5ded3bd8001f50f235771b64239ba6bb004b4064b6ae7`. It contains 980 first matches in 26 rank groups. All systems had at least one recorded match. Preserve a verified zero if a future source contains one. Never fill in an absent row with zero.

Chrome and WebKit at 320, 390 and 1280 pixels matched the ranks, ties, links, counts, percentages and relative bar widths rendered by the tagged v1.6.0 page supplied with the frozen counts offline. This included the development preview, built files and cached v1.6.0 HTML with current scripts. The two retired configuration URLs serve only comments to preserve compatibility. No production writes or rule changes were made. See [current release and recovery](release-automation.md).

## D · Prepare for v2 without changing v1

The catalogue now provides an alphabetized copy for display. Keep the underlying array in its published order. The quiz uses the permanent system ID for a commitment. AI comparison and history links follow the visible selections when switching protocols. A leftover profile parameter cannot override another tab. The existing page renderers, theme setup and map interactions stay together.

### Where v1 is defined

| Concern | Source and compatibility check |
|---|---|
| Questions | [Dimensions](../../data/dimensions.json) contains the eight questions, both wordings and each option value. The [baseline](v1-baseline.json) pins their bytes and order. The short headings in [How it works](../../js/guide.js) are explanatory text. |
| Catalogue | [Systems](../../data/systems.json) fixes the 40 profiles. [Catalogue](../../js/catalogue.js) maps names to permanent IDs and retains older aliases. Keep old links, the [map projection](../../data/map-v1.3.json) and [historical counts](../../data/first-matches-v1.json) attached to their original systems. |
| Scoring | [Scoring](../../js/distance-calc.js) assigns the corner codes and calculates distances. The [regression test](../../tests/scoring.test.js) verifies all 2,621,440 distances. [AI report validation](../../js/ai-data.js) also assumes 16 possible steps and 6.25 points per step. |
| AI studies | The [planner](../../scripts/plan_study.py) records questionnaire, catalogue and scoring versions independently of the [prompt protocol](../../scripts/ai_protocol.py). The [archive importer](../../scripts/ai-archive.js) retains both 34- and 40-system histories. Keep direct picks tied to the menu offered. |
| Presentation | [Release metadata](../../release.json) versions the website and its assets. The [packager](../../scripts/package-release.py) records the data and scoring versions separately and checks frozen inputs and generated downloads. |

For a new taxonomy, give changed inputs their own identifiers, fixtures and expected results. Keep the v1 replay available. Review any proposed comparisons between editions before combining their results.

## E · Release rehearsal

Run the [release checks](release-automation.md) from a clean checkout of the committed candidate. Compare with the [v1 baseline](v1-baseline.json), rehearse recovery to the previous verified release and record actual release timings.
