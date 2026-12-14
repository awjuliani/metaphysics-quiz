# AI quiz data and reference protocol · 1.5

## Reproduce the archive

Run `npm run ai:report` from a checkout containing both historical snapshots. Node.js 20+ and Python 3.9+ suffice. The [importer](../../scripts/ai-archive.js) checks the frozen input hashes and calls the [reconstruction script](audit.py). The [report generator](../../scripts/ai-report.js) scores each recovered profile using the site's v1 scorer. No API client, credentials or network access are needed.

The command replaces two generated files under the ignored `release-artifacts/ai-v1/` directory. Starting with 1.5C, the preview and static build generate the same bytes independently as `data/ai-v1.json` and `data/ai-v1.csv`. Changes to either public export require digest review in [the packager](../../scripts/package-release.py).

- `report.json` contains the model registry, source snapshots, individual runs, scores and summaries. Historical explanations come from the frozen public archive. Render them as text.
- `runs.csv` has one row per replicate, including all eight answers, the independent direct selection, both sets of leaders and the common minimum distance. A pipe separates joint leaders. Empty cells represent unavailable data. Full distances and presentation order are in JSON.

| Study | Archive commit date | Questionnaire | Systems offered | Quiz runs | Valid direct picks |
|---|---|---|---:|---:|---:|
| `archive-34` | 2025-12-09 · `c9988c5` | `v1-early` | 34 | 140 | 135 |
| `archive-40` | 2026-02-05 · `f2dba48` | `v1` | 40 | 20 | 20 |

Those dates identify repository snapshots. We do not know the request dates, exact model revisions, sampling settings, routed providers, actual permutations or whether each quiz ran in one batch or eight requests. The [audit](README.md#2--the-model-archive-is-more-useful-than-it-looks) recovered eight normalized answers per run from the stored scores. Only the quiz answers are reconstructed. Direct picks and explanations were recorded separately.

## Public views

All views use `llm_results.html`. The model index, comparisons and history use the common 40-system scores. Earlier models also have an original-catalogue option in the score table. The [browser checks](../../tests/ai.spec.js) cover ties, quote attribution, both exports and five releases in a synthetic history.

| Query | What it opens |
|---|---|
| `?model=claude-opus-4.6&run=2` | Profile with the direct response from replicate 2. Without a run, the first available explanation for a leading direct choice appears first. |
| `?view=scores&model=claude-opus-4.5&catalogue=original&sort=first&order=desc` | The earlier 34-system results ordered by first-place appearances. |
| `?view=compare&a=claude-opus-4.6&b=qwen3-max` | Two model profiles and all eight answer distributions. |
| `?view=history&family=claude-opus` | Versions in release order. The two quiz tables follow the union of mean and first-place leaders. Direct choices have their own leaders. |
| `?view=history&family=claude-opus&track=divinity` | All four answer frequencies with counts per version. Use a system ID in place of the dimension to follow all three measures for that system. |
| `?view=method` | Definitions, archive limitations and downloads. |

When one version has multiple studies, its links use the full `version/study/condition` identity. The original bare version link continues to select its archived study. Numbered columns distinguish repeated evaluations of the same release. A study with no valid quizzes can still report direct choices. Its corresponding quiz cells show a dash.

## Read and extend schema 1

`buildReport({models, series})` accepts finalized evaluations against the current catalogue. For a combined report, call `archiveReport({models, series})` with only new model definitions and new recorded series. It loads both historical catalogues and verifies the archive independently. Existing versions can be referenced without redefining them. See [the simulated collector export and combined report tests](../../tests/ai-report.test.js).

| Level | Fields and meaning |
|---|---|
| Model | Stable `version` and `family` IDs, provider/model identifier `model`, display `label`, positive `releaseOrder` unique within the family, and nullable `releasedOn`. |
| Series | One `study`, `condition` and `version` combination. Include `revision` if known, `protocol`, `questionnaire`, `catalogue`, `origin` and `runs`. A condition identifies one collection method within a study. Use a new study ID for a repeat. |
| Run | Positive `replicate` unique within the series, `evaluatedOn`, `order`, `answers` and `direct`. Use calendar dates in YYYY-MM-DD format. For new runs record the UTC evaluation date and a protocol ID. Archive-only unknowns are null. |
| Presentation | For recorded runs, `order.dimensions` lists the eight IDs, `order.options` maps each ID to its four option values in order, and `order.direct` lists the offered system IDs. Each list must be a permutation of its menu. |
| Answers | Use the eight dimension IDs and canonical option values. A failed quiz has null answers. A partial or unrecognized profile stops generation. A direct result has `status` of `valid`, `missing` or `invalid` and a `system` ID only when valid, otherwise null. |

Keep attempt IDs, private responses, timestamps, costs and retry logs in the collector. Export one final outcome per replicate. Duplicate identities fail validation. Review all publication metadata before release. The generator excludes attempt records and new free-text explanations.

## Interpret the results

- **Common scoring.** Use `common` by default. All 160 profiles receive exact v1 distances against the same 40 systems. `original(run)` and `original(summary)` select the original catalogue results, falling back to the shared values when both catalogues are identical. A rescore adds no runs. The archive replays 5,560 scores, including 43 runs with joint leaders. Rescoring changes the nearest set on 13 early runs.
- **Averages and spread.** Rank by summed integer distance over valid quizzes. Preserve every tied mean leader. Round only for display. `deviation` is the population standard deviation of similarity across observed runs in percentage points. With no valid quizzes the score summary is null.
- **First places.** `first` counts every appearance among the closest systems. `soleFirst` counts outright wins. `credit` awards each of k co-leaders 1/k. Only credit sums to the number of valid quizzes when ties occur.
- **Frequencies.** Divide each option count by `validQuizzes`. Divide a direct selection count by `direct.valid`. Show missing and invalid counts. A system absent from a menu was unavailable. A zero count means it was offered. A direct pick and a quiz share a replicate number for bookkeeping only.
- **History.** `history(report, family)` orders versions by release order and keeps their studies distinct. Compare the same dimension or system across versions. Show the questionnaire, menu and protocol for each series. For Claude Opus 4.5 and 4.6, both the wording and direct menu changed. Unknown protocols cannot establish equivalent collection conditions.

## Reference protocol for v1.6 · draft

Prioritize continuity with earlier model evaluations. The two Git snapshots contain the same [prompt implementation](https://github.com/awjuliani/metaphysics-quiz/blob/f2dba4809e819b953c266b18ee45e706fb053058/scripts/quiz_llm.py) (Git blob `7c9ddf264c3ab458e58e82e47d4ae3f61d937a0f`). Use this as the template reference. Keep the actual historical protocol IDs unknown.

1. Use the frozen 40-system v1 catalogue and concise wording. Retain the labeled choices, their original order within each dimension and the coherence instruction. Start with the historical default of a single batch request, with shuffled dimensions and a structured answer for all eight.
2. Ask for the direct choice independently in a fresh request. Preserve the shuffled menu with primary sources and the historical example in the reference condition. The example may prime answers, so test its removal separately.
3. Freeze and log the rendered prompts, versioned settings, actual ordering, model revision where available and input hashes before collecting results. Changes to the template, mode, option ordering, menu or sampling require a distinct condition.
4. Before pooling conditions, compare the same model revisions under both, varying one factor at a time. Inspect answer distributions, direct picks, missingness, ties and mean similarities. Define the decision rule and budget before a pilot. Keep conditions separate if the evidence is inconclusive. Shared scoring alone cannot establish a model trend.

No paid study, model list, spending limit or automatic publication is authorized by this draft.
