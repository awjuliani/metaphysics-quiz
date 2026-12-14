# Community leaderboard · 1.8A–D

14 December 2026 · [Reference calculation](../../scripts/community.js) · [Offline audit](../../scripts/audit-leaderboard.js) · [Tests](../../tests/community.test.js)

**Status.** The [hosted backend](../../leaderboard/README.md#hosted-service) is available for public reads. The candidate Pages build uses its pinned endpoint. The development preview still runs against a disposable local database. The [archive](../../data/first-matches-v1.json) remains frozen at 980 first matches as of 13 December 2026 and the [old collection](../../firestore.rules) stays read-only. The site release, enabling submissions and any future historical estimate are separate decisions.

## Decisions for 1.8

- Show one public leaderboard. Start at 980 and add one result for every accepted contribution. Reading it never requires contributing.
- Count the first eligible completion per browser and catalogue. Participation defaults **on** with a visible opt-out before the quiz and at the last question. Turning it off saves the preference and leaves eligibility intact. Results work without storage or a service.
- Initially count the first alphabetical winner on the public board. Save the exact equal split from the very first new contribution. Keep a private aggregate comparison of the two methods. Explain the public counting rule on the leaderboard.
- Only the operator can change the published method. A later switch requires a separately reviewed estimate of the original 980. Apply exact equal shares to **all** community contributions, including those received before the switch. No visitor toggle or additional leaderboard is needed.
- Run 1.8 on the current profiles, ahead of the 1.9 review of 40 systems and 320 placements. Reserve changes to the questions, tetralemmas, dimensions and scoring for 2.x.

These decisions supersede the earlier display proposal in [item 18](phase-1.md). The original observations, new contributions and any future historical estimate remain separate inputs.

## What a visitor sees

**Before starting**

> **Include my result on the leaderboard**
>
> When you finish, we send your closest matches and a random receipt once per browser for this edition. Your answers stay here.

The final question repeats just the switch and its label. Both controls stay in sync. Check the current choice before submitting. No contribution request on page load, during the quiz, when switching views or when sharing a link. A previously pending receipt can be resolved without another quiz submission. Results display immediately, with a short status on the page. A retake shows a local reminder after acceptance.

**On the results page**

An accepted contribution triggers one read of the full public leaderboard. The selected system’s breakdown shows its rank, count and share separately from quiz similarity. Selecting a different breakdown updates the figures locally, even if the selection changed while the read was in flight. The share image and text remain independent of community data.

“View on leaderboard” opens a new tab at the highlighted system. The link also works after an opt-out, a retake or a failed request. In these cases the quiz shows no inline figures. Only the leaderboard can fall back to the dated archive.

**On the leaderboard**

| Operator setting | Public explanation |
|---|---|
| Alphabetical, initial | “When closest matches tie, the first alphabetically gets the point. This favors systems earlier in the alphabet.” |
| Split, only after review | “Tied matches split one point equally. Shares for the first 980 results are estimates.” Before enabling this view, link to the dated method, limitations and change record. |

Show the combined count as **recorded results**, the historical cutoff and a separate “updated through” date for the public snapshot. These are voluntary contributions and legacy records. A browser can be shared, cleared or replaced. Avoid claims about unique people, representativeness or how common a belief is. Keep historical-only fallback clearly dated if a live view is unavailable.

## Counting and publication

Freeze the [v1 baseline](v1-baseline.json), the 40 canonical [IDs](../../js/catalogue.js), and the old English alphabetical order. The sorted IDs reproduce that order for this catalogue, as checked in tests. Never use browser locale, shuffled options, selected breakdown, commitment or display rounding to break a statistical tie.

The proposed series key `community-v1` fixes questionnaire `v1` (both existing English wordings), catalogue `v1-40`, scoring `v1`, counting `equal-share-v1` and participation `first-included-per-browser-v1`. Website patch versions and changes of public view do not create a new series or renew eligibility. A changed definition needs a new series and compatibility review. A changed catalogue also starts a new browser allowance. Keep old results attached to their edition. Neither 1.9 nor 2.x may silently inherit these totals.

For a complete quiz, take every distinct system at the minimum exact distance. With k leaders:

1. Increment accepted completions by one and tied completions by one if k exceeds one.
2. Increment the old alphabetical winner's count by one. This preserves the original tie rule. The former browser deduplication behavior differed and cannot be recreated.
3. Give each leader 1/k point and increment its sole or shared appearance count. Store **720,720 integer units per point**, divisible by every k from 1 to 16. The largest possible tie is 16. Exactly 15 leaders never occur in this edition. Validate membership in the 3,921 attainable sets, including unique canonical IDs. A plausible set alone cannot establish a genuine completion.
4. For research only, add the same units to the row for the old winner and column for each recipient, including the winner. Keep this matrix out of the public read path. Each row sums to the corresponding alphabetical count times 720,720. Each column sums to that system's split units. Separate evaluation blocks must reconcile over their own time windows.

For each N accepted results, alphabetical counts sum to N and split units sum to N × 720,720. Sole appearances sum to N minus the tied count. Shared appearances overlap. They measure how often a system participated in ties, not its share of points. Do not infer old sole or shared counts.

| Public view | Original contribution | New contribution | Denominator |
|---|---|---|---|
| `alphabetical` | Frozen counts | Alphabetical counts since launch | 980 + N |
| `split` | One reviewed historical estimate totaling 980 | Exact fractional credit since launch | 980 + N |

Each view selects one input per era. Never add a second copy of any result. In the first view a new Deism / Subjective Idealism tie changes the two counts from 16 and 3 to 17 and 3. In the second it adds 0.5 to each system's **estimated** historical baseline. Both totals are 981. Rank by exact units, sharing competition ranks (1, 2, 2, 4). Round percentages only for display. With no community results, the first view exactly reproduces the archive.

Use a reviewed, versioned estimate artifact with cutoff, method, input checksums, complete nonnegative per-ID units summing to 980 points and an uncertainty report. Preserve exact ties when quantizing estimates and document any residual allocation. The offline function checks numerical integrity. In production allow only an explicitly approved artifact by digest. Reject missing, stale, mismatched and malformed inputs. Build the next snapshot from one consistent read, check the sums, then publish it atomically. Keep the last good snapshot on failure. Continue both counts after switching so rollback can use the original view at the **current** N.

## Participation and retention

| Browser state for this catalogue | Required behavior |
|---|---|
| No marker | Show the default-on switch unless this browser previously turned it off. Turning it off sends nothing and does not consume eligibility. |
| Enabled at completion | Reserve one random, catalogue-scoped receipt in browser storage before sending. Coordinate tabs so simultaneous completions cannot create two reservations. |
| Pending or lost acknowledgment | Reconcile the original receipt. Retry only the same request with the same receipt. Never substitute a retake or create a second receipt on timeout. |
| Acknowledged | Keep an accepted flag for the catalogue and discard the browser receipt. Retakes show the local reminder. |
| Definitively rejected without counting | Release the reservation. A later completed quiz can contribute if enabled. |
| Storage unavailable, corrupt or unresolved | Keep results local. Explain the status. No silent submission or assumption of success. |

**Service boundaries**

- Accept only the active series, an opaque random receipt and the complete leader set. Enforce idempotence and update all totals in one transaction. A concurrent duplicate must have no statistical effect. For a pending receipt on reload, check status without persisting leaders on the device. Resolve missing acknowledgments before allowing another attempt. A failed lookup alone cannot prove an earlier submission will never commit.
- Keep only a receipt digest scoped to the catalogue and acceptance status for deduplication while writes are possible. Store it separately from statistical totals. No receipt-to-match lookup, answer vectors, commitment, user accounts, fingerprinting, per-event tie sets or request bodies in application logs. Delete receipts after permanently closing writes and retries for that catalogue. Audit operator access, infrastructure logs and backup retention before launch. Do not promise anonymity.
- Keep per-system totals and series metadata for reproducibility. Restrict the research matrix to the operator. Use coarse, disjoint aggregate blocks for validation. No visitor attributes or fine-grained dates. Review retention at catalogue closure and delete research blocks once the decision is documented. Keep any approved aggregate estimate and its methodology separately.
- **Publish after each successful contribution.** The public count grows immediately. The 20-result batching proposal was dropped. Someone comparing successive snapshots could infer a change, especially after a switch to fractional credit. Never return individual receipts, the underlying winning sets or the research matrix from the leaderboard endpoint.

## Historical reconstruction research

Run `npm run leaderboard:audit` offline. The printed scenarios use the public snapshot, the current v1 scorer and the [reviewed AI studies](../../studies/published/manifest.json). They have no path into the public build. No API key or additional model calls are needed.

**Why the correction is uncertain.** The archive lost the full winning sets. For example, the same 16 Deism records could all represent sole wins or all be two-way ties with Subjective Idealism. Holding other results fixed, those explanations transfer zero or eight points. Repeated participation, changes to the early catalogue and participation in the new series also limit comparability. Tracking [began with 33 systems](https://github.com/awjuliani/metaphysics-quiz/tree/bce3da5dea4550c6c15f79705a0c1ee8e83e6cf5) and the [later client](https://github.com/awjuliani/metaphysics-quiz/blob/v1.0.0/js/quiz.js) suppressed repeats by winner. The surviving counts cannot separate those periods.

**Exhaustive v1 check.** Of 65,536 complete profiles, 29,926 tie. Only 3,760 of 15,021 two-way ties connect nearest neighbors in either direction. The system map therefore misses most possible two-way ties. Of 3,921 distinct winning sets, 1,726 identify a single complete answer profile. Those sets account for 1,726 of the 65,536 possible profiles. Neither proportion estimates human traffic.

**Reproducible stress test.** Group profiles by the alphabetical winner. Estimate the expected equal split within each group, then multiply by that winner's observed count. The uniform scenario weights all compatible profiles equally. The nearer scenario divides weight by four per extra distance step to the closest match. Both are assumptions. Separately, discard the tie information from 380 completed revised AI quizzes, reconstruct from alphabetical totals, and compare with the actual splits. Distribution error is the sum of absolute per-system credit differences divided by twice the number of quizzes.

| v1.7.1 comparison | Distribution error on AI quizzes | Illustrative Absolute Idealism credits out of 980 |
|---|---:|---:|
| As recorded | 5.85% | 82 |
| Uniform | 8.44% | 28.7 |
| Nearer ×4 | 5.14% | 52.4 |

The archive column is a sensitivity check only. The 380 AI quizzes had 45 ties and a very different distribution from uniform profiles. These examples do not validate a human correction.

**Before considering a switch**

1. Freeze the candidate method and evaluation plan before examining later validation blocks. For each old winner, divide its private transfer row by the row total to estimate the average distribution of one credit. Preserve observed alphabetical credit for unsupported rows and report how much of the 980 that leaves untouched. Specify a sparse-row policy before testing.
2. Apply the fitted proportions to the alphabetical counts in independent, later blocks. Compare predicted and actual split distributions. Fitting and testing on the same totals would reproduce them by construction. Compare with leaving counts alone and both offline scenarios. Report error, coverage of the historical counts, per-system changes, uncertainty across blocks and sensitivity of ranks to sparse rows.
3. Keep the alphabetical view unless a reviewed method consistently improves on the raw counts in held-out blocks, is robust to plausible assumptions and has adequate historical coverage. Agree on quantitative acceptance criteria before the first validation block. If evidence is insufficient, wait. New observations cannot recover a unique historical answer or correct visitor selection.
4. No automatic switch. Require editorial approval of the estimate, clear public wording, and a tested rollback. Never overwrite the frozen file or add AI observations to community totals.

## Acceptance cases for the 1.8B service

The offline calculator assumes the input has already passed admission and deduplication. A second copy of a completion passed to the calculator will count twice. Exercise the following against the actual service in isolation before connecting the site.

| Case | Required outcome |
|---|---|
| Two tabs finish with contribution enabled | One tab reserves the browser's catalogue slot atomically before sending. The other sees a pending or accepted marker. Only the reserved result counts. |
| Two requests with the same receipt race | One commit. A replay cannot change the accepted result, even with different leaders. The response discloses no earlier match names. |
| The write succeeds but the response is lost | Resolve by receipt. A retry cannot add another point. A retake cannot replace the pending result. |
| A write fails halfway through | Receipt, both sets of counters and research totals commit together or all remain unchanged. Simulate failure at every boundary. |
| The service rejects the request | An impossible set, old series, malformed payload or disabled service never changes a count. A definitive rejection leaves the browser eligible. |
| A snapshot fails validation | Continue serving the last verified public snapshot with its original date. Never expose the private matrix, receipts or partially updated totals. |
| Catalogue or display changes | A new catalogue gets a separate marker. A deployment, rollback or change of public counting method preserves the existing marker. |

## Implementation status

- **1.8B** — Local HTTP service, Firestore transactions, browser controls and receipt handling are implemented. The original collection stays closed to writes.
- **1.8C** — The [leaderboard](../../leaderboard.html) and [result breakdowns](../../quiz.html) are ready for local review. [Browser tests](../../tests/participation.spec.js) cover both views, opt-out, reminders, concurrent tabs, lost acknowledgments, unavailable data, switching systems and narrow screens.
- **1.8D** — The [local recovery and upgrade rehearsals](../../leaderboard/README.md#local-release-rehearsal) exercise both public modes, independent write shutdown, export, restore, deduplication and rollback to v1.7.1. The new Firebase project has its own budget alerts and daily backups. Check the first managed backup and document a hosted recovery test separately from the local rehearsal. No historical estimate is required to launch.
