# AI quiz data and reference protocol · 1.6

## Reproduce the archive

Run `npm run ai:report` from a checkout containing both historical snapshots. Node.js 20+ and Python 3.9+ suffice. The [importer](../../scripts/ai-archive.js) checks the frozen input hashes and calls the [reconstruction script](audit.py). The [report generator](../../scripts/ai-report.js) scores each recovered profile using the site's v1 scorer. No API client, credentials or network access are needed.

The command writes the combined report and two protocol-specific pairs of files under the ignored `release-artifacts/ai-v1/` directory. The preview and static build retain the combined `data/ai-v1.json` and `data/ai-v1.csv` URLs. The Methodology tab offers only the selected set’s `ai-v1-revised` or `ai-v1-original` JSON and CSV files. The revised files exclude historical sources and archive verification counts. Review all six digests in [the packager](../../scripts/package-release.py) before release.

- `report.json` contains the model registry, source snapshots, individual runs, scores and summaries. Historical explanations come from the frozen public archive. Render them as text.
- `runs.csv` has one row per replicate, including all eight answers, the independent direct selection, both sets of leaders and the common minimum distance. A pipe separates joint leaders. Empty cells represent unavailable data. Full distances and presentation order are in JSON.

| Study | Archive commit date | Questionnaire | Systems offered | Quiz runs | Valid direct picks |
|---|---|---|---:|---:|---:|
| `archive-34` | 2025-12-09 · `c9988c5` | `v1-early` | 34 | 140 | 135 |
| `archive-40` | 2026-02-05 · `f2dba48` | `v1` | 40 | 20 | 20 |

