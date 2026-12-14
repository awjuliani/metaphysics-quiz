# Phase 1 · Improve the site while preserving v1

[Execution plan](execution.md) · [Evidence and rationale](README.md) · [Frozen examples and checksums](v1-baseline.json)

**Status · 13 December 2026.** Items 01–10 and the test infrastructure from 19 shipped in Phase 1A. See the [release record](release-a.md) for the historical archive and recovery instructions. [v1.2.0](release-1.2.0.md) covers items 11, 12 and 14. Item 13 is deferred to keep the completed quiz simple. The [v1.3.0 systems map](release-1.3.0.md) covers items 15 and 16. The [v1.5.0 release record](release-1.5.0.md) covers items 17 and 17a.

Each numbered row is a work item. The first release covers 01–10. The rest can ship independently after their prerequisites. The checks below describe completion criteria.

### Design and interaction

All ten pages use the Emanation design with shared navigation, an orbit mark, serif headings and light and dark themes. The homepage and share card use the same [cosmic drawing](../../js/emanation.js). The quiz uses native radio groups, stable answer order per attempt and a separate [sharing module](../../js/share.js). The [method page](../../improve.html#scoring) includes the distance table, a worked example and an interactive guide to ontology. [Contribute](../../contribute.html) has its own page. The map through v1.2.0 retains the original coordinates, with responsive labels, an alphabetical picker, pan and zoom. The [v1.3.0 map](map-1.3.0.md) preserves those coordinates as a baseline and adds a separately versioned projection and exact neighbor lists.

Use the shared controls in [style.css](../../css/style.css) for static and dynamically generated actions. Use `primary-btn forward` for a main action that advances or navigates, `primary-btn` for a command such as Copy result, and `outline` for a secondary command. Use `action-link` for a standalone navigation link and add `back` for reverse navigation. Group related links in `action-links` to get the same mobile rows as the homepage. Keep arrows out of the label text so CSS can move them independently.

## What must stay the same

Keep all eight dimensions in order, both sets of question wording, all 32 option statements and values, all 40 system names, descriptions, sources and profiles, the 320 assignments, equal weights and the 0/1/2 distance rule. Keep the existing commitment step optional. Preserve the raw model archive and all existing public URLs. Leave the four tracked JSON files byte-for-byte intact. Put new identifiers, derived results and experimental layouts in separate files.

The compatibility promise is simple. **For any complete answer profile, every system must remain exactly as far away as before.** Joint winners and display rounding can change what a reader sees. Logging policy can change the counts collected going forward. Neither changes the distances. Record presentation and counting versions separately. Editing a question, assigning a new category, introducing an unscored response, weighting a dimension or adding a scored system belongs in a later edition.

## Release A · Correct results and protect the existing site

Start with 01. Work on 02–04 and 05–06 can proceed independently. Prepare the counting transition in 04 before releasing the result changes in 07. If the rendering patch is ready first, ship it separately. Production access is unnecessary for the local work.

| ID | Change and likely files | Acceptance check |
|---|---|---|
| 01 | **Lock the baseline.** Add offline tests around [the reference file](v1-baseline.json) and the live working tree. Keep [the historical audit](audit.py) pinned. | Verify the four input checksums and the full distance digest below. All 40 self-comparisons score 100%. Deliberate changes to one code, question or profile fail the relevant test. |
| 02 | **Render trusted labels.** In [stats.js](../../js/stats.js), [Leaderboard](../../leaderboard.html) and [model cards](../../js/llm_results.js), build labels and links from known IDs. Insert remote strings and explanations as text. Validate nonnegative integer counts, IDs and destinations before totals or rendering. | Unknown, duplicate, mismatched or malformed rows cannot affect totals or create links. A test explanation containing markup displays literally. All 40 known systems remain visible when a valid snapshot includes zeros. |
| 03 | **Make counts optional.** Separate local rendering from stats in [Quiz](../../js/quiz.js), [Explore](../../explore.html), [Compare](../../compare.html), [Map](../../js/map.js) and Leaderboard. Distinguish loading, ready, empty and unavailable. Remove the placeholder result. | With stats blocked, slow, empty or rejected, a reader can complete the quiz and browse local content. Only a valid empty response can display zero participation. A late response cannot replace a newer result. |
| 04 | **Separate old and new counts.** Prepare a read-only historical mode, an independent switch for new submissions, and tests for [Firestore rules](../../firestore.rules). Follow the transition below. Keep the current production setup untouched during local development. | No new result writes to historical totals after cutover. Test old-client write denial in an emulator, verified read behavior, dated historical labels on the leaderboard only and an unavailable state without a snapshot. |
| 05 | **Centralize scoring.** Use [distance-calc.js](../../js/distance-calc.js) for quiz, Compare, model aggregation and map distance export. Map option values to explicit codes outside the frozen JSON. Return exact distance, maximum, per-axis differences and groups by distance. | All 128 ordered option pairs and 780 unordered system pairs agree with v1. Test symmetry, shuffled display order and the full distance digest. Rank before rounding. For whole percentages use nearest with halves up, so 6/16 distance displays 63% similarity and 14/16 displays 13%. |
| 06 | **Reject incomplete data.** Validate schema and exact keys before scoring in the [loader](../../js/data-loader.js), [Python runner](https://github.com/awjuliani/metaphysics-quiz/blob/v1.6.0/scripts/quiz_llm.py) and [map generator](../../scripts/generate_map.py). Require one valid value per dimension. Keep failed direct picks separate from failed quizzes. | Invalid values, extra or missing keys, arrays and partial sequential replies yield explicit failures and no score. All archived valid runs still replay. A failed file load has a visible retry action. |
| 07 | **Show all joint leaders.** Replace positional winner, runner-up and furthest selection in [quiz.js](../../js/quiz.js) and [quiz.html](../../quiz.html) with distinct distance groups. Show all names together in alphabetical order within each group and let readers select one breakdown. Show the nearest group size, exact/adjacent/opposite counts and gap to the next distance. | The two-way example shows two equal 94% matches and three next matches at distance 2. A 16-way tie exposes all 16 without horizontal overflow. Test tied furthest groups, commitment inside and outside the leading group, and honest titles on every tab. |
| 08 | **Fix quiz interaction and accessibility.** Keep the card design with native radios, focus management and announced progress. Use Fisher–Yates on a separate list once per question per attempt. Preserve selections and order across Back and mode changes. Guard optional browser storage in [theme.js](../../js/theme.js) and quiz code. | Keyboard-only users can complete both modes, with and without commitment. Question 8 reads 8 of 8. No rerender loses focus or changes the answer. Denied storage still permits completion. Check narrow screens, zoom, dark mode and reduced motion. |
| 09 | **Keep sharing consistent.** Derive heading, copied text, generated image and filename from one share state. Default to the top group. Label any selected alternative by its actual role and preserve the tie context. | Switching views never mixes two systems. Long ties use a count and clearly labeled selection. No raw answers or prior commitment in a default link. Sharing or image generation failures leave the page usable. |
| 10 | **Explain the arithmetic.** Fix [Improve](../../improve.html) so A faces B and Both faces Neither. Add an accessible distance table and a worked example linked from results and Compare. | The diagram and text agree with all four codes. Explain “15 of 16 matching bits” and “seven identical answers plus one adjacent answer”. A percentage describes similarity within this catalogue. Avoid probability and prevalence claims. |

### How to verify the freeze

The [baseline](v1-baseline.json) records both Git revisions, file hashes, explicit option codes and four complete test profiles. Each example lists only the nearest, next distinct and furthest groups. The groups contain **every** system at those distances.

| Example | Nearest result | What to check |
|---|---|---|
| `exact` | Scientific Materialism, distance 0 | Two next matches and two furthest matches |
| `two_way` | Deism and Subjective Idealism, distance 1 | Neither is presented as the other's runner-up |
| `three_way` | Cartesian Dualism, Madhyamaka and Zero Ontology, distance 5 | Three equal shares if counting is enabled |
| `sixteen_way` | 16 systems, distance 7 | Full list reachable on mobile and by keyboard |

For the digest, enumerate the Cartesian product of the eight frozen option arrays in the order of `data/dimensions.json`, with the last dimension changing fastest. For each profile emit 40 one-byte integer distances in the original `data/systems.json` order. Hash the concatenated 2,621,440 bytes with SHA-256, without separators or text encoding. Compare to `distance_bytes_sha256`. Use the candidate scoring code for this test. Computing both sides from the baseline would miss regressions. The reference digest was independently checked against the existing JavaScript distance function. Never regenerate expected values as a side effect of a test.

In addition, assert 35,610 sole winners and 29,926 tied profiles. These are counts of possible profiles. Actual visitor tie frequency is unknown. Compare the historical CSV with the output of `python3 docs/review-2026/audit.py --csv` using a checkout containing both revisions.

### Leaderboard transition and recovery

**Release settings.** The [historical snapshot](../../data/first-matches-v1.json) preserves the 2026-12-13 UTC cutoff. The quiz no longer contains a submission hook. Only the leaderboard reads historical counts. The steps below describe the transition for reference.

1. Before rollout, identify the deployed site revision, database, actual rules and owner. Save a recoverable private export and record a timestamp. Compare expected IDs and totals against the reviewed snapshot. Resolve anomalies before publishing totals. Never include credentials or raw database exports in the public site.
2. Ship safe rendering and failure handling first. Prepare the read-only client and test the proposed rules locally. For cutover, stop writes to the old collection, take a final consistent snapshot and reconcile any difference since the export. Preserve original counts. Verify old clients cannot change them. Only then set `historicalAsOf` to the verified UTC date, rebuild, and check the displayed date and totals against the export. If verification is unavailable, leave production unchanged and use local fixtures.
3. Label historical counts as recorded first matches under the former rule. Use a separate version for future equal-credit counts. Preserve both inputs separately. The later [1.8A plan](leaderboard-1.8.md) specifies a combined public view and conditions for a future historical estimate. If the new service is ready at cutover, enable it separately after verification. Otherwise keep the quiz local and label the historical period.
4. If the new release misbehaves, disable submissions, keep historical writes closed, restore the last tested safe static build and retain both sets of totals for reconciliation. Do not re-enable an unsafe renderer or restore a stale snapshot over a live database.

## Release B · Make results useful beyond the quiz

These items build on Release A. They do not require changing any philosophical content.

| ID | Change and dependencies | Acceptance check |
|---|---|---|
| 11 | **Add permanent links and search** after 05. Maintain a separate ID and alias index. Support two-system URLs in [Compare](../../compare.html), a differences-only view, and search across names and available author metadata in [Explore](../../explore.html). | Every old hash still opens its entry, including Ash'arism Occasionalism. Two valid URL selections restore the comparison after reload. Invalid IDs have a safe fallback. |
| 12 | **Connect the results to the catalogue** after 07 and 11. Link each joint winner to Explore, offer side-by-side comparisons, highlight the dimensions separating them and link to existing reading suggestions. Use accurate external-link labels. | From the two-way tie a reader can see that the systems differ on Ontology and Manifestation, inspect both existing statements, and return without losing answers. |
| 13 | **Deferred · Allow local exploration** after 07–09. Let visitors review or edit answers and compare a chosen system after the quiz. Keep the original result available. | A one-answer change recomputes every match, can be undone and never records another completion. No follow-up is used to break a mathematical tie. |
| 14 | **Improve navigation and contribution paths** after 11. Make Quiz, Systems, Compare, Map, Models, Leaderboard and the method easy to reach. Link a correction request to the current system, dimension and release. | All destinations work from a subdirectory on phone and desktop. Correction links contain only public taxonomy information and open for review before submission. |
| 15 | **Explain the map** after 05 and 11. Keep the existing coordinates for the first iteration. Add a projection caveat, accessible list, search, keyboard and tap selection, exact nearest neighbors, Compare links and fit-to-view behavior. | For all 40 systems the list equals the full-space nearest set including ties. Animism and Gnosticism can appear adjacent without being described as exact nearest neighbors. The map loads without any statistics request. |
| 16 | **Evaluate alternative layouts** after 15. Version the input hash, distance matrix, algorithm, seed and scaling. Compare uniform scaling and a direct Manhattan-distance fit with the current layout. Keep experiments separate. | Report nearest-set misses against the 22/40 baseline, comparable fit diagnostics and mobile collisions. Adopt only a reviewed layout. A personal marker requires a tested placement method and a visible approximation label. |
| 17 | **Rebuild the model archive view** after 05–06. Separate original 34-system and 40-system cohorts from the common 40-system rescore. Distinguish inferred answers, direct picks, joint wins and exact means. Show valid denominators, between-run variation and downloadable data. | All 160 runs, 155 valid direct picks, 43 original ties and 13 changed leader sets reconcile. Qwen’s common rescore shows both mean leaders. Opus 4.6 has one first-place appearance for its highest-mean system. Keep historical rounding available in replay only. |
| 17a | **Include [model family history](execution.md#model-family-history-in-v150) in v1.5.0.** Track answer frequencies, system similarities, joint first places and direct selections across versions. Reuse the model comparison view for any selected pair. | Opus 4.5 and 4.6 appear in release order with changes in collection methods visible. A third test version appears without UI changes. Repeating a study does not create a new model version. |
| 18 | **Community totals and one public leaderboard.** Follow [1.8A](leaderboard-1.8.md) after 04 and 07. Count the first eligible completion per browser and catalogue with a visible default-on switch. Keep the answers and commitment local. | Atomically tally both methods and private research totals. Test exact conservation for all attainable leader sets, concurrent retries, rejected IDs, opt-outs, failed acknowledgments and reversible public view changes. |

## Release C · Make maintenance repeatable

Start 19 with 01. Complete 20 before any new model calls. Run the relevant parts of 21 before each release.

| ID | Change and likely files | Acceptance check |
|---|---|---|
| 19 | **Set up repeatable local and CI checks.** Isolate public assets from development files and credentials. Use environment secrets for future calls. Pin dependencies, separate map utilities from the model SDK and document a clean setup in the [root README](../../README.md). | A fresh checkout runs offline tests without API keys or a production database. The public build contains only intended assets. The map can build without the model client. No existing local secrets are printed, copied or removed. |
| 20 | **Make batch collection safe to repeat.** Update [quiz_llm.py](https://github.com/awjuliani/metaphysics-quiz/blob/v1.6.0/scripts/quiz_llm.py) and [run_batch_quiz.py](https://github.com/awjuliani/metaphysics-quiz/blob/v1.6.0/scripts/run_batch_quiz.py). Add a dry run, strict validation, per-attempt recording, bounded retries, resumable IDs, cost limits and offline aggregation. | A mocked failure and resume produce one counted result per successful replicate. The command cannot overwrite the old archive by default. The dry run makes no requests. A new protocol or paid study is a separate decision. |
| 21 | **Consolidate code after tests exist.** Extract shared loading, links, view state and rendering from inline scripts. Keep the static build. Add release checks for broken links, data drift, archive replay, browser flows and accessibility. | Run desktop and phone-width flows with normal, offline-stats and unavailable-storage conditions. Test a keyboard-only path and a missing data file. Compare before/after screenshots and release hashes. Record failures and rollback build before rollout. |

## Reviewing v1.2.0

Use the [local preview and catalogue links](../../README.md#catalogue-links) to review the following on desktop and phone before release.

1. Search for Berkeley, copy the Subjective Idealism link and open it in a fresh tab. Check that the old `#ash%27arism-occasionalism` bookmark still finds the right entry.
2. Complete the [two-way fixture](v1-baseline.json). Both systems match the answers at 94%. Compare them to see their positions on Ontology and Manifestation. Reload the comparison, then return to the quiz tab to verify that the selection and answers remain intact.
3. Expand an alignment row and follow the correction link. Review the current system, dimension, position and site version. No issue submission is needed.

Run `npm test`, `npm run test:e2e`, `npm run build` and `node scripts/check-pages.js` before packaging a committed revision. Keep the v1 taxonomy, scoring, frozen counts and model archive intact.
