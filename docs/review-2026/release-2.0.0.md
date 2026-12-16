# What’s new in 2.0

**Release preparation.** The public site is still on v1.9.1. The [plan](plan-2.0.md) separates the offline build, the migration rehearsal and the live release.

## For quiz takers

- **Eleven questions, one version.** Each question has four possible answers. Open a short explanation or an example whenever a distinction is unfamiliar. On the Dimensions page all 44 examples are visible, and Both and Neither name the positions they refer to.
- **44 systems.** The catalog includes Aristotelianism, Jainism and Nahua Process Metaphysics. Open any position to see why we assigned it. There are 484 individual explanations. The correction form includes the system, dimension and current interpretation.
- **Three cornerstones per system.** A step away from one of a system’s three central answers counts as 1⅓ steps. Other steps count as one. Adjacent answers are one step apart, opposite answers two. The maximum is 24. Results show the calculation and give all exact ties equal standing.
- **A new map.** Compare Systems and the map average the two scores obtained by using each system’s cornerstones in turn. The 44 stars form eight groups. Arrows show nearest neighbors, including ties. A neighbor can have a closer match of its own.
- **Human perspectives.** Every closest system receives a full match, even in a tie. Compare match rate, average similarity when matched and overall similarity. Identification rate uses only commitments people explicitly choose to share. Result sharing starts on for eligible browsers and respects an earlier opt-out. Sharing a commitment starts off.
- **AI perspectives.** Seven families and 27 model versions completed 540 rounds with 535 valid quizzes and 531 valid direct choices. Quiz scores use the same rule as human results. A model’s direct choice and its explanation are separate evidence. The [study notes](ai-2.0.md) describe the two menus, exclusions and downloads.

The first edition keeps its eight questions, 40 systems, original scoring, AI studies and historical leaderboard under `v1/`. An archive notice links to the new quiz. The old totals use the original alphabetical tie rule. New results start at zero because the questions, catalog and counting rules changed.

## For maintainers

### H2 · Build and recovery

Run `npm run release:rehearse` with full Git history, tags and the [browser dependencies](../../README.md#verify-compatibility). This writes a separate site, manifest and ZIP under `release-artifacts/rehearsal/`. Its 981-result v1 board is a test fixture. Use the scripted checks to inspect this production-shaped build. For interactive use, run `npm run dev:v2`, which directs submissions to loopback. The packaged HTML contains the real service URL.

The checks intercept requests under the Pages project path. They cover both desktop and phone layouts, all ten pages per edition, quiz results, links, map selection, board rows, model reports, downloads and the opt-out during upgrade, recovery and upgrade again. The release client also checks both home URLs, versioned assets and file digests after deployment. Existing v1 CSV and JSON download URLs retain their original bytes at the root as well as in the archive.

[Release configuration](../../release.json) pins recovery to the annotated v1.9.1 tag at `f8dfe5f839191377dc0b07733baadf0ccbf458c6`. Recovery reproduces the actual deployed ZIP from that tag. The read-only archive has separate HTML and a frozen snapshot, so it cannot stand in for the rollback package.

### H3 · Before launch

Rehearse in a clean, disposable checkout using a test snapshot and isolated Firestore emulator. Check the committed package against a fresh reproduction, both API versions, isolation of weighted counters, old receipts, opt-out, duplicate and ambiguous submissions, backup restoration and rollback. Discard the test pin with the disposable checkout. No fixture belongs on the release branch.

### H4 · Authorized cutover only

1. Follow the [community handover](community-2.0.md#release-handover). Deploy the compatible service, pause both editions, drain old revisions, back up the database and confirm the final v1 counts are stable.
2. Save the public v1 leaderboard response outside the checkout. Run `node scripts/archive-v1.js /path/to/public-board.json`. This writes only normalized public fields to `data/final-board-v1.json` and refuses to overwrite an existing file. Verify the cutoff, all 40 rows and the original 980 plus both catalog totals. Put the printed SHA-256 in `archive.snapshotSha256` in `release.json`. Commit the reviewed public file and pin together.
3. Use a clean build directory. Run `npm run release -- 2.0.0 --prepare` and `node scripts/check-pages.js --hosted-leaderboard`. Confirm the empty weighted board and the frozen total. The [packager](../../scripts/package-release.py) checks the output against a separate checkout of HEAD and pinned data hashes. The release workflow cannot use a rehearsal ZIP.
4. Follow the [Pages guide](release-automation.md) for CI, manual deployment and live verification. Keep writes paused until the root, archive, downloads and both boards are verified. Enable only the v2 series and verify the service state. Record the final snapshot, backup, deployed revisions and verification evidence.
5. If recovery is needed, pause writes, preserve both series and restore the pinned previous Pages package. Leave the compatible service available for receipt resolution. Reopening v1 requires a separate decision and a new snapshot if counts change.
