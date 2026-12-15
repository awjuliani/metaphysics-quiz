# What’s Your Metaphysics? · Second edition

[Research](taxonomy-2.0/README.md) · [Final T5 wording](taxonomy-2.0/t5.md) · [Catalogue decisions](taxonomy-2.0/classification-t5/decisions.md) · [Map B](taxonomy-2.0/classification-t5/README.md#t5-reference-map)

## One quiz, optional explanations

Give everyone the same eleven questions. Each question shows four short answers. Keep the explanatory material close to the choice it clarifies. A reader should be able to complete the quiz without opening any of it.

| Reader’s question | Where it belongs | Example |
|---|---|---|
| What is this asking? | An optional explanation under the question | Could the world have been different? Consider each fact separately. Could any particular one have been different? |
| What might this answer mean? | An optional example next to that answer | Some features might be necessary even if the starting conditions could have differed. |
| Why did you put this system here? | A note next to the placement in the system profile, results and comparison | Aristotle’s acorn grows toward becoming an oak because of the kind of living thing it is. This illustrates purpose arising from within. |

Use separate controls for choosing an answer and opening its example. Expanding or closing help must leave selection, answer order, progress and scoring alone. Support keyboard and touch. Keep system names, recommendations and classification arguments out of the quiz help. Both and Neither are substantive responses. Uncertainty alone supports neither choice.

## Work by phase

| Phase | Scope | Completion check |
|---|---|---|
| 2.0A · Data and scoring | Versioned questionnaire, catalogue, scoring, explanation records and regression tests | 44 unique profiles, 484 aligned explanations, the approved map matrix and exhaustive distance checks. Existing v1 scores and builds stay reproducible. |
| 2.0B · Editorial review | Read the complete draft as a newcomer. Check examples, sources, scope and difficult interpretations. Pilot with readers. | Readers can restate the choices and explain a tie. An example never changes the meaning of a choice. Each classification has an understandable reason. |
| 2.0C · Site | Integrate the quiz, results, sharing, catalogue, comparisons, dimension pages, corrections, guide and map B. | Accessible mobile and desktop flows. Demonstrate Exact, Partial and No overlap. Reuse the same notes wherever a placement appears. Preserve deep links, aliases and archived entries. |
| 2.0D · Community | Give v1 a permanent address. Start a separate v2 board with equal shares for ties. Keep the existing participation choice and one contribution per browser per catalogue. | Rehearse upgrades, retries, old clients, backups and rollback. Check that historical totals and v2 credit never mix. |
| 2.0E · AI perspectives | Adapt the revised randomized protocol, simulate it, pilot it and collect fresh evaluations across the existing families. | Review model selection, availability and budget before paid runs. Preserve v1 runs, quotes and downloads as a separate archive. Avoid cross-edition trends. |
| 2.0F · Release | Prepare methodology, change log, versioned assets, CI, deployment and rollback. | Rehearse from a clean checkout. Verify the compatible service before switching Pages. Check both editions and preserve their separate results through recovery. |

## Editorial review

From the repository root, run `node scripts/review-v2.js` to write `release-artifacts/v2/reader-draft.md`. This is a reading copy. Edit the three JSON files below and regenerate it. No private reviewer reports are required.

- [Questionnaire](../../data/v2/dimensions.json) contains the T5 question, optional help and four answers with examples. The final Harmony wording supersedes the earlier review packet.
- [Catalogue](../../data/v2/systems.json) holds the ID, public name, aliases, description, suggested reading and eleven placements. Retain the ID when a title changes. For example, Thomism keeps `classical-theism`.
- [Classification explanations](../../data/v2/explanations.json) are keyed by permanent system ID and dimension ID. Each entry repeats the chosen value as a check against stale prose. Only the profile supplies the answer for scoring.

Each note should give the reader a reason to connect a particular teaching, example or argument to this particular answer. Aim for one or two short sentences. Explain both commitments for Both. Show why the distinction fails or both commitments are absent for Neither. If the translation into T5 requires interpretation, say what reading we chose. Prefer a concrete example where the short label alone would be misleading.

The draft draws on the three existing classification reviews and the final editorial decisions. The [voting register](taxonomy-2.0/classification-t5/register.md) shows where reviewers disagreed. Their checked passages and unverified leads have different evidential weight. A system’s recommended book is a starting point, not a verified citation for each sentence. Check the arguments against the passages before publication. The [Thomism decision](taxonomy-2.0/classification-t5/focus/README.md) supersedes the original votes on Structure.

### First review cases

1. **Divinity.** T5 explicitly includes divine beings and divine principles. In Abhidharma, Madhyamaka, Samkhya and Yogacara the majority chose Neither, often citing the absence of a creator. The dissent counted gods within nature. Check these against the Within readings for Jainism and Epicureanism. Decide whether the same criterion is applied throughout before changing any profiles.
2. **Close neighbors.** Read the notes for the [five pairs that differ on one question](taxonomy-2.0/classification-t5/decisions.md#uniqueness) together. Start with Thomism and Hermeticism on Structure. A reader should understand both answers without seeing the scores.
3. **Goodness and Harmony.** Check that readers can distinguish a good foundation from a good arrangement and distinguish either from accord. Test the examples against both the world as a whole and a single local event.
4. **Scope.** Check the six new profiles and the inherited descriptions against their chosen readings. Flag uncertain applications of modern questions to older texts. Record any new decisions separately from historical ballots.

## Scoring and verification

Use [the v2 scorer](../../js/scoring-v2.js) with the v2 dimensions. Option codes identify membership of the two poles. Equal choices, including two empty sets, cost zero. One shared pole between a single choice and Both costs one half-step. All disjoint choices cost two half-steps. The maximum is 22 half-steps. Similarity is 100 times the fraction of steps remaining. Group by exact distance before rounding. Optional explanations never enter the calculation.

The [Python adapter](../../scripts/scoring.py) accepts `edition="v2"` for scoring and ID lookups. Existing calls default to v1. The v1 projection helpers remain v1-only. The public build still serves v1.9.1.

Run `node scripts/audit-v2.js` for the complete outcome count and `npm test` for the regression suite. The reference hash was checked independently using set intersections and unions on the T5 answers in the research catalogue. Serialize distances as one byte per system in catalogue order, varying the last question fastest.

| Measure | T5 |
|---|---:|
| Complete profiles | 4,194,304 |
| Profile-to-system distances | 184,549,376 |
| Profiles with tied leaders | 1,640,923 |
| Largest tie | 16 |
| Distinct sets of winners | 50,590 |
| Fewest sole wins for any one system | 9,407 |

These counts give each possible profile equal weight. They do not estimate the distribution of visitors. If classifications change, review the explanation, distinctness, distance matrix, map and leaderboard outcomes before accepting a new baseline.
