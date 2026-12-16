# Cornerstone review · voting register

[Interpretation and recommendations](findings.md) · [All votes](#individual-ballots) · [Draft comparison](#draft-comparison) · [Scoring](#scoring) · [Illustrative-trio table](#illustrative-trios)

Generated with `node compare.js` after validating all three local responses. The catalogue fixes one answer per system and dimension. Numbers in parentheses count top-three selections. Fourth choices receive no votes.

| Reviewer | Reported model | Systems | Votes | Weak third | Close fourth |
| --- | --- | --- | --- | --- | --- |
| Codex | GPT-6 (Codex) | 44 | 132 | 1 | 42 |
| Claude | Claude Fable 5.2 (claude-fable-5-2) | 44 | 132 | 3 | 44 |
| Gemini | Gemini 4 Neon | 44 | 132 | 0 | 43 |

## Agreement

29 unanimous first choices. 15 two-vote first choices. 12 identical sets. 5 identical orders.

Identical order · Dialectical Materialism, Dvaita Vedanta, Madhyamaka, Scientific Materialism, Subjective Idealism.

Identical set · Advaita Vedanta, Analytic Panpsychism, Ash’arite Occasionalism, Bohm’s Implicate Order, Cartesian Dualism, Classical Daoism, Dialectical Materialism, Dvaita Vedanta, Gnosticism, Madhyamaka, Scientific Materialism, Subjective Idealism.

| Pair | Shared slots / 132 | Mean shared / 3 | Expected if shuffled | Same first | Same trio |
| --- | --- | --- | --- | --- | --- |
| Codex / Claude | 105 | 2.386 | 1.017 | 34 | 21 |
| Codex / Gemini | 98 | 2.227 | 0.987 | 32 | 16 |
| Claude / Gemini | 104 | 2.364 | 1.008 | 36 | 19 |

Average overlap 2.326 per pair. Uniform random expectation 0.818. Shuffling whole ballots across systems while preserving each reviewer’s dimension frequencies gives 1.004. These are descriptive benchmarks.

| Number | Systems with this many unanimous choices | Systems with this many majority choices |
| --- | --- | --- |
| 0 | 1 | 0 |
| 1 | 10 | 0 |
| 2 | 21 | 4 |
| 3 | 12 | 37 |
| 4 | 0 | 3 |

| Dimension | Votes | Majority first | 3 votes | 2 votes | 1 vote | 0 votes |
| --- | --- | --- | --- | --- | --- | --- |
| Ontology | 58 | 14 | 17 | 2 | 3 | 22 |
| Unity | 56 | 6 | 11 | 9 | 5 | 19 |
| Structure | 33 | 3 | 8 | 2 | 5 | 29 |
| Manifestation | 76 | 9 | 20 | 6 | 4 | 14 |
| Dynamics | 29 | 1 | 4 | 5 | 7 | 28 |
| Modality | 20 | 0 | 4 | 2 | 4 | 34 |
| Purpose | 27 | 2 | 4 | 5 | 5 | 30 |
| Divinity | 27 | 4 | 6 | 2 | 5 | 31 |
| Character | 32 | 2 | 6 | 4 | 6 | 28 |
| Goodness | 16 | 1 | 2 | 4 | 2 | 36 |
| Harmony | 22 | 2 | 6 | 2 | 0 | 36 |

## Weak fits

Removing selections outside each reviewer’s centralCount leaves 44 of 44 majority sets unchanged.

| System | Reviewer | Flagged choice | Concern |
| --- | --- | --- | --- |
| Avicennism | Claude | Character | After dependence and necessity, remaining answers describe general theistic features rather than what the argument turns on. |
| New Materialism | Claude | Character | No answer captures matter’s own vitality, so the third choice only approximates distributed agency. |
| Zero Ontology | Codex | Structure | The total could still balance if objects within individual histories had more than perspectival status. |
| Zero Ontology | Claude | Unity | The zero-information claim itself has no matching answer, and the third choice only describes its setting. |

## Individual ballots

On = Ontology · Un = Unity · St = Structure · Ma = Manifestation · Dy = Dynamics · Mo = Modality · Pu = Purpose · Di = Divinity · Ch = Character · Go = Goodness · Ha = Harmony. The optional fourth appears after the slash. The first three positions are ranked. The last column gives each majority pick with its vote count.

| System | Codex | Claude | Gemini | First by majority | All with at least two votes |
| --- | --- | --- | --- | --- | --- |
| Abhidharma | Dy › Un › St / Ma | Un › Dy › Ma / Ch | Un › Ma › St / Dy | Unity (2) | Unity · Many distinct things (3) / Dynamics · Both permanence and change (2) / Manifestation · Neither world nor ground stands alone (2) / Structure · Both things and relationships (2) |
| Absolute Idealism | On › Ha › Un / St | On › Ha › Pu / St | On › Ha › St / Pu | Ontology (3) | Ontology · Mind alone (3) / Harmony · Both harmony and conflict (3) |
| Advaita Vedanta | Un › On › Ma / Dy | Un › Ma › On / Dy | Un › On › Ma / Dy | Unity (3) | Unity · One undivided reality (3) / Ontology · Mind alone (3) / Manifestation · Only the ground is real (3) |
| Analytic Panpsychism | On › St › Un | On › Un › St / Ma | On › St › Un / Ma | Ontology (3) | Ontology · Both mind and matter (3) / Structure · Things are fundamental (3) / Unity · Many distinct things (3) |
| Aristotelianism | Pu › St › Dy / Ma | Pu › St › Ma / Ch | Pu › St › Dy / Ma | Purpose (3) | Purpose · Inner purpose alone (3) / Structure · Things are fundamental (3) / Dynamics · Both permanence and change (2) |
| Ash’arite Occasionalism | Ma › Ch › Mo / St | Ch › Ma › Mo / Pu | Ch › Mo › Ma / Pu | Character (2) | Character · A personal basis (3) / Manifestation · Both world and ground are real (3) / Modality · Both necessity and contingency (3) |
| Avicennism | Ma › Mo › Un / On | Ma › Mo › Ch / Di | Ma › Mo › Di / On | Manifestation (3) | Manifestation · Both world and ground are real (3) / Modality · Everything is necessary (3) |
| Bohm’s Implicate Order | Ma › Un › On / Dy | Ma › Un › On / Dy | Ma › On › Un / Dy | Manifestation (3) | Manifestation · Both world and ground are real (3) / Unity · Both one and many (3) / Ontology · Neither mind nor matter (3) |
| Cartesian Dualism | On › St › Ma / Un | On › Ma › St / Go | On › St › Ma / Un | Ontology (3) | Ontology · Both mind and matter (3) / Structure · Things are fundamental (3) / Manifestation · Both world and ground are real (3) |
| Classical Daoism | Ma › Ha › Ch / Dy | Ma › Ch › Ha / Pu | Ma › Ch › Ha / Pu | Manifestation (3) | Manifestation · Both world and ground are real (3) / Character · An impersonal basis (3) / Harmony · Harmony is fundamental (3) |
| Deism | Ch › Ma › Pu / Di | Di › Ch › Pu / Ma | Di › Ma › Ch / Pu | Divinity (2) | Character · A personal basis (3) / Divinity · Only beyond the world (2) / Manifestation · Both world and ground are real (2) / Purpose · Guiding intention alone (2) |
| Dialectical Materialism | On › Ha › Dy | On › Ha › Dy / Ma | On › Ha › Dy | Ontology (3) | Ontology · Matter alone (3) / Harmony · Conflict is fundamental (3) / Dynamics · Change alone (3) |
| Dvaita Vedanta | Un › Ma › Ch / St | Un › Ma › Ch / St | Un › Ma › Ch / On | Unity (3) | Unity · Many distinct things (3) / Manifestation · Both world and ground are real (3) / Character · A personal basis (3) |
| Eleatic Monism | Un › Dy › Mo / Ma | Un › Dy › Ma / Mo | Un › Dy › Ma / Mo | Unity (3) | Unity · One undivided reality (3) / Dynamics · Permanence alone (3) / Manifestation · Only the ground is real (2) |
| Epicureanism | On › Dy › St / Pu | On › Pu › Un / Mo | On › Pu › St / Un | Ontology (3) | Ontology · Matter alone (3) / Purpose · Neither guiding intention nor inner purpose (2) / Structure · Things are fundamental (2) |
| Evolutionary Theism | Pu › Un › Ch / On | Pu › Ch › Un / On | Pu › On › Di / Ch | Purpose (3) | Purpose · Both guiding intention and inner purpose (3) / Unity · Both one and many (2) / Character · A personal basis (2) |
| Gnosticism | Di › Go › Ma / Dy | Go › Di › Ma / Pu | Go › Di › Ma / On | Goodness (2) | Goodness · The foundation alone (3) / Divinity · Both within and beyond the world (3) / Manifestation · Both world and ground are real (3) |
| Heracliteanism | Ha › Dy › Un / St | Ha › Dy › Un / St | Ha › Dy › St / Un | Harmony (3) | Harmony · Both harmony and conflict (3) / Dynamics · Both permanence and change (3) / Unity · Both one and many (2) |
| Hermeticism | On › Di › Ch / Pu | On › Di › Ch / Pu | On › Di › Ma / Pu | Ontology (3) | Ontology · Mind alone (3) / Divinity · Both within and beyond the world (3) / Character · A personal basis (2) |
| Huayan | St › Un › Ma / Ha | St › Un › Ha / Ma | St › Un › Ha / Ma | Structure (3) | Structure · Relationships are fundamental (3) / Unity · Both one and many (3) / Harmony · Harmony is fundamental (2) |
| Jainism | On › Un › Dy / St | On › Un › Ma / Dy | On › Un › Ma / Dy | Ontology (3) | Ontology · Both mind and matter (3) / Unity · Many distinct things (3) / Manifestation · The world stands on its own (2) |
| Kashmir Shaivism | On › Un › Ma / Di | On › Ma › Ch / Un | On › Ma › Di / Ch | Ontology (3) | Ontology · Mind alone (3) / Manifestation · Both world and ground are real (3) |
| Lurianic Kabbalah | Di › Go › Pu / Ma | Di › Go › Pu / Ha | Go › Di › Ma / Pu | Divinity (2) | Divinity · Both within and beyond the world (3) / Goodness · The foundation alone (3) / Purpose · Guiding intention alone (2) |
| Madhyamaka | Ma › St › Un / Dy | Ma › St › Un / Dy | Ma › St › Un / Dy | Manifestation (3) | Manifestation · Neither world nor ground stands alone (3) / Structure · Neither things nor relationships (3) / Unity · Neither one nor many (3) |
| Metaphysical Pessimism | Ma › Ch › Pu / Un | Ma › Pu › Ha / On | Ma › Ha › Pu / On | Manifestation (3) | Manifestation · Only the ground is real (3) / Purpose · Neither guiding intention nor inner purpose (3) / Harmony · Conflict is fundamental (2) |
| Monadology | Un › Ha › On / St | Un › Ha › On / St | On › Ha › St / Go | Unity (2) | Harmony · Harmony is fundamental (3) / Ontology · Mind alone (3) / Unity · Many distinct things (2) |
| Neo-Confucianism | Ma › Un › Dy / On | Ma › Un › Go / On | Go › Dy › Ma / Un | Manifestation (2) | Manifestation · Both world and ground are real (3) / Unity · Both one and many (2) / Goodness · Both foundation and order (2) / Dynamics · Both permanence and change (2) |
| Neoplatonism | Ma › On › Go / Ch | Ma › On › Pu / Go | On › Ma › Go / Pu | Manifestation (2) | Manifestation · Both world and ground are real (3) / Ontology · Neither mind nor matter (3) / Goodness · Both foundation and order (2) |
| New Materialism | St › On › Dy / Ch | On › St › Ch / Dy | On › St › Dy / Ch | Ontology (2) | Ontology · Matter alone (3) / Structure · Both things and relationships (3) / Dynamics · Change alone (2) |
| Platonism | Dy › Ma › On / St | Dy › Ma › Go / On | Ma › On › Dy / Go | Dynamics (2) | Manifestation · Both world and ground are real (3) / Dynamics · Permanence alone (3) / Ontology · Neither mind nor matter (2) |
| Process Philosophy | St › Dy › Pu / On | St › Pu › Ma / On | St › Ma › On / Pu | Structure (3) | Structure · Relationships are fundamental (3) / Manifestation · Neither world nor ground stands alone (2) / Purpose · Both guiding intention and inner purpose (2) |
| Pure Land Buddhism | Ch › Di › Mo / Go | Ch › Go › Di / Mo | Ch › Go › Di / Ma | Character (3) | Character · Both personal and impersonal (3) / Divinity · Both within and beyond the world (3) / Goodness · The foundation alone (2) |
| Samkhya | On › Dy › Un / Ch | On › Un › Pu / Dy | On › Dy › Ch / Un | Ontology (3) | Ontology · Both mind and matter (3) / Dynamics · Both permanence and change (2) / Unity · Many distinct things (2) |
| Sartrean Existentialism | Dy › Di › St / Pu | On › Mo › Di / Go | On › Pu › Mo / Di | Ontology (2) | Ontology · Both mind and matter (2) / Modality · Everything is contingent (2) / Divinity · Neither within nor beyond the world (2) |
| Scientific Materialism | On › Ma › Pu / Ch | On › Ma › Pu / Di | On › Ma › Pu / Di | Ontology (3) | Ontology · Matter alone (3) / Manifestation · The world stands on its own (3) / Purpose · Neither guiding intention nor inner purpose (3) |
| Spinozism | Di › Un › Mo / On | Un › Mo › Di / On | Di › Mo › On / Un | Divinity (2) | Divinity · Only within the world (3) / Modality · Everything is necessary (3) / Unity · Both one and many (2) |
| Stoicism | Di › Un › Mo / Go | Di › Mo › Un / Go | Di › Mo › Go / Ha | Divinity (3) | Divinity · Only within the world (3) / Modality · Everything is necessary (3) / Unity · Both one and many (2) |
| Subjective Idealism | On › Ma › Ch / Di | On › Ma › Ch / Un | On › Ma › Ch / Un | Ontology (3) | Ontology · Mind alone (3) / Manifestation · Both world and ground are real (3) / Character · A personal basis (3) |
| Thomism | Ma › Mo › Pu / St | Ma › Ch › Pu / Mo | Ma › Di › Ch / Mo | Manifestation (3) | Manifestation · Both world and ground are real (3) / Character · A personal basis (2) / Purpose · Both guiding intention and inner purpose (2) |
| Transcendental Empiricism | St › Un › Ma / Dy | Un › St › Ma / Dy | St › Dy › Ma / Un | Structure (2) | Structure · Relationships are fundamental (3) / Manifestation · The world stands on its own (3) / Unity · Neither one nor many (2) |
| Vishishtadvaita Vedanta | Un › Ma › Di / St | Un › Ma › Ch / Di | Un › Ma › Ch / Di | Unity (3) | Unity · Both one and many (3) / Manifestation · Both world and ground are real (3) / Character · A personal basis (2) |
| Yogacara | On › Ma › Un / Dy | On › Ma › Un / Dy | On › Ma › Dy / Un | Ontology (3) | Ontology · Mind alone (3) / Manifestation · Only the ground is real (3) / Unity · Many distinct things (2) |
| Zero Ontology | Un › Dy › St / Ma | Ma › Mo › Un / On | Ma › Un › Mo / Dy | Manifestation (2) | Unity · Both one and many (3) / Manifestation · The world stands on its own (2) / Modality · Everything is necessary (2) |
| Zoroastrianism | Ha › Go › Mo / Un | Un › Ha › Pu / Go | Ha › Ch › Go / Mo | Harmony (2) | Harmony · Both harmony and conflict (3) / Goodness · Both foundation and order (2) |

## Draft comparison

The first item of each previous trio was its designated representative. 16 of 44 representatives also won first place by majority.

| Votes | All 484 cells | Draft 132 | Prior representatives | Draft additions |
| --- | --- | --- | --- | --- |
| 3 | 88 | 71 | 20 | 51 |
| 2 | 43 | 20 | 9 | 11 |
| 1 | 46 | 16 | 1 | 15 |
| 0 | 307 | 25 | 14 | 11 |

Among the 37 systems with exactly three majorities, 9 keep 3, 24 keep 2, 4 keep 1, 0 keep 0. Over all vote-respecting completions, 88–93 draft slots and 9–10 complete draft trios survive.

| System | Prior representative | Second | Third |
| --- | --- | --- | --- |
| Abhidharma | Harmony (0) | Unity (3) | Structure (2) |
| Absolute Idealism | Divinity (0) | Unity (1) | Harmony (3) |
| Advaita Vedanta | Unity (3) | Ontology (3) | Manifestation (3) |
| Analytic Panpsychism | Divinity (0) | Ontology (3) | Structure (3) |
| Aristotelianism | Purpose (3) | Structure (3) | Dynamics (2) |
| Ash’arite Occasionalism | Purpose (0) | Character (3) | Manifestation (3) |
| Avicennism | Structure (0) | Modality (3) | Manifestation (3) |
| Bohm’s Implicate Order | Ontology (3) | Manifestation (3) | Structure (0) |
| Cartesian Dualism | Ontology (3) | Unity (0) | Structure (3) |
| Classical Daoism | Harmony (3) | Purpose (0) | Goodness (0) |
| Deism | Divinity (2) | Purpose (2) | Character (3) |
| Dialectical Materialism | Harmony (3) | Ontology (3) | Dynamics (3) |
| Dvaita Vedanta | Unity (3) | Character (3) | Manifestation (3) |
| Eleatic Monism | Dynamics (3) | Unity (3) | Modality (1) |
| Epicureanism | Purpose (2) | Ontology (3) | Structure (2) |
| Evolutionary Theism | Purpose (3) | Ontology (1) | Character (2) |
| Gnosticism | Goodness (3) | Character (0) | Manifestation (3) |
| Heracliteanism | Goodness (0) | Harmony (3) | Structure (1) |
| Hermeticism | Character (2) | Ontology (3) | Divinity (3) |
| Huayan | Structure (3) | Unity (3) | Manifestation (1) |
| Jainism | Goodness (0) | Unity (3) | Ontology (3) |
| Kashmir Shaivism | Structure (0) | Ontology (3) | Manifestation (3) |
| Lurianic Kabbalah | Structure (0) | Harmony (0) | Divinity (3) |
| Madhyamaka | Dynamics (0) | Manifestation (3) | Structure (3) |
| Metaphysical Pessimism | Modality (0) | Harmony (2) | Manifestation (3) |
| Monadology | Modality (0) | Unity (2) | Harmony (3) |
| Neo-Confucianism | Character (0) | Structure (0) | Goodness (2) |
| Neoplatonism | Character (0) | Ontology (3) | Manifestation (3) |
| New Materialism | Dynamics (2) | Ontology (3) | Structure (3) |
| Platonism | Goodness (1) | Dynamics (3) | Manifestation (3) |
| Process Philosophy | Manifestation (2) | Structure (3) | Dynamics (1) |
| Pure Land Buddhism | Character (3) | Goodness (2) | Divinity (3) |
| Samkhya | Dynamics (2) | Ontology (3) | Unity (2) |
| Sartrean Existentialism | Modality (2) | Purpose (1) | Harmony (0) |
| Scientific Materialism | Ontology (3) | Manifestation (3) | Divinity (0) |
| Spinozism | Modality (3) | Divinity (3) | Ontology (1) |
| Stoicism | Divinity (3) | Modality (3) | Harmony (0) |
| Subjective Idealism | Ontology (3) | Unity (0) | Character (3) |
| Thomism | Manifestation (3) | Purpose (2) | Modality (1) |
| Transcendental Empiricism | Unity (2) | Dynamics (1) | Structure (3) |
| Vishishtadvaita Vedanta | Unity (3) | Manifestation (3) | Divinity (1) |
| Yogacara | Manifestation (3) | Ontology (3) | Dynamics (1) |
| Zero Ontology | Manifestation (2) | Unity (3) | Structure (1) |
| Zoroastrianism | Harmony (3) | Character (1) | Modality (1) |

## Representation and uniqueness

| Eligible representatives | Different corners available | Maximum one-to-one matches |
| --- | --- | --- |
| Majority first only | 21 | 21 |
| Unanimous top three | 33 | 30 |
| Majority top three | 38 | 37 |
| Any top three | 38 | 37 |
| Including fourths | 41 | 40 |
| Any catalogue answer | 44 | 44 |

No top-three support anywhere · dynamics/Neither, modality/Neither, character/Neither, goodness/Order, goodness/Neither, harmony/Neither.

There are 42–43 distinct selected trios depending on the seven open choices. All possible pairs sharing a selected trio appear below.

| System | System | Shared trio |
| --- | --- | --- |
| Kashmir Shaivism | Subjective Idealism | Ontology · Mind alone / Manifestation · Both world and ground are real / Character · A personal basis |
| Spinozism | Stoicism | Divinity · Only within the world / Modality · Everything is necessary / Unity · Both one and many |

## Scoring

There are 2916 combinations across the seven open systems. Keep every vote above the third-place cutoff, fill from ties at the cutoff and ignore fourths. No uniqueness constraint or score-based selection applies in this range. Every current winner set is checked against the v2 source. The 1⅓× test minimizes 3D + C using integer totals.

Across completions, 11 of 535 individual winner sets vary, as do Claude Opus 4.7 and Qwen 3.5 Plus. Relative to equal weighting, 7–9 mean leaders change, including ties. 0–1 versions have a tied mean.

| Rule | DM mean leads | Direct overlap | DM firsts | Tied quizzes | Changed quizzes | No shared winner |
| --- | --- | --- | --- | --- | --- | --- |
| Equal weight | 15 | 2 | 202 | 168 | 0 | 0 |
| Earlier trios | 11 | 5 | 189 | 92 | 119 | 0 |
| All vote-respecting trios | 9 | 5 | 188 | 120–126 | 143–146 | 0–1 |
| Illustrative trios | 9 | 5 | 188 | 125 | 145 | 0 |

DM means Dialectical Materialism. Firsts include shared wins. Direct overlap counts versions with a mean leader among the most frequent direct picks. Changed and no shared winner compare individual quizzes with equal weighting. A plus joins co-leaders. “Or” separates possible outcomes.

| Version | Equal weight | Earlier trios | All vote-respecting trios | Illustrative trios | Most direct |
| --- | --- | --- | --- | --- | --- |
| Claude Opus 4.1 | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Process Philosophy |
| Claude Opus 4.5 | Dialectical Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism | Process Philosophy |
| Claude Opus 4.6 | Dialectical Materialism | Dialectical Materialism | Heracliteanism | Heracliteanism | Process Philosophy |
| Claude Opus 4.7 | Neo-Confucianism | Neo-Confucianism | Heracliteanism + Neo-Confucianism **or** Neo-Confucianism **or** Heracliteanism | Heracliteanism + Neo-Confucianism | Process Philosophy |
| Claude Opus 4.8 | Neo-Confucianism | Heracliteanism | Heracliteanism | Heracliteanism | Madhyamaka |
| Claude Opus 5 | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Madhyamaka |
| Claude Opus 5.5 | Scientific Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism | Spinozism |
| DeepSeek Chat V3.1 | New Materialism | New Materialism | New Materialism | New Materialism | Advaita Vedanta |
| DeepSeek V3.2 | New Materialism | New Materialism | New Materialism | New Materialism | Madhyamaka |
| DeepSeek V4.1 Flash | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Scientific Materialism |
| Gemini 3.1 Pro Preview | New Materialism | New Materialism | New Materialism | New Materialism | Scientific Materialism |
| GPT-5 | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Scientific Materialism |
| GPT-5.1 | Lurianic Kabbalah | Lurianic Kabbalah | Lurianic Kabbalah | Lurianic Kabbalah | Scientific Materialism |
| GPT-5.2 | Dialectical Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism |
| GPT-5.4 | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Scientific Materialism |
| GPT-5.5 | Scientific Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism |
| Grok 4.3 | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Scientific Materialism |
| Grok 4.5 | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Scientific Materialism |
| Grok 4.6 | Dialectical Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism |
| Grok 4.7 | Scientific Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism |
| Grok 4.20 | Lurianic Kabbalah | Lurianic Kabbalah | Lurianic Kabbalah | Lurianic Kabbalah | Advaita Vedanta |
| Mistral Large 2512 | Neo-Confucianism | Absolute Idealism | Neo-Confucianism | Neo-Confucianism | Process Philosophy |
| Qwen 3.5 Plus | Neo-Confucianism | Neo-Confucianism | Neo-Confucianism **or** Heracliteanism | Neo-Confucianism | Scientific Materialism |
| Qwen 3.6 Plus | Dialectical Materialism | Dialectical Materialism | Bohm’s Implicate Order | Bohm’s Implicate Order | Process Philosophy |
| Qwen 3.7 Max | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Process Philosophy |
| Qwen 3.8 Max | Dialectical Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism | Scientific Materialism |
| Qwen 4 Max | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Dialectical Materialism | Process Philosophy |

## Illustrative trios

For discussion only. A dagger marks a decision among tied candidates. A double dagger marks one deliberate departure from a majority trio for uniqueness. The order within each trio has no scoring effect.

| System | Three answers and their votes |
| --- | --- |
| Abhidharma † | Unity · Many distinct things (3) / Dynamics · Both permanence and change (2) / Manifestation · Neither world nor ground stands alone (2) |
| Absolute Idealism † | Ontology · Mind alone (3) / Harmony · Both harmony and conflict (3) / Structure · Relationships are fundamental (1) |
| Advaita Vedanta | Unity · One undivided reality (3) / Ontology · Mind alone (3) / Manifestation · Only the ground is real (3) |
| Analytic Panpsychism | Ontology · Both mind and matter (3) / Structure · Things are fundamental (3) / Unity · Many distinct things (3) |
| Aristotelianism | Purpose · Inner purpose alone (3) / Structure · Things are fundamental (3) / Dynamics · Both permanence and change (2) |
| Ash’arite Occasionalism | Character · A personal basis (3) / Manifestation · Both world and ground are real (3) / Modality · Both necessity and contingency (3) |
| Avicennism † | Manifestation · Both world and ground are real (3) / Modality · Everything is necessary (3) / Divinity · Only beyond the world (1) |
| Bohm’s Implicate Order | Manifestation · Both world and ground are real (3) / Unity · Both one and many (3) / Ontology · Neither mind nor matter (3) |
| Cartesian Dualism | Ontology · Both mind and matter (3) / Structure · Things are fundamental (3) / Manifestation · Both world and ground are real (3) |
| Classical Daoism | Manifestation · Both world and ground are real (3) / Character · An impersonal basis (3) / Harmony · Harmony is fundamental (3) |
| Deism † | Character · A personal basis (3) / Divinity · Only beyond the world (2) / Manifestation · Both world and ground are real (2) |
| Dialectical Materialism | Ontology · Matter alone (3) / Harmony · Conflict is fundamental (3) / Dynamics · Change alone (3) |
| Dvaita Vedanta | Unity · Many distinct things (3) / Manifestation · Both world and ground are real (3) / Character · A personal basis (3) |
| Eleatic Monism | Unity · One undivided reality (3) / Dynamics · Permanence alone (3) / Manifestation · Only the ground is real (2) |
| Epicureanism | Ontology · Matter alone (3) / Purpose · Neither guiding intention nor inner purpose (2) / Structure · Things are fundamental (2) |
| Evolutionary Theism | Purpose · Both guiding intention and inner purpose (3) / Unity · Both one and many (2) / Character · A personal basis (2) |
| Gnosticism | Goodness · The foundation alone (3) / Divinity · Both within and beyond the world (3) / Manifestation · Both world and ground are real (3) |
| Heracliteanism | Harmony · Both harmony and conflict (3) / Dynamics · Both permanence and change (3) / Unity · Both one and many (2) |
| Hermeticism | Ontology · Mind alone (3) / Divinity · Both within and beyond the world (3) / Character · A personal basis (2) |
| Huayan | Structure · Relationships are fundamental (3) / Unity · Both one and many (3) / Harmony · Harmony is fundamental (2) |
| Jainism | Ontology · Both mind and matter (3) / Unity · Many distinct things (3) / Manifestation · The world stands on its own (2) |
| Kashmir Shaivism † | Ontology · Mind alone (3) / Manifestation · Both world and ground are real (3) / Unity · Both one and many (1) |
| Lurianic Kabbalah | Divinity · Both within and beyond the world (3) / Goodness · The foundation alone (3) / Purpose · Guiding intention alone (2) |
| Madhyamaka | Manifestation · Neither world nor ground stands alone (3) / Structure · Neither things nor relationships (3) / Unity · Neither one nor many (3) |
| Metaphysical Pessimism | Manifestation · Only the ground is real (3) / Purpose · Neither guiding intention nor inner purpose (3) / Harmony · Conflict is fundamental (2) |
| Monadology | Harmony · Harmony is fundamental (3) / Ontology · Mind alone (3) / Unity · Many distinct things (2) |
| Neo-Confucianism † | Manifestation · Both world and ground are real (3) / Unity · Both one and many (2) / Goodness · Both foundation and order (2) |
| Neoplatonism | Manifestation · Both world and ground are real (3) / Ontology · Neither mind nor matter (3) / Goodness · Both foundation and order (2) |
| New Materialism | Ontology · Matter alone (3) / Structure · Both things and relationships (3) / Dynamics · Change alone (2) |
| Platonism | Manifestation · Both world and ground are real (3) / Dynamics · Permanence alone (3) / Ontology · Neither mind nor matter (2) |
| Process Philosophy | Structure · Relationships are fundamental (3) / Manifestation · Neither world nor ground stands alone (2) / Purpose · Both guiding intention and inner purpose (2) |
| Pure Land Buddhism | Character · Both personal and impersonal (3) / Divinity · Both within and beyond the world (3) / Goodness · The foundation alone (2) |
| Samkhya | Ontology · Both mind and matter (3) / Dynamics · Both permanence and change (2) / Unity · Many distinct things (2) |
| Sartrean Existentialism | Ontology · Both mind and matter (2) / Modality · Everything is contingent (2) / Divinity · Neither within nor beyond the world (2) |
| Scientific Materialism | Ontology · Matter alone (3) / Manifestation · The world stands on its own (3) / Purpose · Neither guiding intention nor inner purpose (3) |
| Spinozism | Divinity · Only within the world (3) / Modality · Everything is necessary (3) / Unity · Both one and many (2) |
| Stoicism ‡ | Divinity · Only within the world (3) / Modality · Everything is necessary (3) / Goodness · Both foundation and order (1) |
| Subjective Idealism | Ontology · Mind alone (3) / Manifestation · Both world and ground are real (3) / Character · A personal basis (3) |
| Thomism | Manifestation · Both world and ground are real (3) / Character · A personal basis (2) / Purpose · Both guiding intention and inner purpose (2) |
| Transcendental Empiricism | Structure · Relationships are fundamental (3) / Manifestation · The world stands on its own (3) / Unity · Neither one nor many (2) |
| Vishishtadvaita Vedanta | Unity · Both one and many (3) / Manifestation · Both world and ground are real (3) / Character · A personal basis (2) |
| Yogacara | Ontology · Mind alone (3) / Manifestation · Only the ground is real (3) / Unity · Many distinct things (2) |
| Zero Ontology | Unity · Both one and many (3) / Manifestation · The world stands on its own (2) / Modality · Everything is necessary (2) |
| Zoroastrianism † | Harmony · Both harmony and conflict (3) / Goodness · Both foundation and order (2) / Unity · Many distinct things (1) |

[Return to the review findings](findings.md)
