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
| 2.0F4 · Preview integration | Switch quiz matching, AI reporting and community scoring together. Keep peer comparisons symmetric. | Isolate weighted counters, preserve historical scores and check exact ties, percentages and explanations across the preview. |
| 2.0G · Presentation | Explain cornerstones and the scoring rule throughout the site. | Verify the examples and results on mobile and desktop. |
| 2.0H · Release | Prepare methodology, change log, versioned assets, CI, deployment and rollback. | Rehearse from a clean checkout. Verify the compatible service before switching Pages. Check both editions and preserve their separate results through recovery. |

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
7. **Scoring.** After [comparing three rules](taxonomy-2.0/scoring-comparison.md), we chose the v1.9 Hamming rule. Each step around the tetralemma changes one of the two commitments. The original 2.0D catalogue reached 18 co-leaders. The current maximum is 17, using the same split-credit units.
8. **Catalogue update.** [Nahua Process Metaphysics](taxonomy-2.0/nahua.md) replaces Zero Ontology in the preview. The questionnaire and equal-weight rule are unchanged.

## Scoring and verification

**F3 comparison.** The [weighted matcher and findings](taxonomy-2.0/cornerstone-weighting.md) use 24 steps for quiz matching. The figures below describe the equal-weight baseline still used by the preview.

Use [the v2 scorer](../../js/scoring-v2.js) with the v2 dimensions. Each answer has two bits, one for each pole. Count differing bits. Exact answers cost zero steps, adjacent answers one and opposite answers two. Both and Neither are each adjacent to either single pole and opposite each other. Similarity is the percentage of the 22 bits that agree. Group by exact distance before rounding. Optional explanations never enter the calculation.

The [Python adapter](../../scripts/scoring.py) accepts `edition="v2"` for scoring and ID lookups. Existing calls default to v1. The v1 projection helpers remain v1-only. The public build still serves v1.9.1.

Run `node scripts/audit-v2.js` for the complete outcome count and `npm test` for the regression suite. We independently verified the distance hash by packing profiles into 22-bit integers and counting the set bits of their XOR. Serialize distances as one byte per system in catalogue order, varying the last question fastest.

| Measure | T5 |
|---|---:|
| Complete profiles | 4,194,304 |
| Profile-to-system distances | 184,549,376 |
| Profiles with tied leaders | 1,824,073 |
| Largest tie | 17 |
| Distinct sets of winners | 24,592 |
| Fewest sole wins for any one system | 4,602 |

These counts give each possible profile equal weight. They do not estimate the distribution of visitors. If classifications change, review the explanation, distinctness, distance matrix, map and leaderboard outcomes before accepting a new baseline.

## Hamming map

The [saved coordinates](../../data/v2/map.json) start from the Hamming comparison layout (seed 10, spread 2.3), with a final spacing pass to separate stars from unrelated lines and widen narrow angles. Use `node scripts/map-v2.js` to check the saved layout. Distances and neighbors come from the scorer. The Nahua update preserves the coordinates of 42 returning stars and places the new star beside Heracliteanism. The 93 directed matches form 23 mutual pairs and 47 one-way links. The overview shows 51 lines, with 19 additional tied links available on focus. Each system’s visually closest star is a genuine closest match. The overview and all 44 focused views have zero crossings. The minimum overview angle is 41.6°.
