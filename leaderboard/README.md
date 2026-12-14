# Community leaderboard service and interface · 1.8B–C

[Counting and participation](../docs/review-2026/leaderboard-1.8.md) · [Quiz client](../js/community-client.js) · [Service](service.js) · [Firestore adapter](firestore.js) · [Integration checks](../tests/firestore.rules.js)

**Local preview only.** The ordinary Pages build has no API address. Production, billing, Firestore rules and the 980 historical records are unchanged.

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
| GET `/v1/leaderboard` | Current public view. Contains the method, counts, dates and 40 ranked rows. No individual results or private research data. |
| POST `/v1/contributions` | JSON with exactly `series`, `receipt` and `leaders`. Use `community-v1`, a random UUID v4 and all closest canonical IDs. The server checks the complete set against the v1 answer space. |
| POST `/v1/resolve` | JSON with exactly `series` and `receipt`. Returns the existing status. If unused, permanently cancels this receipt so a late submission cannot subsequently count. |

The browser reserves its receipt under a catalogue-scoped Web Lock before sending. It only submits when a completed quiz still has participation enabled. Raw answers, commitment and score breakdown stay local. A successful status is either `accepted` or `cancelled`. A duplicate cannot replace an earlier set. A definite invalid request does not count. After an ambiguous failure the client retains the receipt, checks it and prevents another submission. Opting out does not retract an already counted result.

Permanent browser storage and Web Locks are required to contribute. Clearing storage or using another browser can permit a second contribution. This measures results, never verified identities. The server can validate that a combination is possible but cannot establish how someone actually answered. The origin check, rate limits and receipt deduplication limit ordinary mistakes and bursts. They do not eliminate fabricated submissions.

## Persistence and recovery

All paths below the new `community-v1` collection are private. The service uses [Firestore commits](https://firebase.google.com/docs/firestore/reference/rest/v1/projects.databases.documents/commit) with [version preconditions](https://firebase.google.com/docs/firestore/reference/rest/v1/Precondition) and bounded retries. At the site's scale a single aggregate document keeps updates simple. Monitor contention before increasing traffic.

| Document | Stored value |
|---|---|
| `receipts/items/{digest}` | SHA-256 of catalogue and random receipt as the key. Value is only accepted or cancelled. |
| `totals` | Counts, integer split units, appearances, active month count and daily request allowance usage. |
| `research/blocks/YYYY-MM` | Monthly credit transfers for historical research. No per-completion winning sets. |
| `snapshot` | Latest consistent alphabetical and split inputs. Only the selected projection leaves the service. |

An accepted transaction updates all four together. A cancellation writes a receipt and updates the allowance alone. The last published snapshot survives a failed commit. An inaccessible or invalid response leaves the browser with the original dated archive. A change to the operator's display mode does not affect the stored counts or browser eligibility.

Before production, rehearse a consistent backup and restore of the entire new database in isolation. Pause writes before restoring, reconcile receipts, both credit totals, research blocks and the public snapshot, and verify the expected cutoff. Never restore just the counters or replay uncertain requests. Retire receipt digests when the edition permanently closes. Keep research blocks only for the review period. Review platform request logs and retention before enabling traffic.

## Deployment proposal for 1.8D

Keep GitHub Pages for delivery. Run this dependency-free Node service on Cloud Run with a dedicated Firestore project and service account isolated from the historical database. [Service account requests use IAM](https://firebase.google.com/docs/firestore/use-rest-api), so browser rules alone cannot protect the old collection from a privileged service. Deny direct client reads and writes to the new database. Grant only the service permissions needed to read, create and update documents. Use [Cloud Run service identity](https://docs.cloud.google.com/run/docs/securing/service-identity) and never ship a service key. The local adapter accepts only a loopback emulator, with a fixed demo project.

Build from a clean checkout using `docker build -f leaderboard/Dockerfile -t quiz-leaderboard .`. Use the Dockerfile-specific allowlist and inspect the image before deploying. Never upload the whole development checkout as a source bundle. The production container listens on `PORT`, default 8080. It allows browser submissions only from the site's exact origin. No administrative routes are exposed.

| Operator setting | Default and effect |
|---|---|
| `LEADERBOARD_PROJECT` | Required on Cloud Run. Use a separate project with its own default database. |
| `LEADERBOARD_WRITES` | Off unless exactly `enabled`. Reads remain available. Roll out a disabled revision to pause new writes. |
| `LEADERBOARD_DAILY_LIMIT` | 500 new receipt decisions per UTC day across all instances, including cancellations. 0 blocks new decisions. HTTP POSTs also have a per-process limit of 60 per minute. |
| `LEADERBOARD_ESTIMATE_FILE` and `LEADERBOARD_ESTIMATE_SHA256` | Leave unset for alphabetical credit. Supply a reviewed, read-only JSON file and pinned digest together for split credit. Check `id`, `asOf` and `creditUnits` against the methodology. Removing both reverts the view. No estimate is included. |

**Operating budget proposal.** Start with request billing, minimum zero instances and maximum one, and a low billing alert such as $5 per month. Neither the alert nor the submission limit caps the bill. A normal acceptance uses four document writes and roughly four document reads. A leaderboard visit usually reads one document. A confirmed result also reads the public board once to show the selected system’s rank. At the proposed daily admission ceiling, 500 acceptances would write 2,000 documents, before retries or other workloads. Compare with the [Firestore free quota](https://firebase.google.com/docs/firestore/pricing) and [Cloud Run pricing](https://cloud.google.com/run/pricing) for the chosen account and region. Storage, networking, image builds, logs, backups and traffic can incur charges. No paid resources have been provisioned.

**Before enabling the public site** confirm project, billing, retention, operating owner and alert destination. Test the disabled and enabled revisions against isolated data, persistence after restart, concurrent writes, backup recovery and the service's public origin. Then configure the reviewed API address in the site build and update release acceptance checks. Keep the frozen fallback and test disabling writes separately from rolling back Pages.
