# Comparing the two T5 system maps

Both maps use the same 44 profiles, including Nahua Process Metaphysics. The [approved layout](../../../data/v2/map.json) is active in the local preview. The [equal-weight layout](map-equal.json) remains available for comparison. The [quiz weighting study](cornerstone-weighting.md) addresses matching a respondent to one system.

## What changes

| Measure | Equal Hamming | Symmetric cornerstones |
|---|---:|---:|
| Systems with multiple nearest neighbors | 22 | 5 |
| Directed nearest matches | 93 | 49 |
| Mutual pairs | 23 | 11 |
| One-way links | 47 | 27 |
| Lines in the overview | 51 | 38 |
| Additional lines available on focus | 19 | 0 |
| Crossings in the overview | 0 | 0 |
| Crossings with every line shown | 35 | 0 |
| Smallest angle in the overview | 41.6° | 54.3° |
| Connected groups ignoring direction | 2 | 8 |
| Largest connected group | 42 | 9 |

Every system keeps at least one previous nearest neighbor. Twenty have a smaller set and 24 keep the same set. A connection can still change from mutual to one-way when the other system loses a tie. For instance, Spinozism keeps Bohm’s Implicate Order, but Bohm’s only remaining nearest neighbor is Classical Daoism.

The candidate is easier to read. The trade-off is that following links takes the reader to fewer places. For example, Cartesian Dualism and Dvaita Vedanta now form an isolated pair. The eight groups arise from retaining only the minimum score for each system. A small difference can remove a bridge between groups. These are not eight independently established philosophical families.

## Scoring and layout

Average the two directional quiz distances. If D counts the ordinary steps and A and B count those steps on each system’s three cornerstones, the result is D + (A + B)/6 out of 24. Store the numerator 6D + A + B out of 144 to compare ties exactly. A step costs 1, 1⅙ or 1⅓ depending on how many of the two systems treat the question as central.

Symmetry holds. The triangle inequality fails for 509 of 13,244 unordered triples, with a maximum excess of ⅔ step. For example, Hermeticism and Evolutionary Theism are each one step from Thomism but 2⅙ steps from one another. Treat the scores as dissimilarities. The star positions are approximate, and all links come directly from the scores.

The candidate starts with seed 5 and spread 2.3 from the [neighborhood optimizer](../../../scripts/map-layout.js). A numerical refinement aligned it with the current orientation and adjusted spacing, separation from unrelated lines, nearest-neighbor order and angles. The saved coordinates include that refinement. The seed alone does not reproduce the final positions.

In both maps the physically nearest star is a true nearest match for every system. When a system has k tied neighbors, count how many fall in its k closest plotted positions. The current map recovers 69 of 93 directed matches this way, and the candidate recovers all 49 of 49. Fewer ties make this easier. The next few neighbors are still approximate.

Run `node docs/review-2026/taxonomy-2.0/cornerstone-map.js` to recompute both matrices, check the saved layouts and list the changed neighborhoods. Add `--json` to export both maps. The [comparison script](cornerstone-map.js) verifies the matrix hashes before using either set of coordinates.
