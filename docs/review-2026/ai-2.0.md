# AI perspectives · Second edition

The [second-edition preview](http://127.0.0.1:8768/v2/llm_results.html) reads 29 local study bundles covering 30 model versions in seven families. The [v2 manifest](../../studies/v2/published/manifest.json) records the SHA-256 digest of each bundle. The [first-edition archive](http://127.0.0.1:8768/v1/llm_results.html) keeps its original studies, quotations and downloads. A version in both editions has two separate evaluations.

## Protocol

Use the [revised reflective prompts](../../scripts/ai_protocol.py) with the [approved eleven questions](../../data/v2/dimensions.json) and [44 systems](../../data/v2/systems.json). The [planner](../../scripts/plan_study.py) checks the [input digests](../../studies/v2/inputs.json). Use edition `v2`, protocol `revised-2`, catalog `v2-44-nahua`, scoring `v2-cornerstones` and seed `v2-matched-orders`. Omitting the edition still produces the original v1 plan.

The [v2.1 editorial update](audit-2.1.md) changed examples and short summaries for readers. Study plans use the [frozen questionnaire](../../studies/v2/frozen/dimensions.json) and the [frozen Nahua catalog](../../studies/v2/frozen/systems.json) or [original catalog](../../studies/v2/original/systems.json). Input keys retain their historical paths so the same study produces the same plan hash. The public report checks that only answer examples and short summaries differ between the site and the frozen Nahua edition. Cornerstones remain pinned separately.

Each model gets the same 20 rounds. Each round contains two independent requests with no shared history.

1. The direct request presents all 44 names from the study’s own catalog in shuffled order. Ask for one exact name and a short explanation. No example, book, classification or quiz score is shown.
2. The quiz presents the eleven questions in shuffled order with the same answer statements as the human quiz. Omit optional help, examples and position names. Return one letter per question. Decode each letter against its actual displayed order. Every four rounds, each option appears once in each position and immediately precedes each other option once per dimension.

Count a quiz only when all eleven choices are valid. Count a valid direct choice even if its quiz failed or the quotation was withheld. Keep invalid, missing and incomplete responses in the audit trail. A retry is part of the same request.

### Change of catalog

The [original 26 studies](../../studies/v2/original/studies.json) used `v2-44`, including Zero Ontology. Replaying those study IDs uses the [frozen input](../../studies/v2/original/systems.json) and original hashes and the original `v2-hamming` scoring identifier. Current plans also pin the cornerstone data. Give new studies new IDs. The planner offers Nahua Process Metaphysics in the randomized slot previously occupied by Zero Ontology. The other 43 names retain their order within each round.

The quiz request contains no menu. The public report scores those answers against `v2-44-nahua`. CSV records the administered menu in `catalogue` and the scoring catalog in `common_catalogue`, with original and current leaders. JSON preserves the original direct lists, picks, quotes and original quiz distances. “Not offered” excludes an unavailable direct choice from ranking. None of the original 531 valid choices selected Zero Ontology.

### Provider settings

The [GPT-5 policy](../../studies/v2/gpt-5-policy.json) pins the Azure route through OpenRouter. It names the output limit `max_completion_tokens`. Both the request and the spending estimate use the same 8,192-token allowance as the other GPT studies. The JSON format and decoder are unchanged.

The [Opus 4.1 policy](../../studies/v2/claude-opus-4.1-policy.json) sets `responseFormat` to `prompt-only` on the Amazon Bedrock route. This overrides the plan’s default native JSON setting by omitting only `response_format` from the request. The prompts, option order, JSON parser and scoring remain identical. The collector still requires support for all parameters it sends and disables provider fallbacks. The frozen policy, review data and model profile identify the exception. A failed request never triggers a change of format.

## Reading the results

The [report](../../scripts/ai-v2.js) scores each valid quiz against all systems using the same [cornerstone rule](../../js/scoring-v2.js) as the site. Current distances in both downloads use integer thirds of a step with a maximum of 72. The JSON preserves original distances out of 22 for the original studies. The CSV records `common_maximum` and `units_per_step`. Every tied leader receives one match. The model index retains closest on average, most frequent match and most frequent direct selection. The full score table parallels [Human perspectives](community-2.0.md).

| Column | Denominator |
| --- | --- |
| Match rate | All valid quizzes |
| When matched | Valid quizzes where that system came first, including ties |
| Overall similarity | All valid quizzes, with population standard deviation in percentage points |
| Direct selection | Valid choices by name, including choices with a withheld explanation |

A model is asked to choose in every round. A person volunteers a commitment. These measures describe different tasks. A direct explanation accompanies the system named in that request, even if the closest quiz match was different.

On each model profile, the optional cornerstone breakdown shows the three positions of the closest system by average similarity. Include every joint leader. Each count uses runs with that exact answer divided by all complete quizzes for the version. The answers can match on different runs. Adjacent answers still contribute to similarity, and direct selections are independent of this breakdown.

The Lineage chart and its average similarity table track the same systems across releases. Keep every version’s highest average similarity match, including ties. Fill any remaining places up to five by each other system’s highest unrounded average similarity on a single version. Keep ties at the cutoff and all leaders even if this takes the chart past five. A version without valid quizzes leaves a gap.

The Families and Lineage matrices average similarity over pairs of complete quizzes. With no target system, all eleven dimensions have equal weight and the maximum Hamming distance is 22. Exclude self-pairs on the diagonal. With 20 valid quizzes per model there are 190 distinct pairs within a model and 400 across two models. No matrix crosses editions.

## Rehearse offline

Run from the repository root with the [collection requirements](ai-collection.md). The first command with `--simulate` creates a private journal. Use `ai:resume` for an existing one.

```sh
npm run ai:plan -- studies/v2/preview.json
npm run ai:collect -- studies/v2/preview.json --policy studies/example-policy.json --simulate --max-steps 3
npm run ai:resume -- studies/v2/preview.json --policy studies/example-policy.json --simulate
npm run ai:review -- studies/v2/preview.json --policy studies/example-policy.json --simulate
npm run dev:v2
```

The journal exercise deliberately uses predictable answers to check decoding, interruptions and review. The [layout example](../../scripts/preview-ai-v2.js) uses the same question schedule with varied synthetic responses to exercise comparisons, ties and lineage. Browser tests use the simulated data. The preview falls back to it only if the manifest is empty. Neither path requires an API key.

## Completed evaluations

The [pilot](../../studies/v2/pilot.json) paired GPT-5.5 with Claude Opus 4.8. We kept the first four rounds for each model, completed the remaining 16, then used the same schedule for the other versions. The [study plans and provider policies](../../studies/v2/) record the requested models and spending limits. Rebuilding the results requires no API calls.

| Family | Versions |
| --- | --- |
| Claude Opus | 4.1, 4.5, 4.6, 4.7, 4.8, 5, 5.5 |
| DeepSeek | Chat V3.1, V3.2, V4.1 Flash (1214) |
| Gemini | 3.1 Pro Preview |
| GPT | 5, 5.1, 5.2, 5.4, 5.5, 6 Astra, 6.2 Astra, 6.3 Astra |
| Grok | 4.20, 4.3, 4.5, 4.6, 4.7 |
| Mistral | Large 2512 |
| Qwen | 3.5 Plus (02-15), 3.6 Plus, 3.7 Max, 3.8 Max (0902), 4 Max |

The three Astra studies use the same 20 rounds and quiz order as GPT-5.5. Their separate choice by name used the Nahua catalog. OpenRouter did not list GPT-6.1 Astra at collection time. Only the standard Astra releases with available endpoints are included. All 60 Astra quizzes and 60 direct choices were valid.

Qwen changes from Plus to Max between 3.6 and 3.7. Both the version and product tier changed, so the comparison cannot isolate their effects. Version order follows release chronology. Collection dates describe when the requests ran.

Of 600 scheduled rounds, 595 quizzes and 591 direct choices were valid. The data retains all 600 rounds and the original explanations for all 591 valid choices. We counted the two tasks independently and did not replace incomplete answers.

- Opus 4.1 omitted Unity in round 8. Opus 5 used an unexpected key for Character in round 9.
- Opus 4.7, DeepSeek V3.2 and DeepSeek V4.1 Flash each returned one direct choice outside the exact menu.
- Qwen 3.8 Max reached the output limit on quizzes 3, 11 and 17. Qwen 3.5 Plus reached it on direct choices 4, 7, 9 and 17, and its provider reported errors on direct choices 10 and 12.

## Review and publication

Follow the [quote review workflow](ai-publication.md) with the v2 study and policy. Verify spelling, family ID, version order, release dates and requested IDs. Review each quotation independently. The v2 candidate contains its own study bundle and `data/ai-v2.json` and `data/ai-v2.csv`. Copy approved bundles and pin their hashes only under `studies/v2/published/`. The public report checks edition, scoring inputs and matching presentation schedules. The current Pages release remains v1. Use the published report directly at release and exclude the loopback sample generator.
