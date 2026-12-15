# T5 classification round

**[Editorial decisions complete](decisions.md)** · [Working catalogue](catalogue.json)

## T5 reference map

**Layout B, seed 686, spread 2.3** is the selected design for v2. [Saved coordinates](map-b.json) · [Selection and benchmarks](projection-benchmark.md) · [Geometry checks](map.test.js)

Run `node map.js` for the closest matches or `node map.js --json` for coordinates, display rules and the full distance matrix. Each integer step is 1/22 of the maximum distance. The script checks all 946 pairs against direct set arithmetic and checks the matrix digest before using the saved coordinates. Run `node --test map.test.js` after any changes.

All 44 systems have a true nearest neighbor as their closest plotted star. Thirteen systems have multiple equally close neighbors. In a tied group of size k, the k closest plotted stars can include outsiders. Across all 44 stars, 58 of 70 directed choices fall in those positions. Use the full `nearest` array for comparisons and match lists. The projection has no named axes.

### Rendering the map

- Preserve the orientation and aspect ratio of `points` with a uniform scale. Coordinates follow the order of `systems`. The saved positions include the final spacing adjustments. Running the optimizer from seed 686 alone gives a slightly different map.
- The complete `links` array has 55 segments, including 15 mutual matches and 40 one-way matches. The default overview shows all 15 mutual matches and 36 one-way matches. Each star retains a visible link to its closest plotted match.
- Use `visibleLinks(map)` for the overview and `visibleLinks(map, systemIndex)` for hover or selection. The latter restores every outgoing tie of the focused star and temporarily hides intersecting background links. Clearing focus restores the overview. Positions stay fixed.
- In the JSON output, `display.focusOnly` contains indices into `links`. Each pair in `display.crossings` identifies two intersecting segments. The full graph remains available for inspection and has four crossings.

These are research files. The published v1 map remains unchanged.

**Original review.** [Findings](findings.md) · [Voting register](register.md) · [Unresolved cases](register.md#no-leading-label)

[Eleven questions](../t5.md) · [Reviewer instructions](instructions.md) · [Roster changes](draft.json) · [T4 register](../classification/register.md)

The review covers 44 systems. It excludes Animism and Transcendental Idealism from this round and preserves both in T4. The six additions are Aristotelianism, Jainism, Neo-Confucianism (Zhu Xi), Avicennism, Dvaita Vedanta (Madhva) and Heracliteanism. Final catalogue inclusion is subject to review.

| Per reviewer | Retained | New |
|---|---:|---:|
| 38 existing systems, questions 1–9 | 342 | 0 |
| Goodness and Harmony for those 38 | 0 | 76 |
| Six additions, all eleven questions | 0 | 66 |
| Total | 342 | 142 |

## Collection history

All three models reported participating in T4 and using their own prior research. The T4 and T5 responses are local, ignored files. A clean checkout alone will lack them. The original instructions were supplemented with a request to judge the new questions independently of the previous Value judgment and disclose earlier participation.

> Follow the instructions in `docs/review-2026/taxonomy-2.0/classification-t5/instructions.md` and complete the T5 supplement for your model family.

The input commands supply the reviewer's own previous scope statements without votes or suggested placements. They vary system, question and answer order reproducibly. The previous results, roster and questions are pinned by digest. Preserve this round when revising them.

## Comparison

Run from this directory with the original T4 reports present.

```sh
node --test test.js register.test.js ../classification/test.js
node classify.js status
node compare.js
node compare.js --json
node register.js > register.md
```

Comparison requires three valid supplements. It joins by reviewer, system ID and dimension ID, retaining all old abstentions, disputes and evidence on the nine unchanged dimensions. It excludes the old Value votes entirely. Of the 342 carried placements, 258 were unanimous and eight have no leading answer. The three supplements supply 426 fresh judgments. Report agreement on the new work separately from the combined 484 placements.

Check scope, evidence and unresolved placements before scoring. In particular, check whether Heracliteanism supports a coherent reading across the eleven questions and remains distinct across the full roster. Compare Goodness and Harmony separately with each other and the nine retained dimensions. If a returning system's interpretation changes, review all eleven answers together.
