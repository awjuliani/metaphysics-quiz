# Would the Benevolent–Amoral distinction survive without Value?

[Ten-question T3 draft](t3.md) · [v1.9 overlap study](README.md) · [Normalized distances](distance.md) · [Reproduce the analysis](value-check.js)

**The other v1.9 answers preserve much of the group pattern. They do not determine a system's view of goodness.** The best diagnostic uses Divinity and Character. Teleology contributes strongly to the separation of the groups. Retain the underlying question as a check on a nine-question pilot. Never impute goodness to a quiz taker from these answers.

## The question tested

Use the v1.9 profiles of the 18 Benevolent and 16 Amoral entries. Hold their published labels fixed. Leave the two Deficient and four Conflictual systems outside this binary comparison, but include them as potential neighbors when testing the full catalogue. All systems have equal weight. The study contains no visitor or AI quiz results.

The [old wording](../../../data/dimensions.json) bundles goodness, moral order and flourishing on one side, cosmic indifference and projection of values on the other. [T3](t3.md) asks about the worth of existence itself. The old split is useful as a diagnostic. The two questions are different, and the results below **do not** estimate accuracy on nine unclassified T3 dimensions.

## How much can we recover?

Within those 34 systems, use the following descriptive rule. Predict Benevolent if the old Divinity answer is Panentheism or the old Character answer is Personal or Archetypal. Otherwise predict Amoral.

| v1.9 label | Predicted Benevolent | Predicted Amoral | Exceptions |
|---|---:|---:|---|
| Benevolent | 16 | 2 | Stoicism and Platonism |
| Amoral | 1 | 15 | Advaita Vedanta |

The rule reproduces **31/34** labels. This is the highest possible match count on these rows for a deterministic rule using these two fields. Three combinations have members of both groups. Each costs at least one classification.

| Divinity and Character | Benevolent | Amoral |
|---|---|---|
| Immanent and Impersonal | Stoicism | Epicureanism, Spinozism, Transcendental Empiricism, Eleatic Monism |
| Panentheism and Ineffable | Neoplatonism, Huayan | Advaita Vedanta |
| Transcendent and Impersonal | Platonism | Transcendental Idealism, Samkhya |

Adding Teleology separates Stoicism in the first row. The best three-field lookup still reaches only **32/34**. Huayan and Advaita Vedanta also share Expressive. All three members of the last row share Teleological. The other seven dimensions together leave all 40 profiles distinct, but memorizing unique profiles says little about whether a particular commitment survives.

### Checks on this result

- Leaving one system out at a time, a categorical naive Bayes classifier using equal class priors and add-one smoothing matches 31/34 from Divinity and Character, missing the same three. Divinity alone gets 30, Character alone 29, the trio 28 and all seven 27. This model multiplies conditional frequencies, so a correlated feature can count the same evidence twice. The theoretical lookup ceiling and the held-out predictions measure different things.
- These features were selected using prior knowledge of the same catalogue. The predictor is exploratory, even with one system held out. Its 91% agreement does not establish generalization to new schools or people.
- As a sensitivity test, replace the seven input placements wherever two prior reviewers agreed on one answer (fit or partial), preserving v1.9 elsewhere. Keep the outcome labels fixed. The simple rule matches 30/34. The exceptions become Advaita Vedanta, Platonism, Huayan and Transcendental Idealism.
- The [original reviewers](../catalogue-1.9/comparison.md) gave the current Axiology answer at least two clear fits in 12/18 Benevolent cases and 4/16 Amoral cases. On these 16 stronger cases, the rule matches 14. **All three** gave Stoicism and Platonism clear Benevolent fits, while two found a gap for Advaita Vedanta. Protect meaningful exceptions and avoid treating every old label as ground truth.

## Does the actual quiz still separate the groups?

For each of the 273 same-label pairs and 288 opposite-label pairs, average the normalized per-question distances. Subtract the mean within-group distance from the mean cross-group distance. Positive gaps mean the other questions tend to put members of the same group closer together.

| Scenario | Within | Across | Gap |
|---|---:|---:|---:|
| Hamming, all eight | 0.350 | 0.530 | 0.180 |
| Hamming, seven | 0.400 | 0.534 | 0.134 |
| Jaccard, all eight | 0.440 | 0.680 | 0.241 |
| Jaccard, seven | 0.502 | 0.635 | 0.132 |

The seven remaining questions separate the groups by about **13 similarity percentage points** under either rule. That is about 75% of the original normalized Hamming gap or 55% of the hypothetical eight-question Jaccard gap. The difference comes in part from the old scorer coding Benevolent as 10 and Amoral as 00. Their distance is 0.5 under H and 1 under J. Only the Hamming baseline corresponds to the live scorer.

| Remaining dimension | Hamming gap on that dimension | Jaccard gap on that dimension |
|---|---:|---:|
| Divinity | 0.299 | 0.282 |
| Character | 0.291 | 0.284 |
| Teleology | 0.201 | 0.229 |
| Topology | 0.091 | 0.071 |
| Ontology | 0.058 | 0.072 |
| Dynamics | 0.014 | 0.007 |
| Manifestation | −0.017 | −0.019 |

Divinity, Character and Teleology contribute 84.5% of the summed Hamming gap and 85.8% of the Jaccard gap. This decomposes the observed mean difference by question. It is not a share of explained variance. Substituting the majority placements described above leaves a seven-question gap of 0.122 under H and 0.132 under J.

## What changes in the neighborhood?

For each of the 34 labeled systems, consider all 39 other candidates, keeping every nearest tie. Under Hamming, **7 → 10** have at least one closest neighbor from the opposite group. The count whose closest neighbors are *all* from the opposite group goes from **4 → 7**. Under Jaccard those counts go from **6 → 10** and **1 → 6**, respectively.

- Under Hamming, Advaita Vedanta gains Huayan alongside Eleatic Monism. Subjective Idealism gains Transcendental Idealism alongside Pure Land Buddhism and Monadology. Process Philosophy also gains a cross-group neighbor.
- Huayan loses Neoplatonism from its closest set, leaving Advaita Vedanta and Yogacara. Yogacara is left with Huayan alone. These labels warrant separate scrutiny because the earlier reviewers did not clearly endorse the Axiology assignments.
- Stoicism already has Epicureanism as its closest neighbor under the live scorer. Platonism already has Transcendental Idealism. The present Axiology question does not guarantee separation of every pair.

## What would count as preserving the distinction in T3?

Keep T3 intact during the comparison. Have reviewers classify the nine other dimensions without the value labels, then assess the contrast separately. Repeat the group-gap and neighborhood checks above on the same 34 and on independently supported readings. Inspect Stoicism versus Spinozism, Platonism versus Samkhya, and Advaita Vedanta versus Huayan before accepting a change. Do not tune the other questions to force the old split.

One limitation survives any numerical result. Two worlds can have the same kind of creator, the same natural ends and identical answers on the other seven T3 subjects. One account treats existence as a good in itself. The other treats existence as neutral and particular experiences as valuable. A nine-question quiz gives those accounts identical scores. If that difference matters to the project, retain a separate description of value in the catalogue or ask directly. A predicted label is inadequate for that purpose.

From the repository root, run `node docs/review-2026/taxonomy-2.0/value-check.js --details` for the individual neighbor sets and all results. Omit `--details` for the shorter output.
