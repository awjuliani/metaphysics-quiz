# T2 independent review

**Review complete · 15 December 2026.** Read the [cross-model findings](findings.md) and [voting register](register.md). With the three original local reports, run `node report.js > register.md` in this directory to regenerate the tables. The synthesis is separate. The instructions below describe the original exercise.

Use a **fresh session for each reviewer**. The authoring chat already contains the intended interpretations. All three can use this same local checkout. A clean clone of a published commit needs the local packet too if these files have not been committed. For isolation, extract the review ZIP into a separate empty directory for each agent and open that directory as its workspace. The commands and paths are identical. Node 20+ is the only runtime dependency.

Send this one sentence to each reviewer. The [instructions](instructions.md) assign filenames by model family.

> Follow the instructions in `docs/review-2026/taxonomy-2.0/review/instructions.md` and complete the independent T2 review for your model family.

If a tool is hosting a different model family, substitute “as codex”, “as claude” or “as gemini” for “for your model family.” Each reviewer writes exactly one ignored report in this folder's `responses/` directory. This review concerns the taxonomy, ahead of reclassification. It does not call model APIs or collect quiz results.

## What to collect

| Reviewer | File relative to this folder |
|---|---|
| OpenAI | `responses/codex.json` |
| Anthropic | `responses/claude.json` |
| Google | `responses/gemini.json` |

In separate workspaces collect only those files together at those same relative paths. Keep the originals intact. The shared checkout needs no file transfers. Run the following from this folder.

```sh
node review.js status
node review.js complete
node compare.js
node compare.js --json
```

Status distinguishes missing or unfinished reports. Complete fails unless all three pass. Compare reads validated reports only, prints to stdout and never edits anything. The full JSON retains the three categorical judgments, majority where present, and changes of choice within individual boundary cases. Reviewers invent their own boundary cases, so the chosen options on those cases are **not** votes on a common system.

## Design and limits

- The first pass presents the T2 short copy alone. All three see identical wording in different reproducible orders. They paraphrase every answer, invent a borderline example per question and judge six pairwise distances per square. Reveal verifies coverage and records a SHA-256 digest in the same response before showing the illustrations, scoring expectations and matched v1.9 items. Start and reveal can be repeated without resetting answers. The checkpoint detects accidental changes. It does not prevent someone with filesystem access from reading ahead or intentionally editing a digest.
- The second pass assesses 40 corners, 80 illustrations, 11 criteria per dimension, 45 dimension pairs, the eight returning subjects against v1.9 and the two additions on their own merits. Keep the distinction between a documented example, an interpretive attribution, a constructed view and an unresolved position. Reviewers must disclose evidence limits. The validator checks structure and references, not philosophical truth.
- Inspect 3/3, 2/3 and split judgments separately. Unknowns and unresolved judgments signal uncertainty. Agreement on a status does not imply agreement on the philosophical reading, defect, direction of implication or remedy. Read the actual objections and counterexamples before counting a substantive consensus. Verify citations, particularly apparent agreement resting on one passage. No automatic edits, reviewer weighting or promotion of a draft.
- T2 is deliberately read first. Comparison with v1.9 is an editorial stress test. A controlled comparison and human comprehension study would be separate. No model is asked to speak for actual visitors.

## Reproduce the packet

From the repository root run `node docs/review-2026/taxonomy-2.0/test-review.js` for isolated synthetic checks. To make a new portable packet, create a **new** ZIP with only the following eight files, preserving their project-relative paths. Do not include responses, test fixtures or editorial conclusions.

```text
data/dimensions.json
docs/review-2026/taxonomy-2.0/t2.md
docs/review-2026/taxonomy-2.0/t2-interpretations.md
docs/review-2026/taxonomy-2.0/review/.gitignore
docs/review-2026/taxonomy-2.0/review/instructions.md
docs/review-2026/taxonomy-2.0/review/input.js
docs/review-2026/taxonomy-2.0/review/review.js
docs/review-2026/taxonomy-2.0/review/compare.js
```

Only the command output is review material. Source document links to local author notes intentionally have no target in the isolated packet. The helper checks the exact T2, guide and baseline inputs, normalizing CRLF. If wording changes, retain this packet and start a new review version in a separate folder.
