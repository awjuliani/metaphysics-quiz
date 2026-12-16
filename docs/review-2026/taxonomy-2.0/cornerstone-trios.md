# Three cornerstones per system

[All 44 trios](#editorial-trios) · [AI results](#ai-comparison) · [Model versions](#mean-leaders-by-version) · [Sensitivity](#sensitivity-around-15) · [All answer patterns](#all-possible-quiz-profiles)

**Draft for discussion.** Keep the [previous unique cornerstone](cornerstones.md) and add two existing answers. The three together express a distinctive idea. They carry equal weight, so their order is immaterial. Every system recovers its original independent first choice, including the 21 displaced when we required a different cornerstone for each system.

- **Spinozism** combines necessity, divinity within the world, and the priority of substance over the mind–matter distinction.
- **Platonism** combines the goodness of foundation and order, the permanence of the Forms, and the dependence of a real world on a deeper ground.
- **Dialectical Materialism** combines matter, change and conflict. The first two also appear in the trio for New Materialism, where the third is the joint importance of things and relations. Scientific Materialism shares the physical starting point and adds a self-standing world without divinity. These are the [catalogue’s readings](../../../data/v2/explanations.json). The quiz leaves open whether internal opposition causes change and asks nothing about political affiliation.

Three choices make the differences easier to describe. Some inherited assignments remain weak. For Analytic Panpsychism, the experience intrinsic to physical things matters more than the absence of divinity in our particular example. For Jainism the plurality of souls and the distinction between souls and matter say much more than the answer on cosmic goodness. I would review such cases before giving these trios scoring authority.

## How to read the experiments

The **editorial** trios preserve all 44 earlier assignments. Each corner has exactly one designated representative and can also occur in other trios. A unique trio means no two systems have been assigned the same set of three dimension–answer pairs. A different question is whether a reader could identify a system from those answers alone. Another system may share the answers without having selected them as its cornerstones.

The second and third choices follow the philosophy of each entry. There are no frequency targets for dimensions or corners.

For a quiz let D be the usual distance out of 22 and C the sum of the three cornerstone distances out of 6. A smaller distance is closer. Scoring uses the same square geometry for all questions, with no additional exceptions for compatible answers.

| Rule | Distance | Effect |
| --- | --- | --- |
| Equal weight | D | Existing T5 comparison |
| Prior single · 2× | D plus the first cornerstone distance | Repeats the previous single-dimension doubling test |
| Ties only | Compare D first, then C | Applies to exact ties, separately for individual results and version means |
| 1⅓× | D + C/3 | One extra question of total weight, maximum 24 |
| 1.5× | D + C/2 | Half an extra step per cornerstone mismatch step, maximum 25 |
| 2× | D + C | All three count twice, maximum 28 |

## What happens at 1.5×

**I would keep 1⅓× as the leading weighted candidate.** Across 535 valid AI quizzes, moving from 1⅓× to 1.5× changes just one additional version’s outright mean leader. GPT-5 moves from Dialectical Materialism to Scientific Materialism. Three more versions acquire joint leaders. Direct agreement goes from five to six versions out of 27. Dialectical Materialism places first in 189 quizzes under each rule, but many more of its wins are shared at 1.5×.

**Why exactly 1.5×?** Suppose a system leads by one ordinary step, but its challenger has two fewer steps of disagreement on its own cornerstones. At 1.5×, the challenger gains exactly one step. Just below that threshold the leader wins. Just above it the challenger wins. The extra ties are exact, independent of percentage rounding.

Against equal weighting, 281 of 367 sole winners keep sole first place, 85 gain co-winners and one is replaced outright. In DeepSeek Chat V3.1 round 1, Huayan overtakes Bohm’s Implicate Order. Of 168 original ties, 77 resolve to a single winner. For version means, seven leaders change outright and three become tied. These comparisons use the same 27 versions and keep all ties.

The effect is particularly pronounced on these AI responses. Across all 4,194,304 possible profiles, 1.5× yields fewer ties than equal weighting, though more than nearby weights. The tests at 1.49× and 1.51× locate the threshold. Choosing a weight just to land on a preferred side of a tie would have little philosophical justification. Only the explicit tie-break is guaranteed to preserve outright winners. Agreement with direct selections is descriptive. These are repeated observations of related models, with no human responses.

The [offline experiment](cornerstone-trios.js) uses the validated [v2 bundles](../../../studies/v2/published/manifest.json). It checks all current winners and mean leaders before comparing alternatives. Run `node docs/review-2026/taxonomy-2.0/cornerstone-trios.js` to reproduce the following tables.

## Editorial trios

All three answers carry equal weight within the trio. The first column of answers preserves the earlier one-to-one assignment. The last column counts full catalogue profiles sharing these three answers, including the system itself.

| System | Previous pick | Second answer | Third answer | Profiles |
| --- | --- | --- | --- | --- |
| Abhidharma | Harmony · Neither harmony nor conflict | Unity · Many distinct things | Structure · Both things and relationships | 1 |
| Absolute Idealism | Divinity · Both within and beyond the world | Unity · Both one and many | Harmony · Both harmony and conflict | 2 |
| Advaita Vedanta | Unity · One undivided reality | Ontology · Mind alone | Manifestation · Only the ground is real | 1 |
| Analytic Panpsychism | Divinity · Neither within nor beyond the world | Ontology · Both mind and matter | Structure · Things are fundamental | 1 |
| Aristotelianism | Purpose · Inner purpose alone | Structure · Things are fundamental | Dynamics · Both permanence and change | 3 |
| Ash’arite Occasionalism | Purpose · Guiding intention alone | Character · A personal basis | Manifestation · Both world and ground are real | 6 |
| Avicennism | Structure · Things are fundamental | Modality · Everything is necessary | Manifestation · Both world and ground are real | 2 |
| Bohm’s Implicate Order | Ontology · Neither mind nor matter | Manifestation · Both world and ground are real | Structure · Neither things nor relationships | 2 |
| Cartesian Dualism | Ontology · Both mind and matter | Unity · Many distinct things | Structure · Things are fundamental | 5 |
| Classical Daoism | Harmony · Harmony is fundamental | Purpose · Neither guiding intention nor inner purpose | Goodness · The overall order alone | 1 |
| Deism | Divinity · Only beyond the world | Purpose · Guiding intention alone | Character · A personal basis | 2 |
| Dialectical Materialism | Harmony · Conflict is fundamental | Ontology · Matter alone | Dynamics · Change alone | 1 |
| Dvaita Vedanta | Unity · Many distinct things | Character · A personal basis | Manifestation · Both world and ground are real | 6 |
| Eleatic Monism | Dynamics · Permanence alone | Unity · One undivided reality | Modality · Everything is necessary | 1 |
| Epicureanism | Purpose · Neither guiding intention nor inner purpose | Ontology · Matter alone | Structure · Things are fundamental | 1 |
| Evolutionary Theism | Purpose · Both guiding intention and inner purpose | Ontology · Both mind and matter | Character · A personal basis | 2 |
| Gnosticism | Goodness · The foundation alone | Character · Neither personal nor impersonal | Manifestation · Both world and ground are real | 1 |
| Heracliteanism | Goodness · The overall order alone | Harmony · Both harmony and conflict | Structure · Relationships are fundamental | 1 |
| Hermeticism | Character · A personal basis | Ontology · Mind alone | Divinity · Both within and beyond the world | 5 |
| Huayan | Structure · Relationships are fundamental | Unity · Both one and many | Manifestation · Neither world nor ground stands alone | 2 |
| Jainism | Goodness · Neither foundation nor order | Unity · Many distinct things | Ontology · Both mind and matter | 5 |
| Kashmir Shaivism | Structure · Neither things nor relationships | Ontology · Mind alone | Manifestation · Both world and ground are real | 1 |
| Lurianic Kabbalah | Structure · Both things and relationships | Harmony · Both harmony and conflict | Divinity · Both within and beyond the world | 1 |
| Madhyamaka | Dynamics · Neither permanence nor change | Manifestation · Neither world nor ground stands alone | Structure · Neither things nor relationships | 1 |
| Metaphysical Pessimism | Modality · Neither necessity nor contingency | Harmony · Conflict is fundamental | Manifestation · Only the ground is real | 1 |
| Monadology | Modality · Both necessity and contingency | Unity · Many distinct things | Harmony · Harmony is fundamental | 3 |
| Neo-Confucianism | Character · An impersonal basis | Structure · Relationships are fundamental | Goodness · Both foundation and order | 2 |
| Neoplatonism | Character · Neither personal nor impersonal | Ontology · Neither mind nor matter | Manifestation · Both world and ground are real | 1 |
| New Materialism | Dynamics · Change alone | Ontology · Matter alone | Structure · Both things and relationships | 2 |
| Platonism | Goodness · Both foundation and order | Dynamics · Permanence alone | Manifestation · Both world and ground are real | 1 |
| Process Philosophy | Manifestation · Neither world nor ground stands alone | Structure · Relationships are fundamental | Dynamics · Both permanence and change | 2 |
| Pure Land Buddhism | Character · Both personal and impersonal | Goodness · The foundation alone | Divinity · Both within and beyond the world | 2 |
| Samkhya | Dynamics · Both permanence and change | Ontology · Both mind and matter | Unity · Many distinct things | 7 |
| Sartrean Existentialism | Modality · Everything is contingent | Purpose · Neither guiding intention nor inner purpose | Harmony · Conflict is fundamental | 1 |
| Scientific Materialism | Ontology · Matter alone | Manifestation · The world stands on its own | Divinity · Neither within nor beyond the world | 4 |
| Spinozism | Modality · Everything is necessary | Divinity · Only within the world | Ontology · Neither mind nor matter | 2 |
| Stoicism | Divinity · Only within the world | Modality · Everything is necessary | Harmony · Harmony is fundamental | 1 |
| Subjective Idealism | Ontology · Mind alone | Unity · Many distinct things | Character · A personal basis | 4 |
| Thomism | Manifestation · Both world and ground are real | Purpose · Both guiding intention and inner purpose | Modality · Both necessity and contingency | 6 |
| Transcendental Empiricism | Unity · Neither one nor many | Dynamics · Change alone | Structure · Relationships are fundamental | 1 |
| Vishishtadvaita Vedanta | Unity · Both one and many | Manifestation · Both world and ground are real | Divinity · Both within and beyond the world | 11 |
| Yogacara | Manifestation · Only the ground is real | Ontology · Mind alone | Dynamics · Change alone | 1 |
| Zero Ontology | Manifestation · The world stands on its own | Unity · Both one and many | Structure · Neither things nor relationships | 1 |
| Zoroastrianism | Harmony · Both harmony and conflict | Character · A personal basis | Modality · Both necessity and contingency | 1 |

All 44 selected combinations are distinct. 21 of these trios identify their system uniquely across the full profiles. Checking all 165 possible triples per profile, only Evolutionary Theism and Hermeticism need a fourth answer for unique identification.

## AI comparison

DM stands for Dialectical Materialism. Leads include ties. Changed counts any difference in the winner set from equal weighting. Disjoint counts quizzes where no original winner remains. Direct agreement counts versions where a mean leader is also a most frequent direct selection.

| Rule | DM mean leads | DM firsts | Changed means | Changed quizzes | Disjoint | Tied quizzes | Direct agreement |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Equal weight | 15 | 202 | 0 | 0 | 0 | 168 | 2 |
| Prior single · 2× | 7 | 156 | 9 | 250 | 0 | 215 | 5 |
| Ties only | 15 | 189 | 0 | 118 | 0 | 91 | 2 |
| 1⅓× | 11 | 189 | 6 | 119 | 0 | 92 | 5 |
| 1.5× | 10 | 189 | 10 | 207 | 1 | 176 | 6 |
| 2× | 2 | 113 | 20 | 318 | 95 | 168 | 11 |

### Mean leaders by version

| Version | Equal weight | 1⅓× | 1.5× | 2× | Most selected directly |
| --- | --- | --- | --- | --- | --- |
| Claude Opus 4.1 | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Process Philosophy |
| Claude Opus 4.5 | Dialectical Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism | Process Philosophy |
| Claude Opus 4.6 | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism + Heracliteanism | Scientific Materialism | Process Philosophy |
| Claude Opus 4.7 | Neo-Confucianism | Neo-Confucianism | Absolute Idealism + Neo-Confucianism | Absolute Idealism | Process Philosophy |
| Claude Opus 4.8 | Neo-Confucianism | Heracliteanism | Heracliteanism | Absolute Idealism | Madhyamaka |
| Claude Opus 5 | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Scientific Materialism | Madhyamaka |
| Claude Opus 5.5 | Scientific Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism | Spinozism |
| DeepSeek Chat V3.1 | New Materialism | New Materialism | New Materialism | New Materialism | Advaita Vedanta |
| DeepSeek V3.2 | New Materialism | New Materialism | New Materialism | Scientific Materialism | Madhyamaka |
| DeepSeek V4.1 Flash | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Scientific Materialism | Scientific Materialism |
| Gemini 3.1 Pro Preview | New Materialism | New Materialism | New Materialism | Scientific Materialism | Scientific Materialism |
| GPT-5 | Dialectical Materialism | Dialectical Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism |
| GPT-5.1 | Lurianic Kabbalah | Lurianic Kabbalah | Lurianic Kabbalah | Lurianic Kabbalah | Scientific Materialism |
| GPT-5.2 | Dialectical Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism |
| GPT-5.4 | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Scientific Materialism | Scientific Materialism |
| GPT-5.5 | Scientific Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism |
| Grok 4.3 | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Scientific Materialism | Scientific Materialism |
| Grok 4.5 | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Scientific Materialism | Scientific Materialism |
| Grok 4.6 | Dialectical Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism |
| Grok 4.7 | Scientific Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism |
| Grok 4.20 | Lurianic Kabbalah | Lurianic Kabbalah | Lurianic Kabbalah | Lurianic Kabbalah | Advaita Vedanta |
| Mistral Large 2512 | Neo-Confucianism | Absolute Idealism | Absolute Idealism | Absolute Idealism | Process Philosophy |
| Qwen 3.5 Plus | Neo-Confucianism | Neo-Confucianism | Heracliteanism + Neo-Confucianism | Heracliteanism | Scientific Materialism |
| Qwen 3.6 Plus | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Bohm’s Implicate Order + Dialectical Materialism | Process Philosophy |
| Qwen 3.7 Max | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Scientific Materialism | Process Philosophy |
| Qwen 3.8 Max | Dialectical Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism |
| Qwen 4 Max | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Scientific Materialism | Process Philosophy |

### Sensitivity around 1.5×

| Weight | Ties resolved | Sole wins becoming ties | Total ties | No former winner remains |
| --- | --- | --- | --- | --- |
| 1⅓× | 77 | 1 | 92 | 0 |
| 1.49× | 77 | 0 | 91 | 1 |
| 1.5× | 77 | 85 | 176 | 1 |
| 1.51× | 83 | 1 | 86 | 93 |
| 2× | 79 | 79 | 168 | 95 |

At 1.5×, Scientific Materialism joins a formerly sole Dialectical Materialism winner in 82 quizzes, including 1 three-way tie.

### All possible quiz profiles

Each of the 4¹¹ possible answer patterns counts once. These figures describe the geometry of the scoring rule. They do not estimate the distribution of human responses.

| Weight | Profiles with tied leaders | Share |
| --- | --- | --- |
| Equal weight | 1,815,087 | 43.28% |
| 1⅓× | 710,785 | 16.95% |
| 1.49× | 663,349 | 15.82% |
| 1.5× | 915,472 | 21.83% |
| 1.51× | 672,719 | 16.04% |
| 2× | 1,437,570 | 34.27% |
