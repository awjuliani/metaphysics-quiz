# Taxonomy research for v2

**T5 · All 44 profiles complete.** [Quiz wording](quiz-wording-review.md) · [Classification wording](t5.md) · [Editorial decisions](classification-t5/decisions.md) · [2.0B Divinity decisions](divinity-review.md) · [Current catalogue](../../../data/v2/systems.json)

**System map · [Symmetric cornerstone projection](cornerstone-map.md)** uses the revised [Spinozism placement](spinoza-review.md). The overview and each selected neighborhood have zero line crossings. The [Divinity review](divinity-review.md#projection-for-review) and [Layout B](classification-t5/README.md#t5-reference-map) document earlier projections. The public site still uses v1.

## Catalogue decisions for v2

**[Approved cornerstones · all 44 trios](cornerstone-decisions.md)** · [Council findings](cornerstone-review/findings.md) · [Voting register](cornerstone-review/register.md) · [Weighting results and AI replay](cornerstone-weighting.md). The preview uses the target system’s three cornerstones for quiz scoring and averages both directions for system comparisons.

**Roster review after the cornerstone ballots.** [Coverage of the original 44 entries](catalogue-coverage.md) · [System-by-system findings](coverage-register.md) · [Nahua selection and other candidates](catalogue-breadth.md) · [Three candidate profiles](candidate-coverage.md). [Nahua Process Metaphysics](nahua.md) replaces Zero Ontology in the current v2 preview. Earlier research uses the [original v2 roster](../../../studies/v2/original/systems.json).

The initial 44 systems retain 38 entries from T4 and add Aristotelianism, Jainism, Neo-Confucianism, Avicennism, Dvaita Vedanta and Heracliteanism. Animism and Transcendental Idealism remain in the T4 archive. [Thomism and Hermeticism](classification-t5/focus/README.md) are settled. All 484 placements have answers and all 946 pairs differ. Keep the profiles distinct in subsequent edits.

**Before editorial decisions** · [T5 findings](classification-t5/findings.md) · [Voting register](classification-t5/register.md) · [Classification round](classification-t5/README.md)

### Earlier exploratory classification of Aristotle

Use Aristotle’s own mature metaphysics, with [*Metaphysics* XII](https://classics.mit.edu/Aristotle/metaphysics.12.xii.html) as the starting text. Keep this entry distinct from the Thomistic reading of Classical Theism. This table records one provisional reading under T4 and is excluded from the reviewer inputs.

| Dimension | T4 working answer | Basis for review |
|---|---|---|
| Ontology | Both · partial | An eternal physical cosmos and immaterial intellect. Form and mind are different concepts. |
| Unity | Both | Distinct substances belong to a genuinely ordered whole. |
| Structure | Things | Substances have priority over relations. |
| Manifestation | Both · partial | Consider whether dependence on the unmoved mover for eternal motion implies dependence for existence. |
| Dynamics | Both | An unchanging first principle and genuine change. |
| Modality | Both | Necessary being and contingent events. |
| Purpose | Intrinsic nature | [Natural ends](https://classics.mit.edu/Aristotle/physics.2.ii.html) need no deliberating designer. |
| Divinity | Both | Count the divine heavens as well as separate divine intellect. |
| Character | Impersonal · partial | Distinguish divine contemplation from intending an outcome. |
| Value | Goodness | In XII.10 the good belongs to the ordering principle and the order of the whole. Revisit under the eventual tenth question. |

## Second edition

The published v1.9.1 map uses Hamming distance. The second edition weights those same square steps according to each system’s cornerstones. Model profile matrices keep equal weights. See the [three-rule comparison](scoring-comparison.md) for the decision.

The [release plan and editorial guide](../plan-2.0.md) tracks implementation. The [completed research catalogue](classification-t5/catalogue.json) and original review register preserve the decisions and the votes before adjudication separately.

Leave the live quiz, leaderboard and AI series on the published catalogue during this work.

## Earlier work

**[T4 · Ten questions](t4.md).** [Interpretations](t4-interpretations.md) · [Value and scoring](t4-review.md) · [Classification findings](classification/findings.md) · [Voting register](classification/register.md) · [Original packet](classification/README.md)

**[Hamming and Jaccard maps](map-comparison.md)** · Controlled comparison using the published v1.9 profiles.

**Previous draft · [T3](t3.md).** [Optional interpretations](t3-interpretations.md) · [Focused changes and test cases](t3-review.md)

[Mathematical note · Two ways to measure the same four corners](distance.md) · [Does the Benevolent–Amoral split survive without Value?](value-check.md)

**[T2](t2.md) · Three-model assessment complete.** [Design principles](t2-review.md) · [Findings and recommendations](review/findings.md) · [Voting register](review/register.md) · [Review protocol](review/README.md)

The [T1 reference](ten.md), [first evaluation](evaluation.md) and [comparison register](cases.md) preserve the earlier draft and evidence. This page analyzes the published v1.9 baseline.

**Baseline** · [v1.9.0](https://github.com/awjuliani/metaphysics-quiz/tree/v1.9.0) · [Quiz answers](../../../data/dimensions.json) · [Scoring codes](../../../js/distance-calc.js) · [Original reviews](../catalogue-1.9/findings.md)

Each system gets one vote. This measures the published classifications, including their editorial assumptions. It uses no visitor counts or AI quiz responses. It cannot establish a necessary connection between two philosophical claims.

## The strongest common pattern cuts across four squares

For each system, take just **one of the two scoring bits** from each of these dimensions. A 1 means that the published answer belongs to the middle column. The order in this table defines the four digits below.

| Dimension | 1 | 0 |
|---|---|---|
| Teleology | Teleological or Evolutionary | Expressive or Mechanistic |
| Divinity | Transcendent or Panentheism | Immanent or Naturalist |
| Character | Personal or Archetypal | Impersonal or Ineffable |
| Axiology | Benevolent or Conflictual | Deficient or Amoral |

**13 systems have 1111 and 14 have 0000.** Independently shuffling these columns while preserving their totals of 20, 23, 17 and 22 would give 4.89 systems in those two groups on average. Each of the six within-group associations has a binary correlation between .56 and .68. We selected the four bits after inspecting the associations. Treat the shuffled count as a descriptive benchmark, not a prespecified hypothesis test.

In the 182 cross-group pairs (13 × 14), these four bits alone guarantee a difference of four steps out of sixteen, equivalent to 25 percentage points of similarity. All four already agree within each group. The remaining twelve bits can still encode substantial differences. This is a reason to test the wording and the geometry before changing weights. In particular, the scoring bit shared by Conflictual and Benevolent does **not** mean that both affirm moral goodness.

| Pattern | Systems |
|---|---|
| 1111 | Classical Theism, Process Philosophy, Deism, Evolutionary Theism, Subjective Idealism, Zoroastrianism, Vishishtadvaita Vedanta, Absolute Idealism, Pure Land Buddhism, Hermeticism, Lurianic Kabbalah, Monadology, Ash’arite Occasionalism |
| 0000 | Epicureanism, Spinozism, Scientific Materialism, Yogacara, Classical Daoism, Madhyamaka, Transcendental Empiricism, Metaphysical Pessimism, Abhidharma, New Materialism, Analytic Panpsychism, Eleatic Monism, Zero Ontology, Sartrean Existentialism |
| 1001 | Stoicism, Dialectical Materialism |
| 1100 | Transcendental Idealism, Samkhya |
| 1101 | Platonism, Neoplatonism |
| 1110 | Gnosticism |
| 0100 | Advaita Vedanta |
| 0111 | Kashmir Shaivism, Cartesian Dualism |
| 0011 | Animism |
| 0101 | Huayan, Bohm’s Implicate Order |

**Sensitivity.** The original v1.8 profile set also gives 27/40. Substituting all 49 majority preferences in the original reviews gives 26/40, retaining v1.8 wherever a majority is missing. Requiring actual majorities on all four dimensions leaves 14/20 aligned. Taking each reviewer's own complete responses gives 8/12 for Codex, 17/28 for Claude and 13/18 for Gemini. These include partial fits. The subsets differ, so these are checks on alternative encodings of the same systems, not replications. The three reviewers used the same four answers for each question.

## Are agency, mind and purpose separable?

The closest *existing* indicators are Idealism/Dualism, Personal/Archetypal and Teleological/Evolutionary. Use them only as a first approximation. The new propositions have yet to be written.

| Published Character | Idealism or Dualism | Physicalism or Neutral Monism | Teleological or Evolutionary | Expressive or Mechanistic |
|---|---:|---:|---:|---:|
| Personal or Archetypal | 15 | 2 | 14 | 3 |
| Impersonal or Ineffable | 10 | 13 | 6 | 17 |

Read the first pair of columns and the second pair separately. Both comparisons contain all four combinations. Process Philosophy and Evolutionary Theism account for the two entries in the first row's second column. **Both are classified as Neutral Monism.** No Physicalist system supplies that combination. A neutral foundation is compatible with mentally active beings, so this does not settle whether fundamental agency can be mind-independent. Animism, Cartesian Dualism and Kashmir Shaivism supply the three cases in the last column of the first row.

## Empty cells and apparent implications

All 32 published answers occur. The smallest groups are Indeterminate, Relationalism and Deficient with two systems each. Across 28 four-by-four tables, 104 of 448 cells are empty. Fixed-frequency independent shuffles would leave 84.93 empty on average. That expectation is a total across tables, not a list of which absences are accidental.

Of 112 cross-dimension binary comparisons (28 × 4), **107 exhibit all four combinations**. These are the only zero cells, stated as observations about the catalogue.

- All 22 Benevolent/Conflictual systems are Pluralist or Emanationist.
- All 20 Teleological/Evolutionary systems are Pluralist or Emanationist.
- All 17 Personal/Archetypal systems are Pluralist or Emanationist.
- All 15 Physicalist/Dualist systems are Pluralist or Emanationist.
- All 6 Deficient/Conflictual systems are Flowing or Rhythmic.

Four observations depend on the same small comparison group of five Strict Monists and two Indeterminate systems. The wording of Strict Monism requires individual separateness to be illusory. A good counterexample to try is a single, purposeful, conscious reality with no irreducible plurality. Ask whether the proposed questions could express that view. Complete pairwise coverage would still allow higher-order constraints.

## What does each dimension contribute?

We dropped each dimension from the exact scorer and recomputed the nearest **other** systems, preserving every tie. A changed set includes gaining or losing one tied neighbor. A replacement means no previous neighbor remains. Neither statistic refers to the positions on the projected map or to expected human outcomes.

| Dimension | Answer counts in quiz order | Entropy, bits | Pairs merged | Changed sets / 40 | Replacements / 40 |
|---|---|---:|---:|---:|---:|
| Ontology | 5 / 15 / 10 / 10 | 1.91 | 1 | 28 | 1 |
| Topology | 5 / 20 / 13 / 2 | 1.62 | 0 | 15 | 2 |
| Dynamics | 11 / 13 / 10 / 6 | 1.95 | 3 | 24 | 3 |
| Teleology | 16 / 12 / 4 / 8 | 1.85 | 2 | 24 | 2 |
| Manifestation | 21 / 4 / 13 / 2 | 1.56 | 1 | 26 | 0 |
| Divinity | 9 / 10 / 13 / 8 | 1.98 | 1 | 20 | 0 |
| Character | 11 / 17 / 6 / 6 | 1.86 | 0 | 24 | 7 |
| Axiology | 18 / 2 / 4 / 16 | 1.60 | 0 | 16 | 1 |

Entropy describes answer balance, with 2 bits for four equal groups. Profile uniqueness alone misses an important contribution of Character. Removing it entirely replaces the neighbors of Stoicism, Platonism, Evolutionary Theism, Subjective Idealism, Huayan, Bohm’s Implicate Order and Samkhya. For instance, Huayan loses Advaita Vedanta, Yogacara and Neoplatonism and gains Kashmir Shaivism.

**All 256 subsets tested.** Exactly two six-dimension subsets distinguish all 40 systems. Both contain Ontology, Dynamics, Teleology, Manifestation and Divinity, plus either Character or Axiology. No smaller subset suffices. Eight pairs coincide on seven dimensions and force the inclusion of the five common dimensions.

| Sole distinction | Pairs |
|---|---|
| Ontology | Analytic Panpsychism / Scientific Materialism |
| Dynamics | Analytic Panpsychism / Abhidharma, Monadology / Subjective Idealism, Ash’arite Occasionalism / Deism |
| Teleology | New Materialism / Scientific Materialism, Hermeticism / Absolute Idealism |
| Manifestation | Eleatic Monism / Spinozism |
| Divinity | Scientific Materialism / Epicureanism |

The last pair is a warning. All three reviewers questioned that very distinction. Optimizing only for a unique identifier could preserve a poor classification. Conditional entropy given all seven other axes is similarly misleading here because most combinations identify just one system.

## All 28 pairs

Adjusted mutual information (AMI) asks how closely the four answer groups correspond across two questions. Zero is the average under a shuffle with the same frequencies. One means identical partitions up to relabeling. Negative values indicate less agreement than the shuffle average. AMI is neither a percentage of duplicate questions nor a signed correlation.

Distance correlation in the table below means the **Pearson correlation of the two lists of 780 per-dimension costs** (0, 1, 2). It asks whether the two questions make the same system pairs look close or far apart. These pairs share systems. We use no independent-pairs significance test. Topology and Character are a useful example of how label association can coexist with almost no correlation of costs.

| Pair | AMI | v1.8 AMI | Omit one system, range | Pearson r of costs | Empty / 16 | Holm p |
|---|---:|---:|---:|---:|---:|---:|
| Teleology × Divinity | 0.293 | 0.320 | 0.278 to 0.349 | 0.270 | 5 | 0.0006 |
| Character × Axiology | 0.229 | 0.166 | 0.219 to 0.272 | 0.264 | 5 | 0.0057 |
| Topology × Character | 0.223 | 0.251 | 0.195 to 0.278 | -0.021 | 6 | 0.0054 |
| Topology × Divinity | 0.218 | 0.203 | 0.203 to 0.272 | 0.239 | 4 | 0.0110 |
| Divinity × Character | 0.210 | 0.224 | 0.196 to 0.271 | 0.173 | 4 | 0.0134 |
| Divinity × Axiology | 0.204 | 0.156 | 0.192 to 0.269 | 0.225 | 3 | 0.0147 |
| Ontology × Divinity | 0.198 | 0.194 | 0.181 to 0.248 | 0.251 | 3 | 0.0255 |
| Topology × Axiology | 0.159 | 0.114 | 0.148 to 0.230 | 0.083 | 6 | 0.0811 |
| Ontology × Topology | 0.144 | 0.144 | 0.125 to 0.198 | 0.104 | 5 | 0.1178 |
| Teleology × Axiology | 0.137 | 0.167 | 0.126 to 0.194 | 0.152 | 4 | 0.1545 |
| Ontology × Character | 0.118 | 0.158 | 0.103 to 0.164 | 0.078 | 4 | 0.3564 |
| Topology × Dynamics | 0.095 | 0.101 | 0.073 to 0.124 | 0.086 | 4 | 0.5809 |
| Dynamics × Character | 0.088 | 0.079 | 0.066 to 0.131 | 0.024 | 2 | 0.8421 |
| Ontology × Teleology | 0.081 | 0.081 | 0.071 to 0.119 | 0.093 | 2 | 0.9315 |
| Teleology × Character | 0.080 | 0.131 | 0.059 to 0.129 | 0.113 | 2 | 0.9315 |
| Topology × Teleology | 0.077 | 0.077 | 0.064 to 0.092 | 0.063 | 5 | 0.9315 |
| Ontology × Manifestation | 0.072 | 0.072 | 0.059 to 0.125 | 0.021 | 4 | 0.9315 |
| Ontology × Dynamics | 0.059 | 0.036 | 0.042 to 0.114 | 0.078 | 2 | 1.0000 |
| Dynamics × Manifestation | 0.050 | 0.041 | 0.014 to 0.079 | 0.046 | 5 | 1.0000 |
| Topology × Manifestation | 0.037 | 0.037 | 0.000 to 0.087 | 0.154 | 4 | 1.0000 |
| Manifestation × Character | 0.033 | 0.017 | -0.006 to 0.072 | -0.016 | 4 | 1.0000 |
| Dynamics × Axiology | 0.029 | -0.005 | 0.018 to 0.084 | 0.001 | 4 | 1.0000 |
| Dynamics × Divinity | 0.024 | 0.032 | 0.010 to 0.062 | 0.038 | 1 | 1.0000 |
| Ontology × Axiology | 0.015 | 0.001 | 0.002 to 0.056 | 0.064 | 3 | 1.0000 |
| Manifestation × Axiology | 0.005 | 0.007 | -0.015 to 0.045 | 0.001 | 5 | 1.0000 |
| Teleology × Manifestation | -0.043 | -0.043 | -0.053 to -0.033 | -0.010 | 4 | 1.0000 |
| Dynamics × Teleology | -0.050 | -0.016 | -0.060 to -0.013 | -0.024 | 1 | 1.0000 |
| Manifestation × Divinity | -0.056 | -0.057 | -0.072 to -0.032 | -0.036 | 3 | 1.0000 |

The seven leading pairs clear a .05 family-wise threshold under this shuffle model. Divinity appears in five. Shared histories, the catalogue selection and coding conventions could all produce associations. The comparisons describe this particular set, with no random sampling of philosophical systems.

## Reproduce

Run from the repository root with Node 20 or newer.

```sh
node docs/review-2026/taxonomy-2.0/overlap.js > /tmp/overlap.json
```

The output includes the profiles, answer labels, all four-way tables in row-major order, 112 bit tables in 00/01/10/11 order, all neighbor changes and the review sensitivity checks. The analysis uses the v1.9 catalogue builder, public titles and the scorer's own code mapping.

For each table, compute mutual information in bits and its exact fixed-margin expectation using hypergeometric cell counts. Subtract the expectation from both the observed MI and the arithmetic mean of the two entropies, then divide the former difference by the latter. The same distribution gives the expected number of zero cells. For each pair independently, shuffle one column 100,000 times with a seeded generator. Count ties and add one to numerator and denominator. Apply Holm adjustment across the 28 comparisons. Leave-one-out ranges are sensitivity checks, not confidence intervals. We did not test the 112 individual bit comparisons for significance.
