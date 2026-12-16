# What’s Your Metaphysics? · Second edition

[Research](taxonomy-2.0/README.md) · [Approved quiz wording](taxonomy-2.0/quiz-wording-review.md) · [Catalogue decisions](taxonomy-2.0/classification-t5/decisions.md) · [Scoring comparison](taxonomy-2.0/scoring-comparison.md)

## One quiz, optional explanations

Give everyone the same eleven questions. Each question shows four short answers. Keep the explanatory material close to the choice it clarifies. A reader should be able to complete the quiz without opening any of it.

| Reader’s question | Where it belongs | Example |
|---|---|---|
| What is this asking? | An optional explanation under the question | Could reality have been different? Take one fact at a time. Could it have been different? |
| What might this answer mean? | An optional example next to that answer | Some features might be necessary even if the starting conditions could have differed. |
| Why did you put this system here? | A note next to the placement in the system profile, results and comparison | Aristotle’s acorn grows toward becoming an oak because of the kind of living thing it is. This illustrates purpose arising from within. |

Use separate controls for choosing an answer and opening its example. Expanding or closing help must leave selection, answer order, progress and scoring alone. Support keyboard and touch. Keep system names, recommendations and classification arguments out of the quiz help. Both and Neither are substantive responses. Uncertainty alone supports neither choice.

## Work by phase

