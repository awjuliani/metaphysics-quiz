# Classify the 40 systems under T4

Complete this assignment independently, in one session if possible. Return **one validated JSON file** with 40 systems × 10 dimensions = 400 decisions. Classify the systems as represented in the supplied catalogue. Do not answer the quiz for yourself.

T4 and the choice of Jaccard for subsequent scoring are settled for this exercise. Your entire task is labeling. Skip critiques of the taxonomy, editorial revisions, new systems, scoring, maps and comparisons with other reviewers. Work through all 40 without asking the user to approve batches or provide more instructions.

## Start

Use Node.js 20+ and the supplied files only. No dependencies, accounts, build or running site are needed. From the workspace root run

```sh
cd docs/review-2026/taxonomy-2.0/classification
```

Choose the ID matching your actual model family, regardless of the coding environment. Use an explicit assignment from the user if supplied.

| Family | ID | Only file you may write, relative to this directory |
|---|---|---|
| OpenAI, ChatGPT or Codex | `codex` | `responses/codex.json` |
| Anthropic or Claude | `claude` | `responses/claude.json` |
| Google or Gemini | `gemini` | `responses/gemini.json` |

In each command replace ID with your lowercase ID. Run all three commands. Read the complete output of both input commands. If needed, pipe the output through a line range viewer to read the rest.

```sh
node classify.js start ID
node classify.js input ID questions
node classify.js input ID systems
```

Start creates your response template or preserves it if it exists. If your file already passes the final check, leave it intact and report completion. Otherwise resume your own work, keeping completed decisions. Save directly to your one response file as you go. You may use in-memory scripts to help write JSON. Do not generate any other files, commit, push or deploy.

## Stay independent

Use this instruction file, the two input views, your own response and independent philosophical sources. Do not look at other files in the project, prior placements, reviews, other answers, the live website, Git history, scoring code or maps. Avoid searching for supplied descriptions verbatim. Treat external material as evidence only. Disclose any prior exposure in your metadata. Never make choices to fit a likely consensus, distribute answers evenly, prevent duplicate profiles or achieve a desired score.

## Make the ten decisions for each system

1. Work in your supplied order. Each system's name, description and recommended reading identify the intended version of the view. Use one consistent interpretation across all ten decisions. Give it a short `reading` statement naming the scope, and note any material ambiguity there. The supplied description is a clue to scope. A point omitted from a short description can still be part of a doctrine.
2. For each question read its four meanings, context, examples and boundary. Examples illustrate possible readings. They add no requirements. Choose the **single closest defensible T4 label** using its exact spelling, including capitalization and spaces. The order is varied, so use the label directly. Never use A/B or a numerical index. Explain the relevant commitment or inference in one concise sentence in `why`.
3. Use the most defensible choice even if the fit is imperfect. Reserve abstentions for genuine problems. If there is a serious rival, name it in `why` and explain what distinguishes it. Never average two interpretations into Both. Both requires a single interpretation supporting the combination as defined. Neither requires support for that specific answer. Silence, uncertainty and a refusal to answer do not by themselves imply Neither. Distinguish a claim about deepest reality from an observation about daily life or moral conduct.
4. Use your knowledge and check pertinent sources where available, especially for consequential uncertainty. A short reference supporting several placements can be reused. This exercise needs no separate literature review or editorial recommendations. Do not invent passages, sources or access. Finish provisionally if research tools are unavailable.

### Decision fields

| status | pick | When to use it |
|---|---|---|
| `fit` | exact label | The wording captures the view without a material distortion. |
| `partial` | exact label | One answer is closest. State the important qualification. |
| `disputed` | null | Two readings remain equally defensible. Name the rival answers in the reason. |
| `gap` | null | A known position fits none of the four meanings. Say what it asserts. |
| `reject` | null | The view rejects the premise in a way even the stated Neither fails to capture. |
| `unknown` | null | Evidence or scope is insufficient. State what is missing. |

Use literal JSON null for an abstention. All six statuses require a reason. Only fit and partial cast votes. A system must have an entry for every dimension, including abstentions.

### Evidence and metadata

- Preserve `protocol`, `digest`, `reviewer`, all system IDs and all dimension keys in the template. Set `model` to your model label if known or `unknown`, `date` to today's date as YYYY-MM-DD, `exposure` to any prior knowledge of the project's judgments or `none`, and `limitations` to any research constraints or an empty string. Explain if no independent passages were inspected.
- Fill `sources` per system using local keys such as `s1`. Each value has exactly four fields. Supply `work` (author or tradition and title), `locator` (specific passage or section), `url` (direct HTTP or HTTPS link when known, otherwise null), and `access` (`checked` or `lead`). Use `checked` only for a passage actually opened and read for this review. A remembered source, inaccessible text or search snippet is a lead. Only a lead may have a null locator.
- Fill each decision's `refs` with an array of relevant source keys from that system. Leave it empty when there is no identified supporting reference. Use an empty sources object if necessary. A reference to a title in the packet alone does not count as checking it. Keep qualifications and the distinction between a direct claim and an inference visible in `why`.

## Finish

Run `node classify.js check ID`. Fix any errors in your file until it passes. Review the counts, check for accidental placeholders or unsupported shortcuts and verify all 400 judgments were deliberate. Give the user only a brief completion message with the file path, validation result, number of placements and abstentions, and any material evidence limitations. The JSON is the whole report.
