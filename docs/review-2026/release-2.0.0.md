# What’s new in 2.0

**Second edition · December 16, 2026.** [Take the quiz](https://awjuliani.github.io/metaphysics-quiz/quiz.html) · [How it works](https://awjuliani.github.io/metaphysics-quiz/improve.html) · [Development history](plan-2.0.md)

## For quiz takers

- **Eleven questions, one version.** Each question has four possible answers. Open a short explanation or an example whenever a distinction is unfamiliar. On the Dimensions page all 44 examples are visible, and Both and Neither name the positions they refer to.
- **44 systems.** The catalog includes Aristotelianism, Jainism and Nahua Process Metaphysics. Open any position to see why we assigned it. There are 484 individual explanations. The correction form includes the system, dimension and current interpretation.
- **Three cornerstones per system.** A step away from one of a system’s three central answers counts as 1⅓ steps. Other steps count as one. Adjacent answers are one step apart, opposite answers two. The maximum is 24. Results show the calculation and give all exact ties equal standing.
- **A new map.** Compare Systems and the map average the two scores obtained by using each system’s cornerstones in turn. The 44 stars form eight groups. Arrows show nearest neighbors, including ties. A neighbor can have a closer match of its own.
- **Human perspectives.** Every closest system receives a full match, even in a tie. Compare match rate, average similarity when matched and overall similarity. Identification rate uses only commitments people explicitly choose to share. Result sharing starts on for eligible browsers and respects an earlier opt-out. Sharing a commitment starts off.
- **AI perspectives.** Seven families and 27 model versions completed 540 rounds with 535 valid quizzes and 531 valid direct choices. Quiz scores use the same rule as human results. A model’s direct choice and its explanation are separate evidence. The [study notes](ai-2.0.md) describe the two menus, exclusions and downloads.

The first edition keeps its eight questions, 40 systems, original scoring, AI studies and historical leaderboard under `v1/`. An archive notice links to the new quiz. The [historical leaderboard](https://awjuliani.github.io/metaphysics-quiz/v1/leaderboard.html) preserves 981 results through December 15, 2026 with the original alphabetical tie rule. New results start at zero because the questions, catalog and counting rules changed.

## For maintainers

### H2 · Build and recovery

Run `npm run release:rehearse` with full Git history, tags and the [browser dependencies](../../README.md#verify-compatibility). This writes a separate site, manifest and ZIP under `release-artifacts/rehearsal/`. Its 981-result v1 board is a test fixture. Use the scripted checks to inspect this production-shaped build. For interactive use, run `npm run dev:v2`, which directs submissions to loopback. The packaged HTML contains the real service URL.

The checks intercept requests under the Pages project path. They cover both desktop and phone layouts, all ten pages per edition, quiz results, links, map selection, board rows, model reports, downloads and the opt-out during upgrade, recovery and upgrade again. The release client also checks both home URLs, versioned assets and file digests after deployment. Existing v1 CSV and JSON download URLs retain their original bytes at the root as well as in the archive.

[Release configuration](../../release.json) pins recovery to the annotated v1.9.1 tag at `f8dfe5f839191377dc0b07733baadf0ccbf458c6`. Recovery reproduces the actual deployed ZIP from that tag. The read-only archive has separate HTML and a frozen snapshot, so it cannot stand in for the rollback package.

### H3 · Migration rehearsal

Completed locally on December 16, 2026. A clean clone of `27afad9` with no Git remote passed `npm run test:full`. A separate pass with `node scripts/check-pages.js --rehearse --webkit` exercised cached upgrade, recovery and upgrade again in Chromium and WebKit at 390 and 1280 pixels, including preservation of the opt-out.

The additional checks below used temporary checkouts and loopback services. The 982 results are a test case, never a production count.

| Step | Evidence |
|---|---|
| Freeze | Started the compatible service using the files listed by the Dockerfile and its allowlist. Added one v1.8 and one v1.9 result to the original 980, paused both versions, confirmed both old receipts and verified 40 unchanged rows. Exported the Firestore emulator and restored into a fresh emulator. |
| Package | Ran the archive command on the public response. Committed the normalized test file and checksum only on a detached HEAD in the disposable clone. Ran the production preparation command offline. A second clean clone reproduced the same 106-file ZIP byte for byte. Only the frozen board differed from the standard rehearsal. Verified both editions under the project path, 117 file and URL checks locally, and the v1.9.1 recovery digest. |
| Switch | Connected the packaged pages to the isolated HTTP service on a second loopback port. The archive made no API requests. A paused quiz still returned a result. Opening v2 kept both older submission paths closed. The new series began at zero. |
| Recover a missing acknowledgement | A socket disconnect caused Chromium to repeat the same submission. A truncated response caused the quiz to resolve the original receipt. Each trial used a fresh restore. Each produced one completion, nine full matches, one shared commitment and nine private shares of 280 units each. All 44 agreement totals matched direct scoring. A duplicate, cancelled receipt and retake left totals unchanged. |
| Roll back and resume | With writes paused, switched to the verified v1.9.1 site and back. Exported again and restored into a fresh emulator. Both boards, the private weighted totals and the accepted receipt survived. After reopening v2, a new completion increased its total from one to two. The historical total remained 982. |

The rehearsal exposed a gap in the ordinary hosted check. It could validate the archive and the current board separately while missing a change to the hosted v1 data. The new `--cutover` check reads both public endpoints and verifies the entire pinned snapshot and an empty weighted series. It accepted the restored test state, rejected a changed allocation with the same total and stopped after the first v2 submission. The check cannot prove that writes are disabled. Confirm that independently.

Docker was unavailable locally. The rehearsal executed the staged Node service directly. Image build, hosted permissions, managed backups, traffic routing and the final snapshot remain live release checks. No test counts or receipts were sent to the hosted service.

### H4 · Authorized cutover only

1. Follow the [community handover](community-2.0.md#release-handover). Deploy the compatible service, pause both editions, drain old revisions, back up the database and confirm the final v1 counts are stable.
2. Save the public v1 leaderboard response outside the checkout. Run `node scripts/archive-v1.js /path/to/public-board.json`. This writes only normalized public fields to `data/final-board-v1.json` and refuses to overwrite an existing file. Verify the cutoff, all 40 rows and the original 980 plus both catalog totals. Put the printed SHA-256 in `archive.snapshotSha256` in `release.json`. Commit the reviewed public file and pin together.
3. Use a clean build directory. Run `npm run release -- 2.0.0 --prepare` and `node scripts/check-pages.js --hosted-leaderboard --cutover`. Confirm the empty weighted board and the frozen v1 snapshot. Use this flag only at the initial transition, before accepting any v2 results. The [packager](../../scripts/package-release.py) checks the output against a separate checkout of HEAD and pinned data hashes. The release workflow cannot use a rehearsal ZIP.
4. Follow the [Pages guide](release-automation.md) for CI, manual deployment and live verification. Keep writes paused until the root, archive, downloads and both boards are verified. Enable only the v2 series and verify the service state. Record the final snapshot, backup, deployed revisions and verification evidence.
5. If recovery is needed, pause writes, preserve both series and restore the pinned previous Pages package. Leave the compatible service available for receipt resolution. Reopening v1 requires a separate decision and a new snapshot if counts change.