| Phase | Scope | Completion check |
|---|---|---|
| 2.0A · Data and scoring | Versioned questionnaire, catalogue, scoring, explanation records and regression tests | 44 unique profiles, 484 aligned explanations, the approved map matrix and exhaustive distance checks. Existing v1 scores and builds stay reproducible. |
| 2.0B · Editorial review · complete | One pass for clarity, consistency and clear errors. Keep the approved post-Divinity profiles and question meanings fixed. | All placements have explanations. Verify that the wording pass preserves the scoring digest. Reader testing can follow in the working site. |
| 2.0C · Site | Integrate the quiz, results, sharing, catalogue, comparisons, dimension pages, corrections, guide and revised map. | Accessible mobile and desktop flows. Demonstrate Exact, Adjacent and Opposite. Reuse the same notes wherever a placement appears. Preserve deep links, aliases and archived entries. |
| 2.0D · Community · local preview | [Archive v1 and launch Human perspectives](community-2.0.md). Every closest system gets a match. Report match rate, similarity when matched and overall similarity. Add identification rate for voluntarily shared commitments. Keep group breakdowns and exact split credit privately. | Rehearse opt-out, retries, old clients, backups and rollback. Capture final v1 counts at launch. |
| 2.0E · AI perspectives · local preview | [Second-edition results](ai-2.0.md) cover 27 model versions in seven families. Use the same three quiz metrics per model plus separate direct selection. Adapt the randomized protocol, simulate it, pilot it and collect fresh evaluations across the existing families. | Review model selection, availability and budget before paid runs. Preserve v1 runs, quotes and downloads as a separate archive. Avoid cross-edition trends. |
| 2.0F1 · Catalogue baseline · complete | Preserve the [council review](taxonomy-2.0/cornerstone-review/findings.md) and replace Zero Ontology with [Nahua Process Metaphysics](taxonomy-2.0/nahua.md). | Keep the original AI menus and review inputs reproducible. |
| 2.0F2 · Cornerstones · complete | Record [three central answers per system](taxonomy-2.0/cornerstone-decisions.md) in the [cornerstone data](../../data/v2/cornerstones.json). | Validate all 132 selections against the profiles and check that all 44 unordered trios differ. Scoring remains at 22 steps. |
| 2.0F3 · Weighting · complete offline | [Evaluate 1⅓× cornerstone weighting](taxonomy-2.0/cornerstone-weighting.md) for quiz matching. | Verify all 4,194,304 answer patterns, replay 535 saved quizzes and cross-check community aggregates. |
| 2.0F4 · Preview integration · complete | Switch quiz matching, AI reporting and community scoring together. Keep peer comparisons symmetric. | Isolate weighted counters, preserve historical scores and check exact ties, percentages and explanations across the preview. |
| 2.0G · Presentation · local preview | Explain [cornerstones](#showing-cornerstones) and the scoring rule throughout the site. | Verify the examples, tied results and all 132 markers on mobile and desktop. |
| 2.0H1 · [Language and site audit](audit-2.0.md) · complete locally | Review visitor-facing copy, links, mobile layouts and accessibility. | Check wording against actual scoring, sharing and reporting behavior. |
| 2.0H2 · [Release infrastructure](release-2.0.0.md) · complete locally | Prepare the two-edition build, change log, versioned assets, CI and rollback tools. | Check production paths, downloads, cache behavior and the absence of preview controls. |
| 2.0H3 · [Migration rehearsal](release-2.0.0.md#h3--migration-rehearsal) · complete locally | Rehearse both editions and the compatible service from a clean checkout. | Verify the archive with a test snapshot, fresh weighted counters, retries and recovery. |
| 2.0H4 · Release | Freeze v1 submissions, capture final totals and deploy v2. | Check both editions and preserve their separate results through recovery. |

## Editorial review

From the repository root, run `node scripts/review-v2.js` to write `release-artifacts/v2/reader-draft.md`. This is a reading copy. Edit the three JSON files below and regenerate it. No private reviewer reports are required.

- [Questionnaire](../../data/v2/dimensions.json) contains the questions, optional help and four answers with examples. Use `short_label` where the display name differs from the stored `value`, and `profile_label` to spell out a position in the catalog.
- [Catalogue](../../data/v2/systems.json) holds the ID, public name, aliases, description, suggested reading and eleven placements. Retain the ID when a title changes. For example, Thomism keeps `classical-theism`.
- [Classification explanations](../../data/v2/explanations.json) are keyed by permanent system ID and dimension ID. Each entry repeats the chosen value as a check against stale prose. Only the profile supplies the answer for scoring.

Each note should give the reader a reason to connect a particular teaching, example or argument to this particular answer. Aim for one or two short sentences. Explain both commitments for Both. Show why the distinction fails or both commitments are absent for Neither. If the translation into T5 requires interpretation, say what reading we chose. Prefer a concrete example where the short label alone would be misleading.

The draft draws on the three existing classification reviews and the final editorial decisions. The [voting register](taxonomy-2.0/classification-t5/register.md) shows where reviewers disagreed. Their checked passages and unverified leads have different evidential weight. A system’s recommended book is a starting point, not a verified citation for each sentence. Check the arguments against the passages before publication. The [Thomism decision](taxonomy-2.0/classification-t5/focus/README.md) supersedes the original votes on Structure.

### Editorial decisions

1. **Divinity · complete.** The [six approved changes](taxonomy-2.0/divinity-review.md) count dependent gods and divine presence within the world.
2. **Close neighbors.** The [five-pair review](taxonomy-2.0/close-pairs.md) informed ten clearer notes. We kept all the classifications, including the two accounts of permanence and Rāmānuja’s account of natural purpose.
3. **Plain language.** The 2.0B pass clarified optional help and examples, shortened dense descriptions and used concrete illustrations where a label alone was hard to follow. The existing source leads still have varying levels of verification.
4. **Stopping point.** The 2.0B pass closes the classification discussion. If a final proofread is useful, give each reader a separate set of text, ask only for specific confusing phrases and short replacements, and keep the meaning fixed. No reclassification or new research round is planned.
5. **Quiz read-through.** Reader feedback in 2.0C led to changes to five questions and 20 statements. The [original classification wording](taxonomy-2.0/t5.md) and stored answer values remain available for the research record.
6. **Spinozism.** The [Both and Neither review](taxonomy-2.0/spinoza-review.md) changes only Spinozism on Ontology.
7. **Scoring.** After [comparing three rules](taxonomy-2.0/scoring-comparison.md), we chose the v1.9 Hamming rule. Each step around the tetralemma changes one of the two commitments. The original 2.0D catalogue reached 18 co-leaders. The Nahua catalogue under equal weights reached 17.
8. **Catalogue update.** [Nahua Process Metaphysics](taxonomy-2.0/nahua.md) replaces Zero Ontology in the preview. This roster change preserved the questionnaire and used equal weights until F4.

## Scoring and verification

The [F3 study](taxonomy-2.0/cornerstone-weighting.md) compares all possible responses and 535 recorded AI quizzes. F4 applies the following rules in the preview.

- **Human and AI quiz matching.** Call `forQuiz(systems, cornerstones).rank(answers)` on the [v2 scorer](../../js/scoring-v2.js). A differing bit costs four units on a target system’s three cornerstones and three units otherwise. The maximum is 72 thirds of a step. Similarity is the percentage of agreement. Rank on exact integer distance before rounding.
- **Compare Systems and map.** Use `compareSystems` or `rankPeers` on the same matcher. Sum both directional distances in sixths of a step out of 144, equivalent to averaging both scores. Both quiz and system distances display in steps out of 24.
- **Model profile matrices.** Compare the answers on equal terms with ordinary 22-bit Hamming distance. The optional commitment never influences a score.

The [Python adapter](../../scripts/scoring.py) defaults to v1. With `edition="v2"`, `score` uses the current weighted rule and `score-equal` reproduces the baseline. The two-edition build keeps v1.9.1 under `v1/`.

Run `node scripts/audit-v2.js` for both sets of outcomes and `npm test` for regression checks. The distance digests cover one byte per system in catalogue order, varying the last question fastest.

| Measure | Equal | Weighted |
|---|---:|---:|
| Complete profiles | 4,194,304 | 4,194,304 |
| Profile-to-system distances | 184,549,376 | 184,549,376 |
| Profiles with tied leaders | 1,824,073 | 731,168 |
| Largest tie | 17 | 9 |
| Distinct sets of winners | 24,592 | 8,437 |
| Fewest sole wins for any one system | 4,602 | 16,702 |

These counts give each possible profile equal weight. They do not estimate the distribution of visitors. Recheck the map, AI report and community counters whenever the profiles or trios change.

## Showing cornerstones

The gold four-point star marks a central answer for the system next to it. Keep all stars and scoring hints off the quiz questions. The catalog, dimension pages, guide, comparison, results and correction form use the same validated trios. The selected map star has an optional list of its three positions.

In [How it works](http://127.0.0.1:8768/v2/improve.html#scoring), the two examples hold the other ten answers equal to each target separately. Thomism and Subjective Idealism both answer Mind alone. Only the latter treats Ontology as a cornerstone. Choosing Both gives 96% and 94% respectively. Choosing Matter alone gives 92% and 89%.

Quiz and comparison details show the ordinary step count, the extra distance on cornerstones and the resulting percentage. The calculation follows the selected system, including when switching between tied results. Filtering a comparison to differences leaves the total intact.

AI Perspectives shows exact response counts for the three central answers of each closest system by average similarity. The stars describe the target system. Models and respondents have no designated trios of their own.

## System map

The [approved layout](../../data/v2/map.json) shows all 38 lines, including 11 mutual pairs, with no crossings. The eight connected groups emerge from the nearest matches. The minimum angle is 54.3°. Run `node scripts/map-v2.js` to check the layout. The [map comparison](taxonomy-2.0/cornerstone-map.md) includes the previous layout and the limitations of symmetric weighting.
