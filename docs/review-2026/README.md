# What’s Your Metaphysics? · Review and 2027 plan

13 December 2026 · Repository snapshot `f2dba48` · [Eight dimensions and 40 system reviews](taxonomy.md) · [160 inferred model runs](inferred-model-runs.csv) · [Reproduce the calculations](audit.py)

**Start here for implementation** · [Execution plan and release decisions](execution.md) · [Phase 1 backlog with acceptance checks](phase-1.md) · [Frozen v1 reference data](v1-baseline.json)

**Keep the eight-question quiz as the invitation. Make the lasting resource a way to explore disagreements.** A visitor who already knows they are a physicalist should still learn something surprising. They might discover that their answers put Epicureanism and Scientific Materialism one step apart, then see why the classification of Epicurean gods matters to that result.

The site's strongest design choice is that the same small set of readable files powers the quiz, comparisons and map. The public can argue with a particular placement. That is worth preserving. The main risk is that a single confident label hides decisions made by the author, the scoring rule and sometimes the alphabet.

## Priorities across releases

| Order | Decision | Evidence and consequence |
|---|---|---|
| 1 | Protect the public leaderboard and decouple it from results. | The checked-in write rules accept uncatalogued names. The page inserts names as HTML. A failed stats request can also delay or misrepresent a quiz result. |
| 2 | Recognize ties and retire the single-winner counter for new results. | 29,926 of the 65,536 possible complete profiles tie for first. Alphabetical order currently decides who gets credit. Historical counters cannot recover joint winners. |
| 3 | Freeze the old instrument and preserve the model archive. | Seven batches used 34 systems, one used 40. All 160 scored responses can be reconstructed under the historical scorer. |
| 4 | Rewrite the most ambiguous questions and annotate contested placements before adding systems. | A single change to Madhyamaka accounts for nine of the 13 historical runs whose leaders change under the current catalogue. |
| 5 | Build a comparison path from result to source, with an optional follow-up for close matches. | The existing breakdown, system cards and comparison page already contain much of the content. |

The [execution plan](execution.md) puts changes to the wording and catalogue in Phase 2. Phase 1 keeps all v1 choices and distances intact.

### Scope and confidence

I reviewed the checked-in data, HTML, CSS, JavaScript, Python, Firestore rules and relevant Git history. I validated every profile against the options, inspected all 40 descriptions and checked selected interpretations against primary texts and specialist references. This is an editorial triage, with a deeper review of the most consequential classifications. It does not certify all 320 assignments. I ran an exhaustive offline analysis, checked tie counts independently with the JavaScript distance function and exercised one browser flow with external dependencies removed and stats mocked. No live Firestore inspection, traffic analysis, paid inference, deployment or full accessibility audit was performed. The figures below describe the checked-in material.

## 1 · Scoring and the meaning of a match

Each option is one of four two-bit codes, in array order `10, 01, 11, 00`. Across eight dimensions, the Manhattan distance equals the number of differing bits out of 16. A change on one dimension costs 0, 1 or 2. The percentage is the fraction of matching bits times 100. The calculation is easy to explain, symmetric and consistent for complete inputs. The difficult decision is which differences deserve twice the cost.

All 40 profiles are distinct and complete. Every value resolves to an option and all 40 map entries match the descriptions and profiles in the catalogue. There is no evidence of a misspelled category silently improving a current system. The validation gap still matters for the next edit.

### Exhaustive test of the answer space

Every one of the 4⁸ profiles receives equal weight here, including combinations a human may find implausible. This is a design test. Actual visitor frequencies are unknown.

| Outcome | Complete profiles |
|---|---:|
| Sole nearest system | 35,610 (54.3%) |
| Exactly two joint leaders | 15,021 (22.9%) |
| Three or more joint leaders | 14,905 (22.7%) |
| Largest tie | 16 leaders on two profiles |
| Nearest similarity at least 75% | 41,439 (63.2%) |
| Exact match | 40 (0.061%) |

