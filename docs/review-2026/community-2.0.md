# Human perspectives · Second edition

Human perspectives keeps the existing `leaderboard.html` URL and starts at zero. A person who contributed in v1 can contribute again in v2. A previous opt-out still applies and can be changed. The [local preview](../../scripts/preview-v2.js) and the production v1 website use different origins and stores.

## Review locally

Run `npm run dev:v2`. The [quiz](http://127.0.0.1:8768/v2/quiz.html) posts only to the same loopback server. Try the [local board](http://127.0.0.1:8768/v2/leaderboard.html) and [420 simulated results with 140 simulated commitments](http://127.0.0.1:8768/v2/leaderboard.html?demo=1). The latter is a read-only illustration. Neither view contacts production. Local counters reset when the process stops. Browser receipts and preferences persist. Use a fresh browser context for a new participant.

The [archive](http://127.0.0.1:8768/v1/) keeps the first quiz playable and retains profile fragments, AI study links, data downloads and the map. Its leaderboard uses the original 980 results until a final public snapshot is provided. Set `QUIZ_V1_SNAPSHOT` to a local file containing the public v1 leaderboard response to preview that snapshot instead. Production v1 remains live until the release cutover.

## Three quiz measures and one self-report

Each accepted completion counts once toward the total number of shared results. Every system tied for first receives a full match. This preserves the frequency of being a closest match even when several systems share a score. For each system, every agreeing bit earns four units on its three cornerstones and three units otherwise. The agreement fields ending in `Bits` store these weighted units. Each quiz has a maximum of 72 units, equivalent to 24 steps.

| Display | Numerator | Denominator |
|---|---|---|
| Match rate | First-place appearances including ties | All shared completions |
| When matched | Sum of agreements in first-place appearances | 72 times first-place appearances |
| Overall similarity | Sum of agreements across all shared completions | 72 times all shared completions |
| Identification rate | Commitments shared for this system | All explicitly shared commitments |

Match rates can sum to more than 100%. Compare the exact ratios before rounding. Equal values share a competition rank. A missing average sorts last. Only the headline for highest similarity when matched requires at least ten matches. This is a display choice to avoid highlighting a single unusually close result. All rows remain available, including those with fewer matches.

Only the first three measures appear in the headlines. Identification rates describe a self-selected subset. If eight of 140 shared commitments are for one system, its identification rate is 5.71% even if 420 results were shared. Until the first commitment, show a dash and no rank. Once there is a denominator, a system with no commitments has a rate of zero. Skipping the question or keeping a choice private has no effect on any identification rate.

Use the first three definitions for valid AI quiz runs within each model and study in 2.0E. A model’s direct selection has its own denominator and meaning. The v1 AI archive keeps its original displays.

## Data flow

The [quiz](../../v2/quiz.html) offers the same settings before the first question and on the last question. Sharing a result remains on by default unless previously disabled. Someone who selects a commitment can compare it privately regardless of either setting. A separate switch to also share that commitment appears only when result sharing is available and enabled. It starts off every time. Changing the chosen system or disabling result sharing clears that permission. The choice never affects scoring. On completion the [client](../../js/community-client.js) reserves a random receipt under a browser lock for series `community-v2-cornerstones` on catalog `v2-44-nahua`. Only the first shared completion in that browser counts. Clearing browser storage or using another browser can make a person eligible again. No identity check is implied.

- POST `/v2/contributions` accepts `series` (`community-v2-cornerstones`), `receipt` (UUID v4) and `answers` (the eleven keyed option values). The sole optional field is `commitment`, a canonical v2 system ID included only with explicit permission. The server validates and scores the answers itself. It stores no individual response records and accepts no client-calculated scores.
- POST `/v2/resolve` accepts only series and receipt. Return the existing decision or atomically close an unused receipt. If the request outcome is ambiguous, keep the receipt until confirmation. During a pause only existing decisions can be confirmed.
- GET `/v2/leaderboard` returns an edition identifier, total, last update day and the number of shared commitments (`identificationTotal`) and 44 rows of system IDs, matches, agreement sums and identification counts (`identifications`). A missing or invalid board never substitutes v1 results. The same origin checks and burst limits apply to both versions.

The private Firestore collection `community-v2-cornerstones` starts fresh. Leave any unweighted `community-v2` preview totals and receipts separate. The new collection uses the [existing deny-all client rules](../../leaderboard/firestore.rules). A single atomic commit updates the hashed receipt decision, aggregate totals and public snapshot. Receipts contain only accepted or cancelled. The [aggregate calculator](../../leaderboard/second.js) keeps per-system appearances, sole matches, cumulative agreement when matched and private split credit. One completion contributes 2,520 split units, divisible by each possible tie size through nine. The first edition's separate unit scale stays unchanged.

The 44 private answer counts record how often each corner was chosen for each dimension. For each catalog system, sum those counts times the weighted agreement with that corner to derive its overall similarity numerator. This exactly reproduces direct scoring. The counts cannot capture correlations between answers.

For each explicitly shared system, the private `commitments` totals record group size, how often that system was a closest match (including ties), the sum of weighted agreements with that system across the group, counts for every closest system and separate answer counts for each dimension. Only group sizes and their sum appear in the public snapshot. Receipts carry no commitment or answer data.

A one-person group’s private answer counts reveal its answers. As with any live aggregate, differences between snapshots can reveal information about a single contribution, especially early in the series. Avoid logging request bodies. Review this disclosure and publication cadence before launch.

## Release handover

These are steps for the eventual release. The preview does not change any cloud resources.

1. Deploy the compatible API with the existing v1 database. `LEADERBOARD_WRITES=enabled` keeps v1.8 and v1.9 active and v2 closed. `paused` or an absent setting pauses both. Only `v2` opens the second edition, which also closes both older submission paths. The active edition has its own daily counter. Keep the current database, IAM restrictions and allowed origin.
2. Pause both, drain earlier revisions and check that v1 totals are stable. Back up the whole database, including receipts. Capture the public alphabetical GET response from `/v1/leaderboard` and record its checksum and cutoff. Check the original 980 plus both newer catalog counts against the final public total.
3. Run `QUIZ_V1_SNAPSHOT=/path/to/board.json node scripts/build.js --archive-v1`. The [archive builder](../../scripts/archive-v1.js) validates all 40 counts and writes an offline copy to `release-artifacts/v2/v1/` with a link to the new root quiz. Include that directory at `/v1/` under the Pages project path at release. Test the snapshot, all legacy deep links and the AI downloads. Verify that the archive contains no submission API. The normal build still produces only the current first edition.
4. Publish the second edition with the reviewed v2 API address in place of the preview address. Exclude the example endpoint and local-only labels. Verify the empty board and historical snapshot before enabling v2 contributions. Cached first-edition clients continue to read the frozen results and receive a paused response on new submissions.
5. For rollback, pause writes, preserve both series and receipts, then restore the chosen frontend. Keep the compatible API in place to resolve pending receipts. Reopen v1 only if explicitly resuming that series. If it grows, capture a new final public snapshot at the next cutover. Restore database backups in isolation and reconcile all later accepted receipts before directing traffic there.

## Verification

- `npm test` checks the aggregate calculations, exact ranks, full credit on a nine-way tie, duplicate and cancelled receipts, and snapshot validation.
- `npm run test:e2e` covers separate commitment consent, changes of choice, opt-out, retakes, archived pages, result links, mobile sorting, the zero state and outages.
- `npm run test:rules` uses the [Java and emulator setup](../../README.md#test-the-firestore-rules). The [recovery drill](../../tests/leaderboard-recovery.js) simulates a first-edition submission, cutover, duplicate submissions, cancellation, export, restoration and rollback with no production credentials.