Those dates identify repository snapshots. We do not know the request dates, exact model revisions, sampling settings, routed providers, actual permutations or whether each quiz ran in one batch or eight requests. The [audit](README.md#2--the-model-archive-is-more-useful-than-it-looks) recovered eight normalized answers per run from the stored scores. Only the quiz answers are reconstructed. Direct picks and explanations were recorded separately.

## AI perspectives

All views use `llm_results.html`. Revised is the default. The URL parameter `protocol=original` selects the archive. Navigation preserves the selection, including on refresh. Switching from a profile keeps the same model when available in both sets and otherwise opens the other index. Historical profile, comparison and family links without the parameter still resolve to their original data. The model index, comparisons and lineage tables use the common 40-system scores. Earlier models also have an original-catalogue option in the score table. The [browser checks](../../tests/ai.spec.js) cover ties, quote attribution, both exports and five releases in a synthetic lineage.

| Query | What it opens |
|---|---|
| `?model=claude-opus-4.6&run=2` | Profile with the direct response from replicate 2. Without a run, the first available explanation for a leading direct choice appears first. |
| `?view=scores&model=claude-opus-4.5&catalogue=original&sort=first&order=desc` | The earlier 34-system results ordered by first-place appearances. |
| `?view=compare&a=claude-opus-4.6&b=qwen3-max` | Two model profiles and all eight answer distributions. |
| `?view=families` | Cross-family quiz similarity, one representative per family in the active protocol. |
| `?view=history&family=gpt` | Revised GPT-5.1, 5.2, 5.4 and 5.5. Switch to Original to browse the earlier GPT-5.1. The separate reference replication stays private. |
| `?view=history&family=claude-opus` | Versions in release order. The two quiz tables follow the union of mean and first-place leaders. Direct choices have their own leaders. |
| `?view=history&family=deepseek-chat` | DeepSeek Chat V3.1, V3.2 and V4.1 Flash. The Flash profile identifies the December 14 checkpoint. |
| `?view=history&family=grok-fast` | Grok 4.20, 4.3, 4.5, 4.6 and 4.7 in release order. |
| `?view=history&family=claude-opus&track=divinity` | All four answer frequencies with counts per version. Use a system ID in place of the dimension to follow all three measures for that system. |
| `?view=method` | Definitions, archive limitations and downloads. |

When one version has multiple studies, its links use the full `version/study/condition` identity. The original bare version link continues to select its archived study. Numbered columns distinguish repeated evaluations of the same release. A study with no valid quizzes can still report direct choices. Its corresponding quiz cells show a dash.

### Similarity matrix

Families includes single-version families. It uses the highest editorial release order per family under the selected protocol, breaking repeated releases by most recent evaluation date. Each representative contributes one evaluation. There is no pooling. On narrow screens the cross-family matrix rounds percentages to whole numbers. Selecting a pair opens the comparison with two decimals.

Lineage lists families with at least two versions under the selected protocol. Existing links retain the `view=history` parameter. The comparison shortcut names the first and last displayed versions in release order. A matrix cell opens any other pair. Historical profiles retain their original URLs. The selected protocol determines which GPT-5.1 appears in the index and comparison selectors. Results from different protocols remain separate.

Each off-diagonal cell averages v1 similarity over all pairs of valid answer profiles between the two columns. The diagonal compares all distinct pairs of runs within one column. Identical profiles from different runs still count. A cell with no eligible pair displays a dash. Direct choices and named-system matches have no bearing on these scores.

Because distance is additive, [the matrix](../../js/ai-data.js) can multiply the option counts within each dimension and sum their weighted distances. On the diagonal each self-pair contributes zero distance and is excluded from the denominator. [The independent test](../../tests/ai-matrix.test.js) compares every cell with the full run-by-run calculation.

## Read and extend schema 1

`buildReport({models, series})` accepts finalized evaluations against the current catalogue. For a combined report, call `archiveReport({models, series})` with only new model definitions and new recorded series. It loads both historical catalogues and verifies the archive independently. Existing versions can be referenced without redefining them. See [the simulated collector export and combined report tests](../../tests/ai-report.test.js).

| Level | Fields and meaning |
|---|---|
| Model | Stable `version` and `family` IDs, provider/model identifier `model`, display `label`, positive `releaseOrder` unique within the family, and nullable `releasedOn`. |
| Series | One `study`, `condition` and `version` combination. Include `revision` if known, `protocol`, `questionnaire`, `catalogue`, `origin` and `runs`. A condition identifies one collection method within a study. Use a new study ID for a repeat. |
| Run | Positive `replicate` unique within the series, `evaluatedOn`, `order`, `answers` and `direct`. Use calendar dates in YYYY-MM-DD format. For new runs record the UTC evaluation date and a protocol ID. Archive-only unknowns are null. |
| Presentation | For recorded runs, `order.dimensions` lists the eight IDs, `order.options` maps each ID to its four option values in order, and `order.direct` lists the offered system IDs. Each list must be a permutation of its menu. |
| Answers | Use the eight dimension IDs and canonical option values. A failed quiz has null answers. A partial or unrecognized profile stops generation. A direct result has `status` of `valid`, `missing` or `invalid` and a `system` ID only when valid, otherwise null. |

Keep attempt IDs, private responses, timestamps, costs and retry logs in the collector. Export one final outcome per replicate. Duplicate identities fail validation. Review all publication metadata before release. The scorer excludes attempt records and new free-text explanations. The [reviewed publication layer](ai-publication.md) adds approved explanations by series and replicate after scoring. For recorded series, JSON also carries the configured route, generation limits and sampling policy in `collection` and the example system ID in each run’s `exampleSystem` (null when the revised protocol omits examples).

## Interpret the results

- **Common scoring.** Use `common` by default. All 160 profiles receive exact v1 distances against the same 40 systems. `original(run)` and `original(summary)` select the original catalogue results, falling back to the shared values when both catalogues are identical. A rescore adds no runs. The archive replays 5,560 scores, including 43 runs with joint leaders. Rescoring changes the nearest set on 13 early runs.
- **Averages and spread.** Rank by summed integer distance over valid quizzes. Preserve every tied mean leader. Round only for display. `deviation` is the population standard deviation of similarity across observed runs in percentage points. With no valid quizzes the score summary is null.
- **First places.** `first` counts every appearance among the closest systems. `soleFirst` counts outright wins. `credit` awards each of k co-leaders 1/k. Only credit sums to the number of valid quizzes when ties occur.
- **Frequencies.** Divide each option count by `validQuizzes`. Divide a direct selection count by `direct.valid`. Show missing and invalid counts. A system absent from a menu was unavailable. A zero count means it was offered. A direct pick and a quiz share a replicate number for bookkeeping only.
- **Lineage.** `history(report, family)` orders versions by release order and keeps their studies distinct. Compare the same dimension or system across versions. Show the questionnaire, menu and protocol for each series. For Claude Opus 4.5 and 4.6, both the wording and direct menu changed. Unknown protocols cannot establish equivalent collection conditions.

## Reference protocol for v1.6

The [v1.6A methodology and study guide](ai-methodology.md) defines the revised standard, randomized and historical controls, matched experiments and comparison rules. The two Git snapshots contain the same [prompt implementation](https://github.com/awjuliani/metaphysics-quiz/blob/f2dba4809e819b953c266b18ee45e706fb053058/scripts/quiz_llm.py) (Git blob `7c9ddf264c3ab458e58e82e47d4ae3f61d937a0f`). Use it as the template reference. Keep the actual historical protocol IDs unknown.

The offline planner does not authorize a paid study, pooling conditions or publication.