The mean nearest score is **74.36%**. Even the most distant answer profiles score 56.25% against their nearest entry. A score of 75% is ordinary in this test. A result of 75% can mean four exact and four adjacent choices, or six exact and two opposites. Show the counts, the most important disagreements and the gap to the next distinct score. Avoid a probability interpretation or a claim that a worldview has been diagnosed.

[Quiz ranking](../../js/quiz.js#L337) sorts ties by name and counts only the first. [Leaderboard ranking](../../leaderboard.html#L376) groups equal aggregate counts correctly, but that occurs after the lost information. The same alphabetical convention selects the last system in a tie for furthest away.

| System | Sole wins | Current credit | Equal split of tied credit |
|---|---:|---:|---:|
| Absolute Idealism | 326 | 3,022 | 1,058.3 |
| Advaita Vedanta | 1,257 | 4,338 | 2,390.1 |
| Scientific Materialism | 453 | 469 | 860.5 |
| Theistic Vedanta | 206 | 206 | 905.3 |
| Yogacara | 832 | 832 | 1,704.7 |

Equal splitting removes name dependence. It leaves uneven catalogue coverage intact. For example, Gnosticism gets 3,530.4 split credits while Deism gets 760.7. Closely spaced systems divide their region. Never interpret the leaderboard as a population survey or mathematically correct it by dividing by this artificial baseline.

**A reproducible example.** Choose Idealism, Pluralism, Eternal, Teleological, Realism, Transcendent, Personal and Benevolent. In a local Chrome run, Deism was “Top Match” and Subjective Idealism was “Runner-Up”, each at 94% (15/16). Only Deism reached the mocked counter. A better result would read as follows.

> **Two equally close matches**
>
> Both agree with seven of your eight choices. Deism differs on whether mind is fundamental. Berkeley’s idealism differs on how perception relates to the world. Which disagreement matters more to you?

Offer “Explore both” and a side-by-side link. Let the visitor prioritize a difference locally. Keep this personalized view separate from the standard score. When many systems tie, group by the dimensions that separate them and let the visitor expand the full list.

### Improve the metric without losing its character

1. Preserve the historical metric. Store the codes explicitly per option and publish each four-by-four distance table. Reordering the JSON to improve readability currently changes the geometry. Make the diagram on [Improve](../../improve.html#L77) agree with the codes. The current diamond puts **Both** across from **A**, while the scorer puts **Both** across from **Neither**.
2. As a sensitivity check, charge every unequal answer one point. On 6,099 profiles (9.3%), the nearest sets under the two rules have no system in common. There may be additional partial changes. This quantifies how much philosophical work the geometry is doing. It does not establish that the simpler rule is better.
3. Keep the four-corner score where two defensible predicates exist. Elsewhere test a symmetric, documented cost table or equal mismatch costs. Use a few blinded comparisons by readers familiar with the systems. Ask which pair is more similar and why. Reserve a separate set of pairs for evaluation. Check rank stability under alternative readings and one-dimension omissions.
4. Distinguish a positive “neither” answer from uncertainty, refusal and a question that does not apply. For an optional partial view, compare on a common set of answered dimensions, divide by their total possible cost and show coverage. Suppress rankings when there is too little evidence. Pilot the cutoff. If systems themselves have gaps, show ranges over supported readings or abstain rather than quietly reward missing data.

### The map is an overview

[The generator](../../scripts/generate_map.py) uses Euclidean distance on binary vectors. That is the square root of the quiz distance, preserving the order of pairs before projection but changing their spacing. Two-dimensional fitting loses information, and scaling each coordinate separately adds distortion. In the committed coordinates, **22 of 40** systems have a closest plotted neighbor outside their exact nearest set, allowing ties. Animism and Gnosticism look closest to one another but are 10 steps apart (37.5% similarity). Each has another neighbor just 5 steps away.

Keep the overview, add a visible projection caveat and list exact nearest systems on focus, tap or selection. Offer a link to Compare and a keyboard-accessible list. Test a projection fit directly to quiz distances and one uniform scale. Choose by nearest-set retention and stress, then check label collisions at phone sizes. Store only IDs, coordinates and the input hash, method, version and seed. Use catalogue descriptions at render time. Render even when popularity is offline.

## 2 · The model archive is more useful than it looks

The [first seven models](../../data/batch_results.json) match Git commit `c9988c5` (9 December 2025). Opus 4.6 appears in `f2dba48` (5 February 2026). These are commit dates. The actual request times and routed providers are unknown. Between snapshots, six systems were added, Madhyamaka moved from Expressive to Mechanistic and wording changed, including the physicalism option. The direct-choice menu also grew. Use separate historical cohorts.

**Recovery method.** Each integer score in a single run identifies exactly one possible distance because the 17 values remain distinct after Python rounding. The vector of 34 or 40 distances constrains the eight choices. [The script](audit.py) checks every combination of the four options plus a possible skipped/invalid answer per dimension, using two groups of four for efficiency. Each of the 160 vectors has exactly one solution. Every solution has eight valid choices. I independently replayed the exported choices through each snapshot’s original Python scoring function and reproduced all **5,560** stored per-system scores and every recorded first winner. The JavaScript comparison function independently confirmed the leaders and minimum distance for every 40-system rescore. There are 49 distinct answer profiles.

The [CSV](inferred-model-runs.csv) contains inferred normalized choices, the separately elicited direct answer where available, all original co-leaders and a uniform rescore against the 40-system catalogue. Blank direct choices are missing. These are derived data. Raw text, prompt permutations, model settings and failed attempts cannot be recovered this way. Do not publish per-person score vectors in a future human dataset under the assumption that they conceal answers.

| Model · 20 runs each | Distinct profiles | Runs tied originally | Valid direct picks | Highest exact mean against 40 |
|---|---:|---:|---:|---|
| DeepSeek Chat V3.1 | 15 | 7 | 17 | Transcendental Empiricism 80.31% |
| Grok 4.1 Fast | 3 | 0 | 18 | Scientific Materialism 96.88% |
| Qwen3 Max | 14 | 7 | 20 | Holographic Monism and Transcendental Empiricism 76.56% |
| Mistral Large 2512 | 6 | 10 | 20 | Kashmir Shaivism 77.81% |
| Claude Opus 4.5 | 4 | 6 | 20 | Holographic Monism 85.00% |
| GPT-5.1 | 8 | 2 | 20 | Scientific Materialism 85.94% |
| Gemini 3 Pro Preview | 9 | 5 | 20 | Scientific Materialism 80.63% |
| Claude Opus 4.6 | 11 | 6 | 20 | Transcendental Empiricism 76.25% |

Rescoring changes the set of nearest systems on **13 of the 140 early runs**. Nine lose Madhyamaka from a tie. Three gain Sartrean Existentialism as sole leader and one gains Monadology. No model loses its original highest-mean system. Qwen’s exact tie was obscured by rounding each run before aggregation. Rescoring harmonizes the candidate profiles, while the original prompts still differ.

### Better questions for the model page

- **Which answers are stable?** The inferred profiles select Amoral 156/160 times and Flowing 140/160 times. Dualism and Momentary never appear. Test the wording and option order before interpreting the convergence. A different prompt might elicit different answers.
- **Which system is closest on average, and which most often comes first?** For Opus 4.6, Transcendental Empiricism has the highest mean yet reaches first in just one run, including ties. Evolutionary Theism reaches first seven times. The direct prompt produces Process Philosophy 20/20 times. All three results are informative. Show them separately.
- **How different are direct and indirect elicitation?** In 17 of 155 runs with a valid direct pick, it appears in the original nearest set. These are separate requests with no common conversation. Pairing by loop index is a bookkeeping convention. Prefer comparing the distributions or the mean distance to each model’s direct picks. The existing “match with quiz result” compares two catalogue systems, the modal direct pick and the highest-mean system, using the latest profiles. It measures neither the per-run agreement rate nor the model’s average similarity to its pick.
- **What is genuinely uncertain?** Give the numerator and valid denominator, distinguish missing responses and ties, label the existing ± value as between-run standard deviation in percentage points. Show counts alongside shares. Twenty runs give a useful pilot. They do not establish a general model property.

### Automate collection only after making it reproducible

[Single-model](https://github.com/awjuliani/metaphysics-quiz/blob/v1.0.0/scripts/quiz_llm.py) and [batch](https://github.com/awjuliani/metaphysics-quiz/blob/v1.0.0/scripts/run_batch_quiz.py) runners already exist. Preserve their useful separation of direct choice from quiz response. The current “sequential” mode sends fresh independent requests, while batch gives one model the whole questionnaire. People see individual unlabeled statements in shuffled order and may choose expanded wording. Models see category names in fixed option order, shuffled dimensions, an instruction to judge coherence if they have no views, and a Platonism example for direct selection. The protocols differ materially. Option order warrants an explicit control, as in [Pezeshkpour and Hruschka’s study](https://aclanthology.org/2024.findings-naacl.130/) and [Santurkar et al.](https://proceedings.mlr.press/v202/santurkar23a/santurkar23a.pdf).

1. **Freeze two protocols.** Archive the old prompt and options exactly. For a new human-comparable arm, use the same statements, opaque response IDs, fixed question order and balanced option rotations. Over 20 trials each alternative can appear five times in each position. Separate all-at-once, independent and conversational modes. Remove the named example from the new direct-choice arm. Keep direct selection in a fresh context. Report forced choice and abstention separately.
2. **Save each attempt before aggregating.** Use append-only JSONL with a study ID, model and resolved provider/version when available, UTC time, protocol, input hashes, prompt and order, generation parameters, response status, parsed answers, usage and cost. Retain raw model output privately for review when permitted. Never include credentials. Record separate statuses for the direct and indirect calls. Pin the model list for each release.
3. **Fail visibly.** Require exactly one legal choice per dimension, reject extra keys, lists and unknown direct names. Today one recognized key with an invalid value can score 100% against every system. No such partial profile was needed to explain the archive. Replace broad exception swallowing with structured errors, timeouts, bounded retry for transient failures, checkpointing, a dry run and a spending cap. Stop safely when the next call could exceed the remaining budget.
4. **Generate reports offline.** Compute exact distances first, round only for display, retain ties and build one release artifact per study. Default output currently replaces the public JSON. Append mode can duplicate models. Key attempts by study, model, condition, replicate and attempt number. Publish only reviewed releases.
5. **Run a small pilot, then refresh quarterly if useful.** Two models × 20 runs × two requests is 80 baseline requests, or 360 with eight independent questions plus direct choice. Estimate cost from an actual pilot before scaling. Use a manual workflow first. Later have a scheduled job open a reviewable change with validation results, cost and a short differences report. Keep paid credentials out of pull-request test jobs. No schedule or payments have been enabled.

## 3 · The public quiz and site

### First, make the results reliable

| Finding | Change and acceptance check |
|---|---|
| [Quiz options](../../js/quiz.js#L254) are click-only divs, recreated on selection. The local test found zero tab-focusable answers. | Use a fieldset, legend and native radios styled as the existing cards. Keep focus on selection, announce question changes and focus the results heading. Complete the entire quiz with keyboard alone. See [W3C radio guidance](https://www.w3.org/WAI/ARIA/apg/patterns/radio/). |
| The progress bar reaches 87.5% on the last question. “Skip” on the first screen skips commitment only. Failed data loading can leave hidden views. | Display “Question 8 of 8”, label the action “Continue without choosing a system”, and offer an error message and retry when question data fails. |
| The expanded text sometimes changes what a choice asserts. Shuffling with a random sort comparator is biased. | Keep the same core statement and reveal a definition or example beneath it. Use Fisher–Yates on a separate list, preserve order on Back and test label equivalence with readers. |
| The result title says “Your Metaphysical System is” even on the worst match. The banner follows the active tab, while [share text](../../js/quiz.js#L554) and download filename use the top match. | Make the role explicit on each view. Generate title, image, filename, copy and link from the same share object. Test all views with and without a prior commitment. |
| Quiz, Compare, Explore and Map await optional stats. The result template contains Stoicism as a placeholder. | Render authoritative local content first. Resolve optional counts separately with loading, unavailable and genuinely empty states. Block Firebase in a browser test and complete the core flows. |

### A shorter path from curiosity to reading

- **Home.** Keep the main quiz action and add a second route for people who already know a tradition. Give returning readers a search field across system names, aliases and authors. Use the same compact navigation on subpages.
- **Quiz.** Let the visitor take the quiz blind and compare an expected result afterward. Keep the prior-commitment path for people interested in surprise. Explain which information leaves the browser before it does. Preserve answers on Back and offer a local edit/review screen.
- **Result.** Lead with nearest matches and the most informative difference. Reuse the breakdown. Let readers change one answer and see which matches move without adding a new count. Show an optional personal marker with exact neighbors, a source passage to read next and one alternative interpretation.
- **Explore and Compare.** Give systems durable IDs and old-slug redirects, support links such as `compare.html?a=deism&b=berkeley`, and offer “show differences only”. Make each classification open its supporting passage, editorial rationale and a prefilled correction form.
- **Model page.** Replace “preferences” with “How models answered”. Add release and protocol selectors, counts per answer, joint wins, average distance, direct picks and downloadable sanitized data. Human comparisons should use the same question version, catalogue and statistic. The current human leaderboard and model mean-score bars cannot support a direct comparison.
- **Reader study.** In an initial round ask 6–10 people with different backgrounds to paraphrase a short and expanded statement, think aloud about missing choices and explain what a 75% match means. Revise before measuring retest stability and order effects in a larger voluntary sample. Treat surprise and usefulness as distinct from prior identification.

## 4 · Leaderboard, privacy and operational risk

**First maintenance patch.** [Checked-in rules](../../firestore.rules) require a string name and an initial count of one, then permit increments by one. Creation is not restricted to known IDs or only those fields. [Stats loading](https://github.com/awjuliani/metaphysics-quiz/blob/v1.0.0/js/stats.js#L64) trusts document names, and [the leaderboard](https://github.com/awjuliani/metaphysics-quiz/blob/v1.0.0/leaderboard.html#L401) interpolates them into HTML. Treat this as a potential stored markup injection risk if deployed as written. There is no evidence here that this has happened. Verify the deployed rules separately. Render labels from the trusted catalogue using text nodes, validate IDs and counts before computing totals, ignore unknowns and review existing records. Treat model explanations as untrusted text too. See [Firebase field restrictions](https://firebase.google.com/docs/firestore/security/rules-fields) and [OWASP safe rendering guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html).

The current browser flag is persistent per system, so one browser may count several outcomes and suppress repeats of the same one. [It is set](../../js/quiz.js#L348) before the write succeeds, even if initialization fails. Reads race writes and “others” may include the current result. A read failure becomes an empty object, which the leaderboard treats like zero participation. Limit the claim to recorded matches. A client flag cannot count unique people.

**Recommended migration**

1. Preserve a dated, read-only legacy snapshot after review. Identify it as alphabetical first matches under historical versions. The aggregate counts lack both answer vectors and version history. They cannot be repaired by applying the simulated tie rate or by redistributing old votes.
2. Start a new series keyed by questionnaire, scoring and catalogue release. Offer “Include this result in community totals” with an explanation and an easy decline. Keep raw human answers, prior commitment and what-if edits on-device by default. Acknowledge that even a winning label can be personal.
3. If durable public stats justify a small service, accept a one-use completion ID, version and distinct allowlisted leader IDs. Deduplicate retries and atomically add one completion and 1/k credit to each of k leaders. Maintain a separate count of tied completions. Publish only aggregate data. Constrain writes to the service, bound input, rate-limit and monitor costs. This still trusts the reported leader set. Independently checking a score requires more disclosure. Prefer an explicitly recreational counter over collecting detailed belief profiles by default.
4. If no service is wanted, keep read-only historical stats and a fully local quiz. The existing +1-only rule cannot implement fractional updates by changing the front end alone. Label the tradeoff clearly.
5. Test that one three-way tie contributes one total unit within numeric tolerance, duplicate retries do nothing, unknown IDs never render, disabled storage does not break the quiz, and a network failure never appears as “no matches”.

## 5 · Maintainability for a small project

**Keep the static site and vanilla JavaScript.** Separate scoring from DOM and network work before considering a new framework. The easiest long-term architecture has a single versioned data contract and deterministic artifact generation.

- Introduce immutable system, dimension and option IDs. Separate text from scoring codes. Store aliases, release IDs, citations and alternatives. A manifest should pin item wording, catalogue, scoring, map inputs and model protocol independently.
- Use one pure JavaScript engine for quiz, compare, model aggregation and map distance export. Python can collect responses and consume the exported matrix. During migration, keep both scorers under identical fixtures. [JavaScript](../../js/distance-calc.js#L32) treats unknown values as distance zero, [the map](../../scripts/generate_map.py#L82) defaults to the fourth code, and [Python](https://github.com/awjuliani/metaphysics-quiz/blob/v1.0.0/scripts/quiz_llm.py#L77) skips unrecognized values while keeping the full denominator. Reject invalid records at the boundary.
- Round only for display. At distance 6 the score is 62.5%, shown as 63 in JavaScript and 62 by Python. At distance 14 it is 12.5%, shown as 13 and 12. Rank using integers or exact means and define tie groups explicitly. Derive the maximum from the dimensions. Use the same ordered dimension list everywhere instead of object key order.
- Move repeated inline scripts and page-specific styles into modules. Share just the header, navigation, data loading, error handling and system links. Remove unused card variants after visual checks. Add smoke tests before refactoring the long quiz script.
- Separate map utilities from the OpenAI import. Pin Python dependencies and document a clean setup, including model tools. Move the model token out of the web root to an environment or job secret. The ignored local key path is under the directory the README suggests serving. Restrict local serving to public assets on loopback. Git ignore does not control a file server. No key contents were needed for this review.
- Refresh the README with actual D3 use, leaderboard setup, offline mode, benchmark commands and data version policy. Clarify intended reuse terms for code and original editorial data. Add a short contributor checklist and a specific issue template for a disputed dimension.
- Run offline CI on each proposed change. Check schema, unique IDs and aliases, references, map freshness, all 16 option pairs per dimension, 780 unordered system pairs, exact self-matches, symmetry, missing values, tie ordering, archive replay and a small browser suite. Generate a change report showing added or removed neighbors, changed winners across the 65,536 profiles and differences on the frozen model responses. Require an editor to sign off on philosophical changes.

## 6 · A realistic order for 2027

| Window | Deliverable | Release condition |
|---|---|---|
| First two weeks | Safe rendering, verified write policy, offline results, keyboard controls, test fixtures, versioned v1 archive | No production dependency for taking the quiz. The Deism example displays a tie. All legacy results remain reproducible. |
| Q1 | Joint winners, explanation, linked Compare, versioned or read-only leaderboard, model archive explorer | No silent alphabetical winner. Exact means and direct-choice denominators match the archive. |
| Q2 | Editorial pilot on manifestation, divinity and teleology. Review the highest-risk profiles in [the taxonomy notes](taxonomy.md). | Readers can paraphrase both modes consistently. Reviewers can trace disputed placements to passages and see the impact of changing one. |
| Q3 | Publish v2 alongside v1, add a small set of systems, improve the map and pilot the model protocol | No mixed-version statistics. Publish a change log, nearest-neighbor diagnostics, failure counts and cost report. |
| Q4 | Reviewed model refresh, second reader study and maintenance release | A maintainer can regenerate the site data and reports from a clean checkout. Decide whether a recurring run earns its cost. |

**If only one feature ships**, make it the tie-aware result with a link to the exact disagreement. It improves the quiz, teaches the method, gives readers a reason to explore and makes taxonomy feedback more precise.

## Reproduction

Use a checkout with both Git commits and Python 3.9 or newer. The script uses the standard library, reads pinned Git objects, asserts the recovered choices against historical scores and never contacts the network. Run from the repository root with assertions enabled.

```sh
python3 docs/review-2026/audit.py
python3 docs/review-2026/audit.py --runs
python3 docs/review-2026/audit.py --csv
```

The last command reproduces the companion CSV on standard output. The pinned review intentionally stays fixed as the working tree evolves. A future CI check should additionally compare the proposed files with the released baseline.
