# How should the T5 map place its stars?

[Catalogue](catalogue.json) · [Current projection](map.js) · [Distance benchmark](projection-benchmark.js) · [Ordinal and constrained trials](ordinal-benchmark.py)

**Question.** Can a standard two-dimensional projection replace the hand-weighted layout while keeping the visually closest star a true nearest neighbor for all 44 systems? The distance table, arrows, quiz and scores are fixed throughout. Placement is the only variable.

**Decision.** Keep the neighborhood layout and use [B](map-b.json). The original visual comparison used A. Constrained metric MDS improved global error but preserved fewer tied ranks and left less space between the closest stars.

## Choosing the reference layout

Of 2,048 starts at spread 2.3, 229 placed a true nearest neighbor closest for every system. Among those, the fewest crossings with all 55 links visible was four. This is an empirical result for this search. The overview suppresses a few intersecting ties and [restores them on focus](README.md#rendering-the-map).

The four finalists were aligned to A by rotation or reflection and uniformly scaled to a longest span of one. B, C and D received small spacing adjustments to keep every star at least 0.03 from unrelated segments, within rounding tolerance. B moved by at most 0.0142 of the span. The saved coordinates define the reference. The optimizer supplies the starting layout.

| Overview | Seed | Smallest angle | Angles below 30° | Angles below 45° | Tied ranks /70 | Global error |
|---|---:|---:|---:|---:|---:|---:|
| A | 30 | 4.69° | 4 | 10 | 57 | .2481 |
| **B** | **686** | **22.96°** | **1** | **7** | **58** | **.2508** |
| C | 1681 | 14.63° | 5 | 10 | 57 | .2477 |
| D | 1796 | 17.44° | 6 | 9 | 56 | .2468 |

For future layouts, verify closest matches, all ties on focus, and zero visible crossings first. Among candidates with comparable distance fidelity, prefer larger angular resolution and fewer sharp angles. Angular resolution is the smallest angle between any two segments meeting at a star. Count each pair once, regardless of direction. Compare like display states. With all 55 links drawn B's minimum falls to 10.18°. These are display criteria and have no effect on quiz scores.

## Same data, different objectives

Each of 946 pairs has a mean per-dimension Jaccard distance D. Let r be its separation in the plane. A uniform choice of units has no effect on rankings or the normalized error below. The metric benchmarks minimize a sum of squared discrepancies, weighted by D⁻ᵖ. With p = 0 every pair has equal weight. Sammon mapping uses p = 1. With p = 2 we minimize squared relative errors, as in the Kamada–Kawai weighting. We retain the original Jaccard distances throughout, including between systems in different connected components. Using shortest paths on the arrow graph would change the question.

The first three iterative fits use the [SMACOF majorization method](https://www.jstatsoft.org/article/view/v031i03), a solver distinct from the choice of weighting. See [Chen & Buja on stress functions](https://www.stat.yale.edu/~lc436/papers/Chen_Buja_energy_2009.pdf) and [Gansner, Koren & North on weighted stress](https://graphviz.gitlab.io/documentation/GKN04.pdf). [Chen & Buja’s local MDS](https://www.stat.yale.edu/~lc436/papers/Chen_Buja_jasa_2009.pdf) also addresses local versus global structure, with neighborhood and repulsion choices of its own. It was not benchmarked here.

The next two fits use the soft ordinal objective from [Terada & von Luxburg, eq. 1](https://proceedings.mlr.press/v32/terada14.pdf), minimized with L-BFGS-B. Each comparison incurs the squared positive part of r(near) + 1 − r(far). Its unit margin sets scale. The all-ranks fit uses 36,563 strict comparisons of two distances measured from the same anchor. The local fit uses 2,848 comparisons of each nearest tie against each outsider. This adapts the paper’s local rule to variable-sized tie sets. Equal source distances are never ranked against each other. Local comparisons alone leave the relative positions of separated groups weakly constrained.

## Fixed layouts

The alternative methods below begin with classical scaling of D. The constrained run first fits ordinary metric MDS. The original preview A was selected after inspecting 128 seed and spread combinations. The last three rows distinguish A, the initial seed 686 fit and the selected B coordinates. These are individual layouts.

| Method | First /44 | Tied ranks /70 | Top 3 /132 | Top 5 /220 | Global error ↓ | Spacing ↑ |
|---|---:|---:|---:|---:|---:|---:|
| Classical scaling | 14 | 21 | 67 | 142 | .2072 | .0060 |
| Metric MDS | 21 | 36 | 86 | 162 | .1741 | .0169 |
| Sammon mapping | 21 | 37 | 87 | 159 | .1777 | .0276 |
| Squared relative error | 21 | 37 | 86 | 163 | .1891 | .0345 |
| Soft ordinal, all ranks | 21 | 35 | 88 | 169 | .1976 | .0043 |
| Local ordinal, nearest sets | 39 | 58 | 84 | 140 | .3322 | <.0001 |
| Constrained metric trial | 44 | 52 | 88 | 142 | .2388 | .0354 |
| Original A | 44 | 57 | 88 | 146 | .2481 | .0568 |
| B before spacing | 44 | 58 | 89 | 144 | .2502 | .0546 |
| Selected B | 44 | 58 | 90 | 142 | .2508 | .0546 |

- **First** counts systems for which the closest plotted star belongs to the true nearest set. Thirteen systems have multiple equally close matches.
- **Tied ranks** counts how many true neighbors appear among the first k plotted positions, where k is the size of that system’s nearest set. There are 70 such directed choices, including singletons. The arrows preserve all 70 regardless of placement.
- **Top 3 and 5** count plotted neighbors no farther in the taxonomy than the corresponding cutoff, accepting all source ties at that cutoff. Visual ties are ordered by the existing renderer’s stable sort. Near-coincident points make local ordinal ranks fragile.
- **Global error** is the square root of the sum of squared distance residuals divided by the sum of squared target distances, after an optimal uniform rescaling of the plot. It is the same measure for every method, even where a different objective was optimized. **Spacing** is the minimum plotted separation divided by the diameter. It is a legibility proxy. The figures do not assess label overlap.

Example: Heracliteanism has one true nearest neighbor, Classical Daoism (77.27%). Ordinary metric MDS gets this pair right. Both short-distance weighting schemes put Pure Land Buddhism (50%) closest to Heracliteanism in their fixed layouts. More weight on short distances does not enforce the right order.

## Fewer modeling choices

[Constrained scaling has a long history](https://www.cambridge.org/core/journals/psychometrika/article/abs/model-and-algorithm-for-multidimensional-scaling-with-external-constraints-on-the-distances/2DEE17BA9FFF246552FECFE0075AF2C2). The constraints here are specific to this map. The trial minimizes ordinary distance error subject to two requirements.

1. The nearest plotted member of each exact nearest set must beat every outsider by at least one distance step.
2. All stars must be at least one step apart.

One step is the smallest positive difference on this quiz’s scoring scale, 1/22. Using it for both clearances is an explicit design convention, not a theorem about the best two-dimensional layout. A minimum display margin gives the comparison meaning at finite resolution. The method does not enforce equidistance of every tie. The exact arrows remain essential.

The numerical search uses increasing exterior penalties, updating the chosen nearest representative at each stage. It rejects solutions more than 2% short of either bound before rescaling. A final uniform rescaling closes smaller gaps and both constraints are verified explicitly. This is a feasible local solution. There is no global optimality guarantee and no guarantee of feasibility for future catalogues. The penalty schedule, optimizer, tolerances and initialization can still affect which feasible layout is found. There are no third- or fifth-rank weights in this trial.

## Stability across starting positions

Same 32 pseudorandom starting configurations (seeds 1–32) for each method. The neighborhood layout uses spread 2.3. This sample includes A and predates the larger search that produced B. Its highest first-match count was achieved three times. The trial starts from metric MDS fit to each initial configuration. Medians and ranges exclude failed runs. Three local ordinal runs did not converge within the numerical protocol. Nine constrained runs failed the feasibility screen. Even the unconstrained methods can converge to different local minima.

| Method | Usable starts | First min / median / max | Median tied ranks | Median global error | Layout variation ↓ |
|---|---:|---:|---:|---:|---:|
| Metric MDS | 32 | 16 / 21 / 24 | 34.5 | .1837 | .185 |
| Sammon | 32 | 20 / 22 / 27 | 37 | .1871 | .174 |
| Squared relative error | 32 | 19 / 21 / 26 | 38 | .2002 | .203 |
| Soft ordinal, all ranks | 32 | 16 / 21 / 21 | 35 | .1976 | .116 |
| Local ordinal, nearest sets | 29 | 31 / 39 / 42 | 59 | .4515 | .526 |
| Constrained metric trial | 23 | 44 / 44 / 44 | 54 | .2420 | .230 |
| Current objective | 32 | 38 / 42.5 / 44 | 55 | .2556 | .234 |

Layout variation compares each pair of usable runs by the Euclidean distance between their 946-entry vectors of plotted pair lengths, each normalized to unit length. The table gives the root mean square of these differences. Rotations, translations, reflections and uniform changes of scale therefore contribute zero. This is an initialization sensitivity test on one catalogue. It does not evaluate classification uncertainty or prove that any method dominates on new data.

## Reproduce

From this directory, run

```sh
node projection-benchmark.js
node projection-benchmark.js --json
python3.10 ordinal-benchmark.py
node --test map.test.js projection-benchmark.test.js focus/test.js test.js register.test.js ../classification/test.js
```

The Python trials used NumPy 2.2.6 and SciPy 1.14.1. Node v20.12.2 ran the baseline measures. No changes to browser dependencies. The independently checked ordinary metric fit using scikit-learn 1.7.2 SMACOF gave raw stress 2159.57620 in the layout solver’s 16-unit scaling and the same 21 first matches. The numerical tests cover an exactly planar example, weighted losses, and invariance of the stability metric. The Python trials check gradients numerically.
