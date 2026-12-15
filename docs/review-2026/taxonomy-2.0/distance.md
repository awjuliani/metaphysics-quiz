# Hamming or Jaccard for each T3 question?

[Saved T3 draft](t3.md) · [Examples](t3-interpretations.md) · [T2 judgments](review/register.md#first-reading-distances) · [Current scorer](../../../js/distance-calc.js)

**Exploration only.** The working preferences below concern philosophical resemblance between T3 answers. They are separate from the three reviewers’ observations about T2. No scores have changed.

## One scale, two rules

Keep the same four coordinates. They indicate which of the two poles are affirmed.

```text
                Both (1,1)
                 /      \
          A (1,0)        B (0,1)
                 \      /
               Neither (0,0)
```

**H** is normalized Hamming distance, the number of coordinates that differ divided by two. **J** is ordinary Jaccard distance, the fraction of poles affirmed by at least one answer on which the answers disagree. Two empty sets match at zero. See the [Boolean Jaccard definition](https://docs.scipy.org/doc/scipy/reference/generated/scipy.spatial.distance.jaccard.html). Neither is a substantive position. An omitted answer or refusal of the premise is outside this comparison.

| Answers | H | J |
|---|---:|---:|
| Identical | 0 | 0 |
| A and B | 1 | 1 |
| A and Both | 0.5 | 0.5 |
| B and Both | 0.5 | 0.5 |
| Both and Neither | 1 | 1 |
| A and Neither | 0.5 | 1 |
| B and Neither | 0.5 | 1 |

For a complete ten-question profile take the **mean of the ten distances**. Similarity is `100 × (1 − mean distance)`. Switching one affected comparison from H to J reduces that similarity by five percentage points. The scale change alone preserves rankings. A single Jaccard calculation across all 20 bits would give questions different weights.

## Evidence from T2

The reviewers rated pairs near, far, same or unclear before seeing the intended distances. They did not vote on H versus J. For each dimension there are six relevant observations, one for each pole against Neither from each of three reviewers. Count near as a match for H and far as a match for J. Retain unclear separately. No one selected same. The last columns also include the other four comparisons per reviewer on which both metrics agree.

| Subject | Near / H | Far / J | Unclear | Full H matches / 18 | Full J matches / 18 |
|---|---:|---:|---:|---:|---:|
| Ontology | 0 | 6 | 0 | 12 | 18 |
| Unity | 1 | 4 | 1 | 13 | 16 |
| Structure | 1 | 4 | 1 | 13 | 16 |
| Manifestation | 2 | 3 | 1 | 14 | 15 |
| Dynamics | 4 | 2 | 0 | 16 | 14 |
| Modality | 1 | 5 | 0 | 13 | 17 |
| Purpose | 0 | 6 | 0 | 12 | 18 |
| Divinity | 0 | 6 | 0 | 12 | 18 |
| Character | 1 | 2 | 3 | 12 | 13 |
| Value | 2 | 4 | 0 | 13 | 15 |
| **Total** | **12** | **42** | **6** | **130** | **160** |

J fits more observations in nine rows. H wins Dynamics. But **the three least decisive rows are exactly the three revised in T3**. For Manifestation, Dynamics and Character, two reviewers each supplied no net preference within the question (equal near and far counts or two unclear judgments). Only one reviewer in each case supplied the margin. No T3 rerating has been collected. The totals describe these models' impressions and are not estimates of human agreement.

## My assessment of T3

I favor H where the common exclusion is central to the question and merits partial credit. I favor J where one answer affirms a basis or category that Neither sets aside entirely. Tied means there is no clear philosophical winner across both comparisons. A tie is not a proposed third scoring rule.

1. **Ontology — J.** Matter and Neither agree that mind is not fundamental. One locates the basis in the physical and the other goes deeper than that whole divide. The same argument holds for Mind. The positive account of the basis is what the question asks about. Both metrics still put a dual-aspect view and a neutral basis at maximum distance if classified as Both and Neither.
2. **Unity — J.** One and Many each take counting seriously. Neither denies that either count applies. One and Neither can sound similar when dismissing boundaries, but One still affirms a genuine single whole. J captures that difference more clearly.
3. **Structure — J.** If objects are basic and links derivative, there is partial agreement with Neither about links. But the reverse case works the same way. For a question about what comes first, the absence of either proposed basis is the more important difference. This judgment is weaker if all three readings are versions of the same process theory.
4. **Manifestation — tied.** World and Neither can agree that no deeper final source exists. Ground and Neither can agree that the world cannot stand on its own. H respects those common conclusions. J captures a different contrast. World locates a stopping point in nature, Ground in a deeper basis, and Neither denies any stopping point. Test whether a reader treats a shared denial of a deeper final source or a shared denial of the world’s self-sufficiency as the decisive feature.
5. **Dynamics — tied.** Being and Neither both deny fundamental change, which favors H. But the distinction between a world of pure change and a reality outside temporal description feels much larger, favoring J on the other side. All three initial readers marked Being–Neither near. Two marked Becoming–Neither far. T3 removed the phrase about appearances that previously made the first pair sound alike.
6. **Modality — J.** Necessity and Contingency make claims about real alternatives. Neither treats must and could as contributions of the description. That is a difference about what the question concerns, even where the parties describe exactly the same actual history. Keep a definite conventionalist position separate from uncertainty.
7. **Purpose — J.** Design and Intrinsic nature disagree about the source of ends, but both say nature has ends. Neither denies that there are any. For a goal-free account, rejecting a designer is insufficient reason to award half similarity with an account affirming intrinsic purposes.
8. **Divinity — J.** Within and Neither both exclude transcendence. Beyond and Neither both exclude immanence. In each case, one position affirms the very divine presence the other denies. The question is about the divine. A shared exclusion of one location is weak evidence of resemblance here.
9. **Character — tied.** Impersonal and Neither may both reject an intending ultimate subject. That makes H plausible for that pair. Personal and Neither have less obvious common ground. If Neither positively transcends the distinction, J is plausible on both sides. The change to intention and plural agency in T3 warrants fresh judgments, especially about awareness incapable of choice.
10. **Value — H.** On T3’s reading, Good denies intrinsic badness, Bad denies intrinsic goodness, and a neutral account denies each. Neutrality therefore shares a substantive value judgment with each pole. J makes neutrality as far from intrinsic goodness as intrinsic badness is. I favor H here even though two reviewers rated both edges far and one rated both near. This depends on reading neutrality as a claim about value rather than a refusal of value language.

## Consequences and open tests

J for six, H for one and three ties is a hypothesis. Do not infer that a mixed rule is more accurate than a uniform rule. Compare both uniform baselines first. For the ties, re-ask about each pole separately using exactly the same examples for everyone. Ask whether the common exclusion deserves half credit and whether the disagreement resembles a complete opposition.

For an equally likely random counterpart, H averages 0.5 from every answer. Under J the averages are 0.5 from Both, 0.625 from either pole and 0.75 from Neither. A global rescaling does not remove that asymmetry. Never infer a real frequency of first-place finishes from those averages.

**A mathematical limit.** Holding the two diagonals at 1 and the two edges touching Both at 0.5, there is no way to increase either remaining edge and keep the average distance from every corner equal under the uniform baseline. Both already has row sum 2. A has row sum 1.5 plus its distance to Neither. Matching Both forces that distance to be 0.5, and the same argument applies to B. This is a property of each question, independent of how other questions are scored.

## Drawing the same square

The four binary coordinates work with either metric. Even under H, the diagonal-to-side ratio is 2, whereas ordinary Euclidean lengths give √2. J also gives opposite sides different costs. No norm applied to differences of the same square coordinates can do that because opposite sides have the same displacement up to sign.

No Euclidean placement in any number of dimensions can reproduce J exactly. A and B are 1 apart and each is 0.5 from Both, forcing Both to be their midpoint. Neither is 1 from each endpoint, so its distance to that midpoint would be √3/2 instead of 1.

A weighted graph works. Draw the two sides touching Both with cost 0.5 and the two touching Neither with cost 1. Include the Both–Neither diagonal at 1. Without it the shortest path would cost 1.5. The other diagonal is optional because A → Both → B costs 1.
