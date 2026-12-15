# Two maps of the same 40 systems

[Research index](README.md) · [Reproduce](map-comparison.js) · [Distance definitions](distance.md) · [Separate T4 proposal](t4.md)

**15 December 2026 · v1.9 profiles only.** All eight questions, five v1.9 placement updates, public names and scoring codes stay fixed. In particular, Amoral still occupies 00. The experiment tests a change of distance on the published catalogue before any T4 classification.

## What moved?

| Measure | Hamming | Jaccard |
|---|---:|---:|
| Directed nearest choices, including ties | 79 | 70 |
| Pairs choosing one another | 24 | 21 |
| Systems with multiple closest neighbors | 19 | 21 |
| Connected group sizes, ignoring direction | 38, 2 | 32, 6, 2 |
| Systems whose closest plotted point is a true nearest neighbor | 40 | 40 |
| True nearest choices recovered in the same number of plotted slots | 61/79 | 54/70 |
| Normalized projection stress | 0.2852 | 0.2672 |

Of 780 unordered pairs, 604 become more distant. Of the directed choices, 59 remain, 20 drop out and 11 enter. Twenty systems keep exactly the same nearest set. Twelve lose some ties, six add ties and two replace their whole set. A system can retain its outgoing choices while its incoming choices change.

The clearest structural difference is a separate six-system group under Jaccard. Follow the links in either direction between Classical Daoism, Spinozism, Eleatic Monism, Advaita Vedanta, Yogacara and Huayan. Under Hamming, Huayan also links to Neoplatonism and Yogacara to Transcendental Empiricism. Those two connections to the rest of the network disappear. This is a property of the nearest links, independent of how the map is drawn.

## Cases worth inspecting

- **Stoicism.** Epicureanism drops from 75% to 62.5% because of Teleology and Axiology. Hermeticism, Lurianic Kabbalah and Vishishtadvaita Vedanta stay at 68.75% and now tie for first. The new neighbors became relatively closer despite unchanged scores.
- **Samkhya.** Scientific Materialism falls from 81.25% to 68.75% on Teleology and Divinity. Transcendental Idealism and Zoroastrianism remain at 75% and take first place together.
- **Huayan.** A three-way tie at 75% separates into Yogacara at 68.75%, Neoplatonism at 62.5% and Advaita Vedanta at 56.25%. Even the winning similarity falls.
- **Platonism.** The Amoral–Benevolent comparison lowers Transcendental Idealism from 81.25% to 75%. Subjective Idealism joins it at 75%.

## How to read and reproduce the comparison

Run `node docs/review-2026/taxonomy-2.0/map-comparison.js` from the repository root for changes and fit diagnostics. Add `--json` for names, profiles, both distance matrices, coordinates and all outgoing sets. Indices are zero-based in catalogue order. The matrices use sixteenths, the native units of the layout optimizer.

Compute the mean of eight per-question distances. On each 00 versus 10 or 01 comparison, Jaccard costs 1 instead of 0.5, a 6.25-point similarity reduction on this quiz. All other costs are unchanged, including zero for 00 versus 00. A single Jaccard calculation on the full concatenated profile would change the question weights.

Both maps use the published neighborhood stress optimizer, seed 7 and spread 2.3. The Hamming coordinates must match the v1.9 build. The comparison view rotates the Jaccard fit to minimize squared displacement after centering. Locking positions instead draws both networks on the Hamming coordinates. Neither operation changes any links. Arrows come from exact profile distances, keeping all ties. A mutual link represents two choices.

Projection stress describes how well a flat drawing fits its own distances. It cannot establish which metric makes better philosophical matches. The original codes sometimes place substantive positions at 00, so these outcomes do not predict the T4 map.
