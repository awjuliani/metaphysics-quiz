# T4 classification round

**Round complete.** [Findings](findings.md) · [Voting register](register.md) · Rebuild the register with `node register.js > register.md` from the three original local reports.

## Original collection procedure

Use a fresh session each for Codex, Claude and Gemini. All three can use the same local checkout. Give each the same sentence.

> Follow the instructions in `docs/review-2026/taxonomy-2.0/classification/instructions.md` and complete the independent T4 classification of all 40 systems for your model family.

The three files go in this directory's ignored `responses/` folder as `codex.json`, `claude.json` and `gemini.json`. Each run needs Node 20+ and produces one file. The classification files are local until committed. A separate checkout needs the packet too. For stronger isolation, extract the portable ZIP into an empty directory per reviewer, open that directory as the workspace and use the same sentence. Gather the three JSON files at the paths above.

The fixed input is the [T4 wording](../t4.md), [interpretations](../t4-interpretations.md) and public v1.9.1 names, scope descriptions and reading recommendations. There are no incumbent profiles, prior votes, scoring targets or suggested labels in the packet. The same items and options appear in three reproducibly varied orders. Descriptions can suggest answers and models may share sources. Agreement measures convergence on these readings, without establishing historical truth.

## After collection

From this directory run

```sh
node classify.js status
node compare.js
node compare.js --json
```

Status is read-only. Comparison requires three valid responses and writes only to stdout. It matches permanent system IDs and dimension IDs, with the exact label as the vote. JSON includes all the reasons, evidence keys, scoped readings, per-system and per-dimension counts and pairwise agreement. Check evidence and scope especially where three reviewers reach the same answer by different routes.

- The 400 cells divide into unanimous, majority (2–1), split (1–1–1), twoWithAbstention (2–0 with one abstention) and unresolved (remaining cases). Report the denominator for any percentage. Only the first three categories have three votes.
- A partial fit casts one qualified vote. Within unanimous, allClear counts three clear fits. The separate allChecked count requires at least one checked reference from each reviewer for that cell. These subsets can overlap. Neither is a real vote. Disputed, gap, reject and unknown are abstentions.
- Pairwise agreement counts equal choices over the cells both reviewers labeled. No shared abstention counts as agreement. No score, automatic placement or catalogue edit follows from these results. Jaccard is reserved for comparing finalized system profiles.

## Verify or package

`node snapshot.js` checks the sanitized snapshot against the source documents and current catalogue. `node --test test.js` runs synthetic tests in isolation. Validation checks structure and provenance declarations only. Preserve this round if the inputs change.

To create a fresh reviewer ZIP at the repository root, use a new output path and include only these files.

```sh
dir=docs/review-2026/taxonomy-2.0/classification
zip -X release-artifacts/t4-classification.zip "$dir"/{instructions.md,input.json,classify.js,.gitignore}
```
