# Three independent reviews for v1.9

**Completed review** · [Findings and recommendations](findings.md) · [Full comparison and hypothetical scoring effects](comparison.md) · [Editorial decisions and sources](editorial.md)

**Approved classifications** · [Five approved changes, the Huayan decision and preview instructions](placements.md)

Run `node compare.js` in this folder with the three original responses present to regenerate the quantitative comparison. The editorial interpretation in `findings.md` is a separate, human-readable assessment for the December 14 reports. Check the input fingerprints before reusing it.

**Goal.** Identify defensible corrections to the catalogue while holding the v1.8.0 quiz and scoring fixed. Each reviewer makes 320 placement judgments and 120 editorial judgments. The three reviews cover the same 440 decisions. This is an editorial review, separate from the AI quiz study.

## Run the reviews

Give each coding agent a fresh session in a checkout containing this directory. Use the same message for Codex, Claude and Gemini.

> Follow the instructions in `docs/review-2026/catalogue-1.9/instructions.md`.

The [shared instructions](instructions.md) cover input, research, all 40 systems, the output format and validation. Each agent works independently and writes one local file. The three agents can share a checkout. For stronger separation use isolated checkouts with comparable research access and collect the three files together afterward.

| Agent | Response relative to this directory |
|---|---|
| Codex | `responses/codex.json` |
| Claude | `responses/claude.json` |
| Gemini | `responses/gemini.json` |

The input helper checks a digest of the v1.8.0 quiz wording, stable IDs and editorial fields. Each reviewer gets the same material with different presentation orders. The helper omits existing placements. Agents with repository access can still see prior work, so separation depends on following the instructions. Preserve any disclosed prior exposure in the comparison.

## How we will compare the results

Freeze the original reviews before revealing the v1.8.0 profiles. Keep any repairs to formatting or references separate. Match by the unchanged system ID and exact field key. Record which reading each model reviewed before interpreting identical or divergent answers. A change in the intended tradition can affect the entire profile.

| Pattern | Editorial treatment |
|---|---|
| Three reviewers choose the same answer for the same reading | Record unanimous agreement. If different from v1.8.0, prioritize the proposed correction for evidence review. |
| Two choose the same answer | Record the pair, the third view and its strongest objection. Distinguish a contrary vote from an abstention. Check whether the dissent supplies stronger evidence. |
| All differ, or apparent agreement concerns different readings | Resolve scope or seek specialist input. Retain the published value provisionally. |
| Two or more identify a gap | Record the missing distinction for 2.x. A taxonomy problem supplies no replacement score. |
| Evidence is missing | List the passage or expertise needed. Leave the question open. |

Count **fit** and **partial** as single preferences. Report an additional fit-only count so forced approximations are visible. Never count disputed alternatives, gaps or unknowns as votes for an answer. Keep the denominator of three visible, including a two-vote preference with a silent third. Flag noncomparable readings separately. Require a direct comparison with the incumbent, including its strongest defense, before proposing a change. A clear factual error can deserve attention even if only one reviewer spots it.

For names, descriptions and recommended texts, compare the **specific issue and proposed remedy**. Two requests to revise a description for unrelated reasons give no consensus on either edit. Split compound critiques into claims. Two spellings for the same new name or editions of the same work may agree in substance. Separate agreement on a defect from agreement on a replacement. Draft one human-readable revision and preserve minority objections.

Report counts by dimension and by editorial field. For each reviewer pair, report exact option agreement over comparable single choices and the number excluded by reason. Show unanimous, two-vote and unresolved totals across all cells. Avoid numeric correlation of arbitrary category codes. Shared sources and training can make the same mistake recur. Inspect cited passages and source independence, especially for disputed or weakly supported proposals. No confidence weighting or automatic edits.

**Return for approval.** Present the current value, three independent judgments, scope, verified evidence, strongest challenge, proposed wording or placement, and disposition for each candidate. Separate straightforward corrections, decisions requiring judgment, research gaps and 2.x questions. Before adopting profile edits, measure their effect on matching, ties, neighbors and archived AI responses. Preserve the v1.8.0 catalogue and leaderboard series. A changed scoring catalogue needs its own version and participation series.

## Check the three reviews

From this directory with Node 20 or later, run the following after all three responses are available.

```sh
node check.js --complete responses/codex.json responses/claude.json responses/gemini.json
```

The checker verifies all three reviewer IDs, filenames, coverage, allowed options, source keys and required decisions. It reports judgments without a checked source. It cannot establish that a citation exists or supports a claim. The complete set has three files, 120 system records and 1,320 judgments. Responses are ignored by Git. Keep the originals for comparison against release v1.8.0 at `629b30284dda627d244f150af18a17de5a8a94c7`.
