# v1.9C · Five approved classification changes

[Approved placements](../../../data/placements-v1.9.json) · [Full vote register and impact simulations](comparison.md) · [Editorial scope](editorial.md)

Run `npm run dev` for the [catalogue](http://127.0.0.1:8765/explore.html), [quiz](http://127.0.0.1:8765/quiz.html) and [map](http://127.0.0.1:8765/map.html). These pages use the approved profiles. The [v1.9 release notes](../release-1.9.0.md) cover versioning, AI comparisons and the separate local community preview.

## Inclusion rule

All three reviewers independently picked the same alternative, and at least one marked it a clear fit. A partial vote means the closest choice still adds or omits an important claim. Six alternatives met that threshold. After reviewing the wording and evidence, the project owner accepted five and retained the current Huayan placement. The answers, expanded wording, option codes, weights and distance function are unchanged. All 40 profiles remain distinct across 780 pairs. The comparison script checks the selected fields against the three local reports.

## Approved changes

**Evolutionary Theism · Character · Archetypal → Personal**
Three clear fits. The previous answer captures the regularity of evolution and treats its agency as person-like. On the specific Teilhard reading, Omega can be loved and entered into relationship with. This goes further than a system behaving as though it has intentions. The catalogue adopts Personal. [Del Rossi on Teilhard’s credo and Omega](https://www.mdpi.com/2077-1444/12/9/728)

**New Materialism · Divinity · Immanent → Naturalist**
Three clear fits. Immanent makes intuitive sense when vitality is intrinsic to matter. The quiz also treats that vitality as divine. Bennett explicitly distinguishes her proposal from divine infusion. Naturalist applies to Bennett’s account here. [Bennett, Vibrant Matter, preface](https://www.paradigmtrilogy.com/assets/documents/issue-02/jane-banette--vibrant-matter.pdf#page=11)

**Absolute Idealism · Dynamics · Flowing → Rhythmic**
Claude and Gemini rated this a clear fit. Codex rated it partial. Flowing captures the importance of becoming. Rhythmic also expresses the intelligible order sustained through change. The change assumes a logical reading of development. Hegel’s argument need not imply physical cycles or perpetual temporal motion. [Hegel, Phenomenology, preface §47](https://www.marxists.org/reference/archive/hegel/works/ph/phprefac.htm)

**Kashmir Shaivism · Axiology · Amoral → Benevolent**
Claude and Gemini rated this a clear fit. Codex rated it partial. Amoral could capture the sense that ultimate reality transcends ordinary moral contrasts, but its wording also makes all value a human projection onto a neutral reality. Intrinsic bliss and grace support Benevolent as the closest available answer. This decision uses the positive character of reality as the criterion. It leaves open whether reality guarantees moral order or flourishing. [Kṣemarāja, sūtras 16–17 and 20](https://vishvasa.github.io/AgamaH_shaivaH/sampradAyaH/kaulaH_shAktaH/sampradAyaH/pUrvAmnAyaH_trikam/tattvam/praty-abhijnA/xema-rAja-mUlam/pratyabhijJNA-hRdayam/srotaH/leidecker/)

**Deism · Dynamics · Eternal → Rhythmic**
Only Claude rated this a clear fit. Eternal fits an unchanging creator. For the created universe, stable laws governing real motions make Rhythmic a better answer. The revised entry follows Paine on this point. The tradition as a whole makes no single commitment to a cosmic rhythm. [Paine, The Age of Reason, Part I, chapters IX and XI](https://www.gutenberg.org/cache/epub/3743/pg3743-images.html)

## Retained after review

**Huayan · Topology · Emanationism**

The three reviewers preferred Indeterminate, with only Claude rating it a clear fit. Mutual interpenetration supports the concise answer about transcending the distinction between one and many. The expanded answer introduces a prior state of pure potentiality. Fazang’s One Mind account gives a basis for retaining the source language in Emanationism, while mutual inclusion makes the “both” corner a better fit than “neither” for this reading. For 2.x, revisit whether affirming both unity and multiplicity should require hierarchical emanation. [Huayan Buddhism, §§4.2–4.3](https://plato.stanford.edu/entries/buddhism-huayan/)

## Scoring consequences

- Each of the five substitutions moves one step, changing the affected system’s similarity by 6.25 percentage points for a given answer profile. Huayan’s scores are unchanged.
- Across the 65,536 equally weighted answer combinations, 15,002 closest sets differ (22.9%). Every combination retains at least one original leader. Tied combinations decline from 29,926 to 29,589. These counts describe the scoring system and do not estimate visitor behavior.
- The nearest neighbors of 19 systems change. [Huayan](http://127.0.0.1:8765/map.html?system=huayan) retains its three-way tie among Advaita Vedanta, Neoplatonism and Yogacara. Map coordinates use seed 7 and spacing parameter 2.3. Every point’s closest plotted neighbor is a true nearest neighbor.
- A hypothetical replay of the 380 revised AI runs leaves 326 closest sets unchanged. In 31 runs the tie gains members, and in 23 it loses members. No model was rerun and no direct selection was changed.

## Unchanged

Epicureanism stays Immanent. Making it Naturalist would duplicate Scientific Materialism. The eleven other unanimous alternatives with only partial votes remain in the [proposal register](comparison.md#all-proposed-alternatives). No two-vote change is active.
