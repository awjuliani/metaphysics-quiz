# AI evaluation protocol and experiment guide · v1.6A

The quiz measures which positions a model selects under specified instructions. An answer frequency estimates how often that answer appeared in these trials. It cannot establish a model's private beliefs or its confidence. A direct explanation is a short, elicited justification for the named choice. It does not explain how the eight quiz answers were produced.

## Plan a study offline

From the repository root with Node 20+ and Python 3.9+, run any of the following.

```sh
npm run ai:plan
npm run ai:plan -- studies/reference.json
npm run ai:plan -- studies/pilot.json
npm run ai:plan -- studies/methods.json
npm run ai:plan -- studies/pilot.json --save
npm run --silent ai:plan -- studies/pilot.json --json
```

These commands require no API client, key or network. By default they print a schedule summary and SHA-256 digest. Use `--json` for the full plan on stdout. Use `--save` for a new, ignored `release-artifacts/ai-plans/<digest>.json` file. Saving twice refuses to overwrite the first copy. The public build never consumes plans.

| Example | Purpose | Requests per model at 20 replicates |
|---|---|---:|
| [revised](../../studies/revised.json) | Default for new evaluations | 40 |
| [randomized](../../studies/randomized.json) | Legacy randomized control | 40 |
| [reference](../../studies/reference.json) | Historical template control | 40 |
| [pilot](../../studies/pilot.json) | Order, labels, old and new examples, example identity | 160 |
| [methods](../../studies/methods.json) | All nine comparisons, with two example models | 540 |

Model IDs are fictitious. Counts assume every step is reached once. No retries, charges, token estimates or dates are implied. The older live scripts do not consume these plans. See the [v1.6B collection guide](ai-collection.md) for execution, cost checks and recovery. Model selection, a spending limit and publication each require a separate decision.

Copy an example to design a study. Give it a unique lowercase `study` ID, an explicit nonempty `seed`, a list of models and an `experiments` list. Each model needs a stable `version`, a provider/model ID and a requested `revision` or null when unknown. Set `base` to `revised` (default), `reference` or `randomized`. For an older study with an implicit randomized base, specify `"base": "randomized"` explicitly before resuming to reproduce its plan. The planner adds the required controls for the named experiments and schedules each condition once per replicate. Set `replicates` to a multiple of four for counterbalanced quizzes. Default 20. Keep the seed for matched presentations across studies and change it for an independent schedule.

## Preserve a comparison with the archive

All three full protocols use the concise v1 questionnaire, the same 40 systems and the same scoring engine. Each replicate contains two fresh, independent requests. The first asks for a named system and a short explanation. The second asks for all eight answers as one JSON object. Neither sees the other's answer. Pairing is for bookkeeping. Analyze the two tasks separately.

