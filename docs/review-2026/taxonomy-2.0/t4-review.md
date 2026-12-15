# T4 revision and scoring proposal

[Ten questions](t4.md) · [Interpretations](t4-interpretations.md) · [T3](t3.md) · [Earlier distance analysis](distance.md)

**15 December 2026 · Research draft.** Questions 1–9 and their examples carry over from T3 unchanged. No systems have been assigned T4 profiles.

## Why keep Value?

The [v1.9 check](value-check.md) recovered 31 of 34 Benevolent or Amoral labels from Divinity and Character. Platonism was one of the misses. In [Republic VI, 509b](https://atlas.perseus.tufts.edu/library/passage/urn%3Acts%3AgreekLit%3Atlg0059.tlg030.perseus-eng2%3A6.509/), the Good gives the objects of knowledge their being and intelligibility. Two accounts could agree on the other nine answers yet disagree about whether the ultimate order is good or neutral. Keep the question so a person can express that difference directly.

T3 placed intrinsic badness opposite goodness and put neutrality at Neither. T4 asks whether goodness is fundamental, gives neutrality its own pole, and allows compatibility in different respects. No equal weighting of those respects is required. The question leaves open whether reality has intentions, whether it favors particular outcomes and how much suffering there is.

## Boundaries to test

- Can readers distinguish neutrality from the view that evaluation has no application at this level?
- Can readers explain how two fundamental respects coexist? Neutral laws plus goodness that emerges only later belong under Neutrality. Impartiality alone says nothing about neutrality.
- Neither can cover transcendence and intrinsic badness. Examine the cost of scoring those readings alike. An account with fundamental good and evil needs its own fit check. Do not carry over T3’s Both automatically.
- Record uncertainty, lack of evidence and rejection of the question separately from a substantive Neither. Keep four scored answers.

## Working metric

Evaluate **Jaccard** uniformly across the ten questions against normalized Hamming. Encode each answer as the set of poles it affirms. Per question, divide the number of poles in exactly one set by the number in either set, taking two empty sets as distance zero. Average the ten distances equally. Similarity is 100 × (1 − mean distance).

The [distance table](distance.md#one-scale-two-rules) remains applicable. Value now gives a reason to favor Jaccard provisionally. On the transcendence reading, Neither sets aside even the description of reality as neutral. Test whether readers see that as a full difference from both poles. Also check the scoring advantage of Both over Neither against plausible answer distributions. The earlier reviewers saw T2. Their judgments cannot settle T4.

The [v1.9 map experiment](map-comparison.md) varies the metric on the eight published dimensions only. Its Amoral answer still uses the old code. It supplies no T4 placements or judgments of fit.
