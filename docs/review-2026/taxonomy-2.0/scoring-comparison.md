# Three scoring rules for the second edition

**Decision · Use v1.9 Hamming for the second edition.** All three rules use the same [eleven questions](quiz-wording-review.md), [44 profiles](../../../data/v2/systems.json) and [revised Spinozism placement](spinoza-review.md). Hamming keeps all four corners symmetric and makes the edges of the tetralemma meaningful in the score. The [preview](../plan-2.0.md#scoring-and-verification) uses this rule throughout.

## What counts as agreement?

Each question contributes up to one point. Add the points and divide by eleven. Determine ties before rounding.

| Pair of answers | Jaccard | Unstructured | Hamming (v1.9) |
|---|---:|---:|---:|
| Identical, including Neither with itself | 1 | 1 | 1 |
| One pole and Both | ½ | 0 | ½ |
| One pole and Neither | 0 | 0 | ½ |
| Opposite poles | 0 | 0 | 0 |
| Both and Neither | 0 | 0 | 0 |

The [first edition scorer](../../../js/distance-calc.js) compares both bits of each answer. The denominator grows from 16 to 22 when applied to the second edition. Unstructured scoring is also a Hamming distance mathematically, taken over eleven whole answers. Jaccard measures overlap among the affirmed poles within each question.

The decisive question for v1.9 Hamming is whether **a shared rejection** deserves half credit. On Divinity, someone who says “only within the world” agrees with an atheist about the absence of divinity beyond it. Hamming gives them the same half credit as two people who agree that divinity exists within the world but differ about its reach. On Ontology, all three rules still give Both and Neither zero agreement.

## Ties across the entire answer space

Every possible quiz is counted once. The 4,194,304 combinations include positions few people might hold. These are properties of the rules and catalog, not predicted visitor frequencies.

| First-place systems | Jaccard | Unstructured | Hamming |
|---|---:|---:|---:|
| One | 61.03% | 45.98% | 56.72% |
| Two | 21.78% | 22.10% | 22.79% |
| Three | 9.42% | 12.38% | 10.49% |
| Four | 4.30% | 7.55% | 4.92% |
| Five or more | 3.48% | 11.99% | 5.08% |
| Ten or more (included above) | 0.04% | 0.95% | 0.13% |
| Mean number of leaders | 1.70 | 2.36 | 1.84 |
| Largest tie | 17 | 27 | 18 |
| Profiles producing that largest tie | 2 | 1 | 4 |

**Effect of changing the rule.** No first-place system survives on 13.49% of profiles between Jaccard and unstructured, 14.07% between unstructured and Hamming, and 20.90% between Jaccard and Hamming. Jaccard and Hamming differ only on the treatment of a single pole versus Neither.

## Stability after changing one answer

There are 69,206,016 unordered pairs of profiles differing on one question. Each question and each replacement are equally weighted.

| Effect | Jaccard | Unstructured | Hamming |
|---|---:|---:|---:|
| First-place list changes at all | 57.38% | 69.06% | 61.15% |
| All previous leaders disappear | 24.36% | 11.86% | 26.45% |
| Starting from a sole winner, that system disappears from first | 26.95% | 15.48% | 28.65% |

The last row counts each direction starting at a unique winner. The eligible starting profiles differ by rule. An expanding tie changes the list but still preserves the previous winner.

## Profiles near a specific system

Start with each catalog system in turn and change one or two answers. Keep all 44 candidates in the comparison. Weight each starting system and edit equally. Different starting points can lead to the same edited profile. The target is the starting system, even when a different classification might also be reasonable.

| Test | Jaccard | Unstructured | Hamming |
|---|---:|---:|---:|
| One edit, original wins alone (1,452 cases) | 91.39% | 93.25% | 89.60% |
| One edit, original among leaders | 97.93% | 99.31% | 98.28% |
| Two edits, original wins alone (21,780 cases) | 77.64% | 81.03% | 73.68% |
| Two edits, original among leaders | 91.55% | 96.56% | 91.96% |
| Two edits, any tie | 15.05% | 15.75% | 19.38% |
| Two edits, at least five leaders | 0.39% | 0.53% | 1.14% |
| Two adjacent edits, original wins alone (9,680 cases) | 79.40% | 77.52% | 83.50% |
| Two adjacent edits, original among leaders | 92.26% | 95.12% | 96.18% |

The edit model matters. Uniformly replacing whole answers favors exact matching. Changing only one bit on each of two questions favors Hamming. Each rule does especially well when the experiment assumes its own geometry.

## Alternative readings of real systems

The original T4 and T5 reviewers provided 116 complete eleven-answer readings out of 132 possible. No missing votes were filled. Score each as a quiz and ask whether its intended system appears first. The [review register](classification-t5/register.md) helped shape the catalog itself, and some names and readings changed later. Treat this as an internal consistency check.

| Intended system | Jaccard | Unstructured | Hamming |
|---|---:|---:|---:|
| Wins alone | 89 | 93 | 93 |
| Shares first | 12 | 13 | 11 |
| Absent from first | 15 | 10 | 12 |

Among 1,415 pairs of substantive votes for the same placement, 204 differ. Of these, 188 (92.2%) differ by one bit. Randomly pairing the same two reviewers’ answers within each dimension would put about 67.5% of expected disagreements one bit apart. This comparison preserves the marginal frequencies and limits each pair to mutually answered items. It suggests adjacency carries information, but cannot establish that half credit is the right amount. The reviewers saw related instructions, and observations share systems and reviewers.

**Three examples from the ballots.** Each starts at the catalog profile and changes only the specified answers. These are readings to inspect, not fresh editorial decisions.

- **Spinozism.** Choose Both for Ontology and a self-standing world for Manifestation. Unstructured returns Spinozism alone. Jaccard ties it with Epicureanism and Jainism. Hamming adds Zero Ontology to that tie.
- **Zero Ontology.** Choose One for Unity and permanence for Dynamics. Jaccard and Hamming each return Zero Ontology alone. Unstructured also returns Eleatic Monism.
- **Kashmir Shaivism.** Choose Both for Character and Goodness. Jaccard returns Kashmir Shaivism alone. Hamming adds Hermeticism. Unstructured also adds Thomism.

## Does the rule favor particular systems?

Under a uniform answer distribution a system receives an expected 25% similarity from unstructured scoring and 50% from Hamming, regardless of its profile. Under Jaccard a Both answer averages 50% similarity, a single pole 37.5% and Neither 25%. These are expected scores, not chances of winning. Because each scale has a different baseline, comparing raw percentages between rules can mislead.

Distribute one unit of credit equally among each profile’s first-place systems. The following percentages describe shares of all 4,194,304 units.

| Catalog group | Jaccard | Unstructured | Hamming |
|---|---:|---:|---:|
| At least six Both answers (14 systems) | 45.33% | 26.70% | 27.41% |
| At least six Neither answers (5 systems) | 8.33% | 18.04% | 20.04% |
| Process Philosophy | 6.33% | 2.78% | 3.39% |
| Aristotelianism | 2.98% | 1.31% | 1.59% |
| Spinozism | 1.14% | 1.55% | 1.46% |
| Bohm’s Implicate Order | 0.89% | 1.53% | 1.47% |
| Madhyamaka | 2.32% | 5.14% | 6.23% |

Even a symmetric rule gives isolated systems larger regions than systems with many close competitors. Equal win rates are not a goal. The concern is whether a specific answer should receive more credit before seeing any evidence about the reader.

## System map

All comparisons exclude the system itself. Include every tie, even when a line is hidden in the overview. These counts are independent of the projection.

| Measure | Jaccard | Unstructured | Hamming |
|---|---:|---:|---:|
| Directed closest matches | 76 | 110 | 98 |
| Mutual pairs | 16 | 24 | 24 |
| Systems with a single closest match | 27 | 21 | 21 |
| Outgoing matches from Spinozism | 1 | 5 | 4 |
| Outgoing matches from Bohm | 2 | 8 | 4 |
| Outgoing matches from Thomism | 2 | 2 | 2 |

Unstructured and Hamming give the same closest set for 26 of 44 systems. Another 17 share at least one match. Only Pure Land Buddhism has disjoint sets. The Hamming illustration uses the existing neighborhood optimizer, seed 10 and spread 2.3, aligned to the current preview. All 44 plotted closest stars in each view are genuine closest matches. Star positions remain approximate.

## Reproduction

Run `node docs/review-2026/taxonomy-2.0/scoring-comparison.js` from the repository root for the full histograms, edit counts, credit shares, pairwise agreement and nearest lists. Add `--ballots` when the three local reviewer files for each round are present. The optional output includes reviewer exceptions, so keep it local. The script calls the original v1.9 distance function through a mapping of the four codes and retains the historical Jaccard rule separately. All rules rank using integers.