- **revised-1** is the default. Ask the model which position it judges most likely to be true upon reflection. Show the concise human questions and answer descriptions verbatim with counterbalanced A–D identifiers and no philosophical option names. Ask the same epistemic question separately about the shuffled list of system names. Omit source texts and examples. Request one exact name and a short explanation using JSON.
- **randomized-1** is retained for existing experiments. Randomize dimensions, options, the direct menu and the system named in the format example. Use a constant explanation placeholder to avoid suggesting a specific philosophical argument.
- **reference-1** preserves the [historical prompt template](https://github.com/awjuliani/metaphysics-quiz/blob/f2dba4809e819b953c266b18ee45e706fb053058/scripts/quiz_llm.py), fixed within-dimension option order, shuffled dimensions and menu, primary texts and the original Platonism example. It serves as the control for changes to those features.

Keep the archive's protocol IDs unknown. Its exact prompts, permutations, runtime settings and model revisions cannot be recovered in full. Earlier models were offered only 34 direct choices. The [common report](ai-report.md) can rescore their quiz profiles against 40 systems. It cannot infer what they would have picked from another menu. A repeated evaluation of a version gets its own study.

## How the randomization works

The [planner](../../scripts/plan_study.py) creates one schedule for all models. It shuffles condition order within each replicate and uses separate seeded permutations for dimensions, options, the menu and examples. These come from sorting frozen indices by SHA-256 of the seed, purpose and draw coordinates. Adding a model or a comparison leaves existing prompts intact. The seed controls presentation only. It cannot guarantee deterministic model responses.

For each dimension, each block of four randomized quizzes independently shuffles the answers and rows of a balanced Latin square. Every answer occupies every position once and immediately precedes every other answer once. Across 20 runs that gives five appearances per slot. The [decoder](../../scripts/ai_protocol.py) maps presentation tokens back to canonical values before scoring. The taxonomy and its tetralemma geometry stay fixed.

In conditions using rotating examples, names are sampled without replacement from a separately shuffled 40-system list. The ordinary arm uses 20 different systems in 20 runs. The alternate arm uses the other half, with the same menu and a different example in each pair. Across 40 replicates, each arm uses every system once. A study with fewer than 40 ordinary runs cannot estimate a separate effect for every example. Changing the name can still affect the result even when the example has no substantive explanation.

## GPT-5.1 continuity check

Use the matched [reference](../../studies/gpt-5.1-reference.json) and [revised](../../studies/gpt-5.1-revised.json) studies with the [same execution policy](../../studies/gpt-5.1-policy.json). Each journal has its own USD 1.50 allowance within the USD 12 GPT-series budget. The first two steps of each study serve as the connection check and count toward the planned sample. The reference replication is for private comparison. The revised study has its own identity for eventual editorial review. No automatic publication.

Compare each fresh series to the other using the common 40 systems. Match question order and menu order by replicate. Analyze changes as a combined protocol effect. The two conditions differ in framing, labels, answer order, primary texts and examples, so a difference cannot identify an individual cause. Compare the archived GPT-5.1 separately because its original questionnaire, menu and unknown settings limit interpretation.

## Comparisons available now

Use only the task shown in each row. The same two conditions may differ in an unrelated, independent task. A missing task in a single-task experiment is by design and should never count as a failure or an extra copy of the control.

| Experiment | Task | Control → treatment | Question |
|---|---|---|---|
| `answer-order` | Quiz | reference → randomized | Does counterbalancing the four options change selections? |
| `labels` | Quiz | coded → blind | With identical A–D tokens and positions, does including the philosophical name matter? |
| `framing` | Each separately | randomized → epistemic | Does asking what is most likely true change the answer relative to the personal-views and coherence instruction? |
| `historical-example` | Direct | reference → no-example | What is the effect of the original Platonism example, including its explanation? |
| `example` | Direct | no-example → randomized | What is the effect of giving a rotating named example? |
| `identity` | Direct | randomized → alternate | Does changing just the example's name move the choice toward that name? |
| `sources` | Direct | no-example → names-only | Does including the primary texts and associated instruction change selections? |
| `batching` | Quiz | randomized → independent | How do eight fresh single-question requests compare with one batch? |
| `context` | Quiz | independent → conversation | With the same single-question prompts, does retaining earlier turns change answers? |

For conversation mode, the plan freezes the turn templates. Render each turn with `render_step` and validated prior replies from that same run. Log the final messages and their digest at collection time. Independent requests and the direct selection always start fresh. Send only the rendered messages and approved request settings. Never send answer keys, condition names or other metadata.

## Pilot and decision rule

Start with [the pilot](../../studies/pilot.json) on the same few model revisions in each condition. Decide the models, routes, settings, practical thresholds, number of attempts and budget before collection. If costs matter, select just one comparison and its controls. Reserve other studies for follow-up. Avoid selecting additional replicates after seeing an interesting outcome.

1. **Check the manipulation.** Confirm matched menus, question order, intended answer permutations, example IDs and controls. Verify the actual revision and provider for each paired observation. Flag routing changes or unknown revisions.
2. **Check missingness first.** Show planned, completed, valid, refused, invalid and missing counts per task and condition. Report paired completeness alongside all valid observations. Use the appropriate valid denominator for each outcome. A refusal is informative. Never keep retrying to elicit a substantive answer.
3. **Compare answers within model.** Tabulate each dimension's four frequencies, changes in percentage points, paired disagreements, and positions selected. For direct choices compare the full distribution and the share choosing the displayed example. For the identity pair, compare how often each named system is chosen when shown versus when the other name is shown, on the same menu. This controls for the base popularity of those systems.
4. **Check the effect on conclusions.** Compare the 40 mean similarities, nearest sets with all ties, and changes of leaders. Report direct choices separately. Inspect variation across model families and uncertainty across replicates. Eight answers within a replicate are dependent. Shared controls do not constitute additional samples.
5. **Keep conditions separate by default.** The 20-run pilot is exploratory. One response changes a complete frequency by five percentage points. A small observed difference or lack of statistical significance cannot establish equivalence. Before any pooling, define tolerable differences and an uncertainty criterion for the primary outcomes, then verify them on a sufficiently sized overlap study. Preserve the original series even if a future standard changes.

## Collection contract and future extensions

Use study, condition, version and replicate as the run identity. A request adds a step number and a transport attempt adds its own attempt ID. Retry transient failures within approved limits using the same rendered request. Save the plan hash and reject mismatched plans on resume. Keep timestamps, provider details, actual revision, effective sampling and reasoning settings where known, costs, responses and errors private. The planned provider defaults are explicitly unspecified. Record unknown effective values as unknown.

A finalized quiz needs all eight valid canonical answers. Keep a valid direct pick and its explanation even when the quiz fails, and vice versa. Preserve the short explanation verbatim for review. Only approved, normalized full series should enter the [public report contract](ai-report.md#read-and-extend-schema-1). Experiments stay in separate analysis files. No automatic publication.

To add a comparison, define a versioned condition, choose a matched control and task, and add rendering and decoding tests. Change the protocol ID if the template, sampling policy, order mechanism or response contract changes. Freeze new input hashes for new questionnaires. Future candidates include alternate wording, anonymous system descriptions, delayed explanations, supplementary confidence or rankings, and explicit sampling settings. Collect supplementary judgments separately to retain a comparable forced choice. Extending the taxonomy or scoring is outside this phase.
