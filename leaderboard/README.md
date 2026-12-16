# Community leaderboard service and interface · v1.9

For the separate v2 service, full credit for ties, optional commitment sharing, archive and transition procedure see [Human perspectives](../docs/review-2026/community-2.0.md). The instructions below describe the first edition. The `enabled` setting continues to accept only first-edition submissions.

[Counting and participation](../docs/review-2026/leaderboard-1.8.md) · [Quiz client](../js/community-client.js) · [Service](service.js) · [Firestore adapter](firestore.js) · [Integration checks](../tests/firestore.rules.js)

**Provisioned 14 December 2026.** The v1.8.0 release enabled submissions. The [v1.9 rollout](../docs/review-2026/release-1.9.0.md) keeps the same endpoint and adds a separately validated series. The published v1.7.1 archive and its original database are independent.

## Try it

Use the [Java and Firestore emulator setup](../README.md#test-the-firestore-rules). Start from the repository root with Node 20+ and run:

```sh
npm run dev:community
```

Open the [quiz](http://127.0.0.1:8767/quiz.html) and [leaderboard](http://127.0.0.1:8767/leaderboard.html). The server on 8767 adds a local API address only to this preview. Port 8787 serves the API. Both bind to loopback. The temporary database uses the demo project and disappears when you stop the preview. Browser preferences and receipts survive a server restart. To simulate a different browser use a fresh browser profile or private window.

1. Finish with the default switch on. The first accepted completion brings the total to 981. Check the rank and share in the breakdown, then change systems and follow “View on leaderboard” to the highlighted row. A retake should show a reminder and leave the total unchanged.
2. In a fresh browser turn it off, finish, and verify the count stays unchanged. The final question repeats the switch. Private attempts display a link to the board without fetching counts automatically. The browser remembers an opt-out until the visitor changes it.
3. Try the quiz while the API is unavailable. Results should still render. Only a pending receipt can be checked later. The leaderboard falls back to the labeled archive.

Run `npm run test:rules` for the actual database and HTTP service in isolation. Run `npm run test:e2e -- tests/participation.spec.js` for browser tests with simulated responses. Run `npm run test:full` for both plus the regular build and recovery checks. No Firebase login or production data is needed.

## Interface

| Request | Meaning |
|---|---|
| GET `/v1/leaderboard` | Current public view. Contains the method, counts, dates, community counts by catalogue in `catalogueTotals` and 40 ranked rows. The public series identifier remains `community-v1` for older readers. No individual results or private research data. |
| POST `/v1/contributions` | JSON with exactly `series`, `receipt` and `leaders`. Use `community-v1-9` for the five revised placements or `community-v1` for the old catalogue, a random UUID v4 and all closest canonical IDs. The server validates the complete set against the specified catalogue. |
| POST `/v1/resolve` | JSON with exactly `series` and `receipt`. Returns the existing status. If unused, permanently cancels this receipt so a late submission cannot subsequently count. |

The browser reserves its receipt under a catalogue-scoped Web Lock before sending. It only submits when a completed quiz still has participation enabled. Raw answers, commitment and score breakdown stay local. A successful status is either `accepted` or `cancelled`. A duplicate cannot replace an earlier set. An explicit invalid, paused or rate-limited response to the original submission leaves the next quiz eligible. A failed receipt lookup keeps the original reservation pending. After an ambiguous failure the client retains the receipt, checks it and prevents another submission. Opting out does not retract an already counted result.

Permanent browser storage and Web Locks are required to contribute. Clearing storage or using another browser can permit a second contribution. This measures results, never verified identities. The server can validate that a combination is possible but cannot establish how someone actually answered. The origin check, rate limits and receipt deduplication limit ordinary mistakes and bursts. They do not eliminate fabricated submissions.

## Persistence and recovery

The `community-v1` and `community-v1-9` collections are private. Each keeps its own totals, credit projections, receipts and research blocks. The service uses [Firestore commits](https://firebase.google.com/docs/firestore/reference/rest/v1/projects.databases.documents/commit) with [version preconditions](https://firebase.google.com/docs/firestore/reference/rest/v1/Precondition) and bounded retries. At the site's scale one aggregate document per catalogue keeps updates simple. Monitor contention before increasing traffic.

| Document | Stored value |
|---|---|
| `receipts/items/{digest}` | SHA-256 of catalogue and random receipt as the key. Value is only accepted or cancelled. |
| `totals` | Counts, integer split units, appearances, active month count and daily request allowance usage. |
| `research/blocks/YYYY-MM` | Monthly credit transfers for historical research. No per-completion winning sets. |
| `snapshot` | Latest consistent alphabetical and split inputs. Only the selected projection leaves the service. |

An accepted transaction updates all four together. A v1.9 write also updates the day and shared allowance counter in the v1.8 totals document, keeping the daily limit global. Its v1.8 result counts do not change. A cancellation writes a receipt and updates the allowance alone. The last published snapshot survives a failed commit. An inaccessible or invalid response leaves the browser with the original dated archive. A change to the operator's display mode does not affect the stored counts or browser eligibility.

Before production, rehearse a consistent backup and restore of the entire new database in isolation. Pause writes before restoring, reconcile receipts, both credit totals, research blocks and the public snapshot, and verify the expected cutoff. Never restore just the counters or replay uncertain requests. Retire receipt digests when the edition permanently closes. Keep research blocks only for the review period. Review platform request logs and retention before enabling traffic.

## Local release rehearsal

The default tests run offline. The local preview and tests cannot submit to the hosted service.

1. Run `npm run test:rules` after the local setup above. The existing [historical rules](../firestore.rules) and the [private database rules](firestore.rules) are checked separately. Keep them separate. The private rules deny browser access even to the historical path.
2. The [recovery drill](../tests/leaderboard-recovery.js) creates a December tie, a January sole match and a cancelled receipt. It switches to the default paused service, checks that reads and earlier confirmations still work and that new decisions cannot be created, then takes a local export. It stops the source emulator before loading the export in a fresh one. The temporary directory is removed after the test.
3. Compare all three receipt decisions, the counters, both monthly blocks and the snapshot. Alphabetical and split views should each total 982. The historical estimate in the test is synthetic and lives only in the temporary directory. Reverting the method must reproduce the original rankings. A service clock behind the latest stored day must leave counters untouched. Retrying an accepted and a cancelled receipt must leave all seven documents unchanged. A fresh result then takes both views to 983.
4. Run `npm run release:rehearse` to rebuild the pinned v1.8.0 package. The test alternates editions in one browser cache, checks the distinct scores, verifies that both show the same fixture of 981 results and preserves opt-out across rollback. Any POST fails the check.
5. Run `npm run test:full` to include both drills, the data tests and browser tests. With WebKit installed, use `npm run release:rehearse -- --webkit` for the additional cache checks.

## Hosted service

- [Firebase project](https://console.firebase.google.com/project/metaphysics-leaderboard/overview) and [Cloud Run service](https://console.cloud.google.com/run/detail/us-central1/leaderboard/metrics?project=metaphysics-leaderboard) in `us-central1`. The [public endpoint](https://leaderboard-736259782868.us-central1.run.app/v1/leaderboard) initially returned all 40 systems and 980 alphabetical records.
- The default database uses Firestore Standard in Native mode with deletion protection, private [rules](firestore.rules) and seven days of daily backups. The runtime service account has a custom role for document reads, creates and updates. The builder uses a separate account with read access to the private staging bucket, image upload access to the quiz repository and permission to write logs. The bucket has a one-day lifecycle rule on the staged sources.
- Initial Cloud Run revision `leaderboard-00001-6db` serves the image built from Git revision `408cbca` at digest `sha256:784267bd4d0818a6e232aa35ab94bbbc0eed1691cb7258c33c79a3383a8d367c`. A temporary job using that image and runtime identity confirmed acceptance, duplicate suppression, cancellation, persistence and pausing in a separate named database. Both temporary resources were removed. The default database received no test contributions.
- The default logging bucket retains logs for 30 days. Platform request logs can contain network metadata. Never add result data to request URLs or application logs. The local recovery test verifies application behavior. Check the first successful managed backup before relying on it and rehearse [restoration to a separate database](https://docs.cloud.google.com/firestore/native/docs/backups) with writes paused before changing the target.

[Service account requests use IAM](https://firebase.google.com/docs/firestore/use-rest-api), so browser rules alone cannot protect the old collection from a privileged service. Deny direct client reads and writes to the new database. Grant only the service permissions needed to read, create and update documents. Use [Cloud Run service identity](https://docs.cloud.google.com/run/docs/securing/service-identity) and never ship a service key. The local adapter accepts only a loopback emulator, with a fixed demo project.

Build from a clean checkout using `docker build -f leaderboard/Dockerfile -t quiz-leaderboard .`. Use the Dockerfile-specific allowlist and inspect the image before deploying. Never upload the whole development checkout as a source bundle. The production container listens on `PORT`, default 8080. It accepts browser requests from the exact HTTPS origins `metaphysicsquiz.com` and `awjuliani.github.io` during the domain transition. The `www` hostname redirects to the apex. Browser receipts and opt-out preferences are local to each origin. A visitor opening the new address should check their sharing choice again. No administrative routes are exposed.

| Operator setting | Default and effect |
|---|---|
| `LEADERBOARD_PROJECT` | Required on Cloud Run. Use a separate project with its own default database. |
| `LEADERBOARD_DATABASE` | Defaults to `(default)`. A [restored database](https://docs.cloud.google.com/firestore/native/docs/backups) may have a new name. Verify it with writes disabled before any cutover. |
| `LEADERBOARD_WRITES` | Off unless exactly `enabled`. Reads remain available. Roll out a disabled revision to pause new writes. |
| `LEADERBOARD_DAILY_LIMIT` | 500 new receipt decisions per UTC day across all instances, including cancellations. 0 blocks new decisions. HTTP POSTs also have a per-process limit of 60 per minute. |
| `LEADERBOARD_ESTIMATE_FILE` and `LEADERBOARD_ESTIMATE_SHA256` | Leave unset for alphabetical credit. Supply a reviewed, read-only JSON file and pinned digest together for split credit. Check `id`, `asOf` and `creditUnits` against the methodology. Removing both reverts the view. No estimate is included. |

**Operating budget.** Request billing, minimum zero instances, maximum one. The project-only $5 monthly budget emails billing administrators and users at 50%, 90% and 100% of actual spend. Neither the alert nor the submission limit caps the bill. A v1.9 acceptance normally uses five document writes and about five reads. A board visit usually reads two snapshots. A confirmed result also reads the public board once to show the selected system’s rank. At the configured daily admission ceiling, 500 v1.9 acceptances would write 2,500 documents, before retries or other workloads. Compare with the [Firestore free quota](https://firebase.google.com/docs/firestore/pricing) and [Cloud Run pricing](https://cloud.google.com/run/pricing) for the chosen account and region. Storage, networking, image builds, logs, backups and traffic can incur charges.

## Launch and pause

With an authorized operator session, check the public read and the revision serving traffic. Confirm that the `LEADERBOARD_PROJECT` value is `metaphysics-leaderboard`, the active database is the default one, and the historical estimate variables are absent. Keep writes paused until the public launch is authorized. The server gate and Pages deployment are independent.

```sh
npm run build
node scripts/check-pages.js --hosted-leaderboard
gcloud run services describe leaderboard --project=metaphysics-leaderboard --region=us-central1
```

After launch approval, set the write flag using the command below. For an emergency stop or before rolling Pages back, use the same command with `LEADERBOARD_WRITES=paused`. Verify that the new revision receives all traffic and old requests have drained. A pause keeps leaderboard reads and existing receipt checks available. Never send a valid test contribution to the real board while it is enabled.

```sh
gcloud run services update leaderboard --project=metaphysics-leaderboard --region=us-central1 --update-env-vars=LEADERBOARD_WRITES=enabled
```

Recheck the public board and confirm the site's submission setting after each change. A website rollback must preserve the database, daily backup schedule and browser receipts.
