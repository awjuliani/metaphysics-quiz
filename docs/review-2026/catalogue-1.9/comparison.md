# Catalogue comparison · v1.8.0

[Interpretation and editorial decisions](findings.md) · [Protocol](instructions.md) · [Method](README.md)

All 440 decisions are listed below. These are raw preferences. Scope and evidence can override an apparent majority. An asterisk means partial. Disputed pairs, gaps and unknowns cast no vote. A clear fit is the reviewer’s own assessment.

## Placements

Each row counts systems. “Fits only” counts majorities after discarding partial picks. The gap column is a subset of open.

| Dimension | Current 3 | Current 2 | Other 3 | Other 2 | Open | Gap ≥2 | Fits only current | Fits only other |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Ontology | 21 | 10 | 2 | 0 | 7 | 5 | 8 | 0 |
| Topology | 23 | 8 | 3 | 1 | 5 | 1 | 18 | 0 |
| Dynamics | 18 | 2 | 2 | 7 | 11 | 6 | 12 | 1 |
| Teleology | 20 | 4 | 1 | 4 | 11 | 8 | 13 | 1 |
| Manifestation | 17 | 6 | 2 | 10 | 5 | 1 | 5 | 0 |
| Divinity | 22 | 5 | 3 | 3 | 7 | 5 | 16 | 1 |
| Character | 22 | 8 | 2 | 4 | 4 | 1 | 17 | 1 |
| Axiology | 20 | 6 | 3 | 2 | 9 | 4 | 16 | 1 |
| All | 163 | 49 | 18 | 31 | 59 | 31 | 105 | 5 |

## Reviewer agreement

The numerator counts matching option names, including partials. The denominator counts cells where both chose one option. Exclusions use the following priority to avoid double counting. First exclude either gap, then either disputed, then either unknown. The last column counts matches on an alternative to the catalogue.

| Pair | Same / eligible | Agreement | Gap | Dispute | Unknown | Same alternative |
| --- | --- | --- | --- | --- | --- | --- |
| codex × claude | 202 / 227 | 89.0% | 58 | 21 | 14 | 29 |
| codex × gemini | 192 / 202 | 95.0% | 76 | 30 | 12 | 24 |
| claude × gemini | 229 / 241 | 95.0% | 49 | 27 | 3 | 32 |

| Reviewer | Fit | Partial | Gap | Disputed | Unknown | Current / picks | Without checked citation (of 440) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| codex | 96 | 138 | 57 | 14 | 15 | 183 / 234 | 0 |
| claude | 132 | 158 | 8 | 18 | 4 | 231 / 290 | 0 |
| gemini | 114 | 135 | 48 | 21 | 2 | 205 / 249 | 440 |

## Editorial actions

Action agreement does not establish agreement on the wording, defect or replacement. Uncertain casts no vote.

| Field | Keep 3 | Keep 2 | Revise 3 | Revise 2 | Open |
| --- | --- | --- | --- | --- | --- |
| name | 16 | 15 | 4 | 3 | 2 |
| description | 3 | 5 | 23 | 9 | 0 |
| primary_source | 23 | 8 | 5 | 4 | 0 |

## Sensitivity to changing placements

Each row independently substitutes only the indicated answers in memory. Each of the 65,536 possible profiles counts once. Changed means any difference in the top set, including adding or losing a tie. Disjoint means no original leader remains. Ties counts all tied profiles in that scenario. Neighbors counts systems whose closest other systems changed, including ties. AI counts top sets changed in the 380 archived revised runs. These are hypothetical rescores, with no estimate of human frequency. The two checked reviewers here are Codex and Claude.

The Epicureanism column counts revised AI runs where that system appears among the nearest, alone or tied. Identical profiles will always receive the same score. Different scenarios can offset one another.

| Scenario | Edits | Changed | Share | Disjoint | Ties | Neighbors / 40 | AI / 380 | Epicureanism / 380 | Identical profiles |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Published | 0 | 0 | 0.0% | 0 | 29926 | 0 | 0 | 0 | — |
| Epicureanism alone | 1 | 3618 | 5.5% | 0 | 30307 | 8 | 212 | 212 | Epicureanism + Scientific Materialism |
| Three clear fits | 2 | 7347 | 11.2% | 0 | 29651 | 11 | 23 | 1 | — |
| Two checked reviewers both say fit | 3 | 10069 | 15.4% | 188 | 29841 | 18 | 42 | 1 | — |
| At least two clear fits | 5 | 14110 | 21.5% | 275 | 29345 | 18 | 60 | 1 | — |
| v1.9 · five approved placements | 5 | 15002 | 22.9% | 0 | 29589 | 19 | 54 | 1 | — |
| Original shortlist · including Huayan | 6 | 18312 | 27.9% | 1109 | 29428 | 21 | 65 | 1 | — |
| Absolute Idealism alone | 1 | 3722 | 5.7% | 0 | 29364 | 6 | 24 | 0 | — |
| Deism alone | 1 | 3073 | 4.7% | 0 | 30244 | 7 | 0 | 0 | — |
| Evolutionary Theism alone | 1 | 4229 | 6.5% | 0 | 29559 | 5 | 6 | 0 | — |
| Huayan alone | 1 | 4634 | 7.1% | 982 | 29726 | 2 | 16 | 0 | — |
| Kashmir Shaivism alone | 1 | 3986 | 6.1% | 0 | 29435 | 1 | 28 | 0 | — |
| New Materialism alone | 1 | 3495 | 5.3% | 0 | 30004 | 6 | 17 | 1 | — |
| Unanimous except Epicureanism | 17 | 33006 | 50.4% | 6272 | 29453 | 33 | 148 | 6 | — |
| All unanimous picks | 18 | 34459 | 52.6% | 6445 | 29761 | 33 | 359 | 211 | Epicureanism + Scientific Materialism |
| All majority picks | 49 | 53203 | 81.2% | 20839 | 30093 | 35 | 351 | 211 | Epicureanism + Scientific Materialism |

## All proposed alternatives

Sorted by clear fits, then total votes. The table counts votes even where readings differ. See the notes for those cautions.

| System | Dimension | Published | Alternative | Votes | Clear fits | Other view |
| --- | --- | --- | --- | --- | --- | --- |
| Evolutionary Theism | Character | Archetypal | Personal | 3 | 3 | — |
| New Materialism | Divinity | Immanent | Naturalist | 3 | 3 | — |
| Absolute Idealism | Dynamics | Flowing | Rhythmic | 3 | 2 | — |
| Kashmir Shaivism | Axiology | Amoral | Benevolent | 3 | 2 | — |
| Theistic Vedanta | Teleology | Teleological | Expressive | 2 | 2 | gemini · Disputed (Teleological / Expressive) |
| Deism | Dynamics | Eternal | Rhythmic | 3 | 1 | — |
| Huayan | Topology | Emanationism | Indeterminate | 3 | 1 | — |
| Evolutionary Theism | Teleology | Evolutionary | Teleological | 2 | 1 | gemini · Disputed (Teleological / Evolutionary) |
| Gnosticism | Character | Archetypal | Ineffable | 2 | 1 | gemini · Disputed (Ineffable / Personal) |
| Metaphysical Pessimism | Manifestation | Constructivism | Illusionism | 2 | 1 | gemini · Disputed (Illusionism / Constructivism) |
| Monadology | Dynamics | Flowing | Rhythmic | 2 | 1 | gemini · gap |
| Spinozism | Manifestation | Realism | Constructivism | 2 | 1 | gemini · Realism\* |
| Transcendental Empiricism | Divinity | Immanent | Naturalist | 2 | 1 | codex · Immanent\* |
| Yogacara | Manifestation | Constructivism | Illusionism | 2 | 1 | codex · Disputed (Illusionism / Relationalism) |
| Abhidharma | Ontology | Neutral Monism | Dualism | 3 | 0 | — |
| Abhidharma | Axiology | Amoral | Deficient | 3 | 0 | — |
| Dialectical Materialism | Axiology | Conflictual | Amoral | 3 | 0 | — |
| Epicureanism | Divinity | Immanent | Naturalist | 3 | 0 | — |
| Holographic Monism | Topology | Emanationism | Strict Monism | 3 | 0 | — |
| Holographic Monism | Manifestation | Constructivism | Relationalism | 3 | 0 | — |
| Huayan | Divinity | Panentheism | Immanent | 3 | 0 | — |
| Kashmir Shaivism | Character | Archetypal | Personal | 3 | 0 | — |
| Theistic Vedanta | Ontology | Idealism | Dualism | 3 | 0 | — |
| Transcendental Empiricism | Topology | Pluralism | Indeterminate | 3 | 0 | — |
| Transcendental Empiricism | Manifestation | Constructivism | Relationalism | 3 | 0 | — |
| Transcendental Idealism | Teleology | Teleological | Mechanistic | 3 | 0 | — |
| Animism | Dynamics | Rhythmic | Flowing | 2 | 0 | codex · unknown |
| Cartesian Dualism | Dynamics | Eternal | Rhythmic | 2 | 0 | gemini · gap |
| Classical Theism | Divinity | Panentheism | Transcendent | 2 | 0 | codex · Disputed (Transcendent / Panentheism) |
| Evolutionary Theism | Topology | Emanationism | Pluralism | 2 | 0 | claude · Emanationism\* |
| Gnosticism | Dynamics | Flowing | Eternal | 2 | 0 | codex · gap |
| Huayan | Dynamics | Momentary | Rhythmic | 2 | 0 | claude · Disputed (Flowing / Eternal) |
| Lurianic Kabbalah | Manifestation | Realism | Illusionism | 2 | 0 | gemini · gap |
| Metaphysical Pessimism | Teleology | Mechanistic | Expressive | 2 | 0 | claude · Disputed (Expressive / Mechanistic) |
| Metaphysical Pessimism | Divinity | Immanent | Naturalist | 2 | 0 | codex · gap |
| Neoplatonism | Teleology | Teleological | Expressive | 2 | 0 | codex · Disputed (Expressive / Teleological) |
| Neoplatonism | Manifestation | Realism | Illusionism | 2 | 0 | codex · gap |
| New Materialism | Manifestation | Realism | Relationalism | 2 | 0 | claude · Realism\* |
| Process Philosophy | Manifestation | Constructivism | Relationalism | 2 | 0 | claude · Constructivism\* |
| Process Philosophy | Character | Archetypal | Personal | 2 | 0 | codex · Disputed (Personal / Impersonal) |
| Pure Land Buddhism | Manifestation | Constructivism | Illusionism | 2 | 0 | gemini · Relationalism\* |
| Samkhya | Dynamics | Flowing | Rhythmic | 2 | 0 | gemini · gap |
| Samkhya | Axiology | Amoral | Deficient | 2 | 0 | codex · gap |
| Stoicism | Character | Impersonal | Archetypal | 2 | 0 | codex · Disputed (Archetypal / Personal) |
| Subjective Idealism | Dynamics | Eternal | Rhythmic | 2 | 0 | gemini · gap |
| Subjective Idealism | Manifestation | Constructivism | Realism | 2 | 0 | codex · gap |
| Taoism | Manifestation | Realism | Relationalism | 2 | 0 | claude · Realism\* |
| Transcendental Idealism | Character | Impersonal | Personal | 2 | 0 | codex · gap |
| Yogacara | Axiology | Amoral | Deficient | 2 | 0 | codex · gap |

## Full register

The final column shows the count of supporting reviewers. A gap majority is a question for the taxonomy. The other open decisions have no majority disposition. Full proposed prose, scope and cited passages remain in the original responses.

### Abhidharma

Represents the realistic pluralism of early Buddhism. Reality is analyzed into ultimate distinct constituents called 'dharmas' (momentary events of consciousness and matter) which arise and perish causally. It rejects the Mahayana notion of emptiness as an ontological ground, focusing instead on the phenomenological reality of these transient events.

Recommended reading · Abhidhammattha Sangaha

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Neutral Monism | Dualism\* | Dualism\* | Dualism\* | → Dualism ×3 |
| Topology | Pluralism | Pluralism | Pluralism\* | Pluralism | Current ×3 |
| Dynamics | Momentary | Momentary\* | Momentary\* | Momentary | Current ×3 |
| Teleology | Mechanistic | gap | Mechanistic\* | gap | Gap ×2 |
| Manifestation | Realism | Illusionism\* | Realism\* | gap | Open |
| Divinity | Naturalist | gap | Naturalist\* | gap | Gap ×2 |
| Character | Impersonal | gap | Impersonal | gap | Gap ×2 |
| Axiology | Amoral | Deficient\* | Deficient\* | Deficient\* | → Deficient ×3 |
| name | Above | Theravāda Abhidhamma | keep | keep | keep ×2 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | keep | Abhidhammattha Sangaha by Acariya Anuruddha, in A Comprehensive Manual of Abhidhamma, ed. Bhikkhu Bodhi (1993) | Abhidhammattha Sangaha by Acariya Anuruddha | revise ×2 |

### Absolute Idealism

The metaphysical system of G.W.F. Hegel, which views reality as the dialectical self-development of Absolute Spirit (Geist). The Absolute differentiates itself into Nature and Finite Mind, then returns to itself through human history, art, religion, and philosophy. Reality is not a static substance but a dynamic process of becoming, driven by the logic of thesis-antithesis-synthesis. History is the Absolute coming to know itself, culminating in the realization that the rational is the real.

Recommended reading · Phenomenology of Spirit by G.W.F. Hegel

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Idealism | Idealism\* | Idealism\* | Idealism\* | Current ×3 |
| Topology | Emanationism | Emanationism\* | Emanationism\* | Emanationism\* | Current ×3 |
| Dynamics | Flowing | Rhythmic\* | Rhythmic | Rhythmic | → Rhythmic ×3 |
| Teleology | Evolutionary | Teleological\* | Disputed (Evolutionary / Teleological) | Disputed (Teleological / Evolutionary) | Open |
| Manifestation | Constructivism | Constructivism\* | Constructivism\* | Constructivism\* | Current ×3 |
| Divinity | Panentheism | Panentheism\* | Panentheism\* | Disputed (Immanent / Panentheism) | Current ×2 |
| Character | Archetypal | Disputed (Personal / Archetypal) | Archetypal\* | Archetypal\* | Current ×2 |
| Axiology | Benevolent | Benevolent\* | Benevolent\* | Benevolent\* | Current ×3 |
| name | Above | Hegel’s Absolute Idealism | keep | keep | keep ×2 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | G. W. F. Hegel, Encyclopaedia of the Philosophical Sciences, Part III, Philosophy of Spirit, §§553–577 (1830) | keep | keep | keep ×2 |

### Advaita Vedanta

The crown jewel of Hindu philosophy, Advaita means "Not-Two". It teaches that the ultimate reality (Brahman) is pure, undifferentiated Consciousness. The world of multiplicity and separate selves is Maya—an illusion or cosmic play. Liberation comes from realizing that your true Self (Atman) is identical to Brahman.

Recommended reading · The Upanishads

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Idealism | Idealism\* | Idealism | Idealism\* | Current ×3 |
| Topology | Strict Monism | Strict Monism | Strict Monism | Disputed (Strict Monism / Indeterminate) | Current ×2 |
| Dynamics | Eternal | Eternal | Eternal | Eternal | Current ×3 |
| Teleology | Expressive | gap | Expressive | Expressive\* | Current ×2 |
| Manifestation | Illusionism | Illusionism\* | Illusionism | Illusionism\* | Current ×3 |
| Divinity | Panentheism | Panentheism\* | Panentheism\* | Panentheism\* | Current ×3 |
| Character | Ineffable | Ineffable | Ineffable | Ineffable | Current ×3 |
| Axiology | Amoral | gap | Benevolent\* | gap | Gap ×2 |
| name | Above | keep | keep | keep | keep ×3 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | Chāndogya Upaniṣad 6.2–6.8, with Śaṅkara’s commentary, especially 6.8.7 | A Thousand Teachings (Upadesasahasri) by Shankara, trans. Sengaku Mayeda | Brahmasutrabhashya (Introduction: Adhyasa Bhashya) by Adi Shankara | revise ×3 |

### Analytic Panpsychism

A contemporary naturalistic form of panpsychism and Russellian monism in analytic philosophy. It holds that the intrinsic nature of the physical is constituted by experiential or proto-experiential properties, so that consciousness is fundamental yet fully continuous with the physical world, without appealing to a theistic or soteriological framework.

Recommended reading · The Conscious Mind by David J. Chalmers

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Neutral Monism | gap | Neutral Monism\* | Disputed (Neutral Monism / Idealism) | Open |
| Topology | Pluralism | Pluralism\* | Pluralism\* | Pluralism\* | Current ×3 |
| Dynamics | Flowing | unknown | unknown | unknown | Open |
| Teleology | Mechanistic | unknown | Mechanistic\* | Mechanistic\* | Current ×2 |
| Manifestation | Realism | unknown | Realism\* | Realism\* | Current ×2 |
| Divinity | Naturalist | Naturalist | Naturalist | Naturalist | Current ×3 |
| Character | Impersonal | Impersonal\* | Impersonal | Impersonal | Current ×3 |
| Axiology | Amoral | unknown | Amoral\* | Amoral\* | Current ×2 |
| name | Above | Russellian Panpsychism | uncertain | keep | Open |
| description | Above | revise | revise | keep | revise ×2 |
| primary_source | Above | David J. Chalmers, “Panpsychism and Panprotopsychism,” especially the discussion of constitutive Russellian panpsychism | Panpsychism and Panprotopsychism by David J. Chalmers (2013 Amherst Lecture in Philosophy) | Galileo's Error: Foundations for a New Science of Consciousness by Philip Goff | revise ×3 |

### Animism

One of the oldest worldviews, Animism perceives the natural world as being full of distinct persons—spirits, ancestors, and plant/animal consciousness. It is not that 'everything is one' (Pantheism), but that the Many beings of nature are alive, relational, and capable of communication. The physical world is the immediate home of the sacred.

Recommended reading · The Spell of the Sensuous by David Abram

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Dualism | unknown | gap | gap | Gap ×2 |
| Topology | Pluralism | Pluralism\* | Pluralism | Pluralism | Current ×3 |
| Dynamics | Rhythmic | unknown | Flowing\* | Flowing\* | → Flowing ×2 |
| Teleology | Expressive | unknown | Expressive\* | gap | Open |
| Manifestation | Realism | Relationalism\* | Realism\* | gap | Open |
| Divinity | Immanent | Immanent\* | Immanent | Immanent\* | Current ×3 |
| Character | Personal | gap | Personal\* | Personal\* | Current ×2 |
| Axiology | Conflictual | unknown | Amoral\* | gap | Open |
| name | Above | Relational Animism | keep | keep | keep ×2 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | keep | Animism: Respecting the Living World by Graham Harvey (2005) | Animism: Respecting the Living World by Graham Harvey | revise ×2 |

### Ash'arism Occasionalism

The dominant school of Sunni Islamic theology, associated with Al-Ghazali. It rejects the Aristotelian view that objects have inherent 'natures' or causal powers. Instead, it posits 'Occasionalism': God is the only true cause. What looks like cause-and-effect (e.g., fire burning cotton) is merely a 'Habit of God' (Adat Allah)—a customary correlation. The universe consists of atoms and accidents that are continuously annihilated and recreated by God at every instant.

Recommended reading · The Incoherence of the Philosophers by Al-Ghazali

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Dualism | gap | Dualism\* | Dualism\* | Current ×2 |
| Topology | Pluralism | Pluralism\* | Pluralism | Pluralism | Current ×3 |
| Dynamics | Momentary | Momentary\* | Momentary\* | Momentary\* | Current ×3 |
| Teleology | Teleological | Teleological\* | Teleological\* | Teleological | Current ×3 |
| Manifestation | Realism | Realism\* | Realism\* | Realism\* | Current ×3 |
| Divinity | Transcendent | Transcendent\* | Transcendent | Transcendent | Current ×3 |
| Character | Personal | Personal | Personal | Personal | Current ×3 |
| Axiology | Benevolent | unknown | Benevolent\* | Benevolent\* | Current ×2 |
| name | Above | Ashʿarī Occasionalism | Ash'arite Occasionalism | Ash'arite Occasionalism | revise ×3 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Cartesian Dualism

The metaphysical system of René Descartes, often called 'Substance Dualism'. It posits two distinct fundamental substances: Res Extensa (extended matter, acting mechanistically) and Res Cogitans (thinking mind, possessing free will). Humans are the unique union of these two. God is the perfect, non-deceiving creator who guarantees the reliability of reason and the reality of the external world.

Recommended reading · Meditations on First Philosophy by René Descartes

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Dualism | Dualism | Dualism | Dualism | Current ×3 |
| Topology | Pluralism | Pluralism\* | Pluralism | Pluralism | Current ×3 |
| Dynamics | Eternal | Rhythmic\* | Rhythmic\* | gap | → Rhythmic ×2 |
| Teleology | Mechanistic | Mechanistic\* | Mechanistic\* | Mechanistic\* | Current ×3 |
| Manifestation | Realism | Constructivism\* | Realism\* | gap | Open |
| Divinity | Transcendent | Transcendent\* | Transcendent | Transcendent | Current ×3 |
| Character | Personal | Personal | Personal | Personal | Current ×3 |
| Axiology | Benevolent | Benevolent | Benevolent\* | Benevolent | Current ×3 |
| name | Above | keep | keep | keep | keep ×3 |
| description | Above | revise | keep | keep | keep ×2 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Classical Theism

This is the dominant worldview of the Abrahamic traditions (Christianity, Judaism, Islam) as synthesized with Greek philosophy. It posits a fundamental dualism between the Creator and the Created. God is the ultimate, personal, and transcendent reality who created the universe ex nihilo (out of nothing) and sustains it through His will. The universe is not God, but a distinct artifact of His love and reason.

Recommended reading · Summa Theologica by Thomas Aquinas

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Dualism | Dualism\* | Dualism\* | Dualism\* | Current ×3 |
| Topology | Pluralism | Emanationism\* | Pluralism\* | Pluralism | Current ×2 |
| Dynamics | Eternal | Eternal\* | Eternal\* | gap | Current ×2 |
| Teleology | Teleological | Teleological | Teleological | Teleological | Current ×3 |
| Manifestation | Realism | Realism\* | Realism | Realism\* | Current ×3 |
| Divinity | Panentheism | Disputed (Transcendent / Panentheism) | Transcendent\* | Transcendent\* | → Transcendent ×2 |
| Character | Personal | Personal | Personal | Personal\* | Current ×3 |
| Axiology | Benevolent | Benevolent | Benevolent | Benevolent | Current ×3 |
| name | Above | Classical Theism (Thomas Aquinas) | keep | keep | keep ×2 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Deism

Prominent during the Enlightenment, Deism views God as a rational "Watchmaker" who designed the universe with perfect laws and then stepped back to let it run. Deists reject revelation and miracles, believing that God's existence is revealed through the order of nature and the use of human reason.

Recommended reading · The Age of Reason by Thomas Paine

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Dualism | unknown | Dualism\* | Dualism\* | Current ×2 |
| Topology | Pluralism | Pluralism\* | Pluralism | Pluralism | Current ×3 |
| Dynamics | Eternal | Rhythmic\* | Rhythmic | Rhythmic\* | → Rhythmic ×3 |
| Teleology | Teleological | Disputed (Teleological / Mechanistic) | Teleological\* | Disputed (Teleological / Mechanistic) | Open |
| Manifestation | Realism | Realism\* | Realism | Realism\* | Current ×3 |
| Divinity | Transcendent | Transcendent | Transcendent | Transcendent | Current ×3 |
| Character | Personal | Personal\* | Personal\* | Personal\* | Current ×3 |
| Axiology | Benevolent | Benevolent | Benevolent | Benevolent | Current ×3 |
| name | Above | keep | keep | keep | keep ×3 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Dialectical Materialism

The philosophical basis of Marxism. It agrees with Scientific Materialism that matter is primary, but rejects the view that the universe is static or merely mechanistic. Instead, it sees reality as a historical process driven by internal contradictions (dialectics) moving toward a specific goal (the liberation of consciousness/society).

Recommended reading · Das Kapital by Karl Marx

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Physicalism | Physicalism | Physicalism | Physicalism\* | Current ×3 |
| Topology | Pluralism | gap | Pluralism\* | Pluralism\* | Current ×2 |
| Dynamics | Flowing | Flowing | Flowing | Flowing | Current ×3 |
| Teleology | Evolutionary | gap | Evolutionary\* | gap | Gap ×2 |
| Manifestation | Realism | Constructivism\* | Realism | Realism\* | Current ×2 |
| Divinity | Naturalist | Naturalist | Naturalist | Naturalist | Current ×3 |
| Character | Impersonal | Impersonal | Impersonal | Impersonal | Current ×3 |
| Axiology | Conflictual | Amoral\* | Amoral\* | Amoral\* | → Amoral ×3 |
| name | Above | Dialectical Materialism (Engels) | keep | keep | keep ×2 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | Friedrich Engels, Anti-Dühring, Part I, chapters III–VI and XII–XIII | Anti-Duhring by Friedrich Engels (1878) | Anti-Duhring (Part I: Philosophy) by Friedrich Engels | revise ×3 |

### Eleatic Monism

Based on the Eleatic school, especially Parmenides, this view claims that true reality is a single, ungenerated, imperishable, changeless Being. Time, motion, plurality, and becoming belong only to the deceptive realm of appearance, while the One Being is timeless, complete, and logically necessary.

Recommended reading · On Nature (Poem of Parmenides)

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Neutral Monism | gap | gap | gap | Gap ×3 |
| Topology | Strict Monism | Strict Monism | Strict Monism | Strict Monism | Current ×3 |
| Dynamics | Eternal | Eternal | Eternal | Eternal | Current ×3 |
| Teleology | Expressive | gap | gap | gap | Gap ×3 |
| Manifestation | Illusionism | Illusionism | Illusionism\* | Illusionism | Current ×3 |
| Divinity | Immanent | gap | Immanent\* | gap | Gap ×2 |
| Character | Impersonal | Impersonal\* | Impersonal | Impersonal\* | Current ×3 |
| Axiology | Amoral | unknown | unknown | unknown | Open |
| name | Above | Parmenides (Strict Monist Reading) | keep | keep | keep ×2 |
| description | Above | revise | revise | keep | revise ×2 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Epicureanism

Founded by Epicurus, this philosophy posits a materialist universe composed of atoms moving in a void. It teaches that the senses are the ultimate source of truth and that the goal of life is the absence of pain (aponia) and tranquility (ataraxia). It rejects divine intervention, viewing the gods as blissful beings unconcerned with human affairs.

Recommended reading · The Nature of Things by Lucretius

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Physicalism | Physicalism | Physicalism | Physicalism | Current ×3 |
| Topology | Pluralism | Pluralism | Pluralism | Pluralism | Current ×3 |
| Dynamics | Flowing | Rhythmic\* | Flowing\* | gap | Open |
| Teleology | Mechanistic | Mechanistic\* | Mechanistic\* | Mechanistic\* | Current ×3 |
| Manifestation | Realism | Realism\* | Realism | Realism\* | Current ×3 |
| Divinity | Immanent | Naturalist\* | Naturalist\* | Naturalist\* | → Naturalist ×3 |
| Character | Impersonal | Impersonal | Impersonal | Impersonal | Current ×3 |
| Axiology | Amoral | Amoral\* | Amoral | Amoral\* | Current ×3 |
| name | Above | keep | keep | keep | keep ×3 |
| description | Above | revise | keep | keep | keep ×2 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Evolutionary Theism

A synthesis of science and faith proposed by Pierre Teilhard de Chardin. It views the universe as a Flowing of "Cosmogenesis"—a directed evolution moving from matter to life to thought (the Noosphere). The goal of this process is the "Omega Point", a supreme state of complexity and consciousness where the universe converges with the Divine.

Recommended reading · The Phenomenon of Man by Pierre Teilhard de Chardin

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Neutral Monism | Neutral Monism\* | Neutral Monism\* | Neutral Monism\* | Current ×3 |
| Topology | Emanationism | Pluralism\* | Emanationism\* | Pluralism\* | → Pluralism ×2 |
| Dynamics | Flowing | Flowing\* | Flowing | Flowing\* | Current ×3 |
| Teleology | Evolutionary | Teleological | Teleological\* | Disputed (Teleological / Evolutionary) | → Teleological ×2 |
| Manifestation | Realism | Constructivism\* | Realism\* | Realism\* | Current ×2 |
| Divinity | Panentheism | Panentheism | Panentheism | Panentheism | Current ×3 |
| Character | Archetypal | Personal | Personal | Personal | → Personal ×3 |
| Axiology | Benevolent | Benevolent | Benevolent | Benevolent | Current ×3 |
| name | Above | Teilhard de Chardin’s Evolutionary Theism | Teilhard's Evolutionary Theism | keep | revise ×2 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Gnosticism

An ancient esoteric tradition positing that the material world is a flawed creation (or trap) fashioned by a lesser, often malevolent deity (the Demiurge). The true God is transcendent and alien to this universe. Salvation comes through Gnosis (secret knowledge) of the divine spark within.

Recommended reading · The Nag Hammadi Scriptures

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Dualism | Dualism\* | Dualism\* | Dualism\* | Current ×3 |
| Topology | Emanationism | Emanationism | Emanationism | Emanationism | Current ×3 |
| Dynamics | Flowing | gap | Eternal\* | Eternal\* | → Eternal ×2 |
| Teleology | Teleological | gap | Teleological\* | gap | Gap ×2 |
| Manifestation | Illusionism | Illusionism\* | Illusionism | Illusionism | Current ×3 |
| Divinity | Transcendent | Transcendent\* | Transcendent\* | Transcendent | Current ×3 |
| Character | Archetypal | Ineffable\* | Ineffable | Disputed (Ineffable / Personal) | → Ineffable ×2 |
| Axiology | Deficient | Disputed (Deficient / Benevolent) | Deficient\* | Deficient | Current ×2 |
| name | Above | Gnostic Cosmology in the Secret Book of John | keep | keep | keep ×2 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | The Apocryphon of John (Secret Book of John), translated by Frederik Wisse in The Nag Hammadi Library in English | keep | keep | keep ×2 |

### Hermeticism

A syncretic spiritual, philosophical, and magical tradition based on the writings attributed to Hermes Trismegistus. It teaches that 'The All is Mind' and that the universe functions according to specific cosmic laws, such as Correspondence ('As above, so below'), Vibration, and Polarity. Unlike the passive contemplation of Neoplatonism, Hermeticism emphasizes the active transmutation of the self and nature (Alchemy) to realize one's status as a co-creator with the Divine.

Recommended reading · The Corpus Hermeticum

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Idealism | Idealism | Idealism\* | Disputed (Idealism / Dualism) | Current ×2 |
| Topology | Emanationism | Emanationism | Emanationism | Emanationism | Current ×3 |
| Dynamics | Rhythmic | Rhythmic | Rhythmic\* | Rhythmic\* | Current ×3 |
| Teleology | Teleological | Expressive\* | Teleological\* | Teleological\* | Current ×2 |
| Manifestation | Constructivism | Illusionism\* | Disputed (Illusionism / Realism) | gap | Open |
| Divinity | Panentheism | Panentheism | Panentheism | Panentheism | Current ×3 |
| Character | Archetypal | Archetypal\* | Personal\* | Disputed (Personal / Ineffable) | Open |
| Axiology | Benevolent | gap | Benevolent\* | Benevolent\* | Current ×2 |
| name | Above | Hermeticism of The Kybalion | keep | keep | keep ×2 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | Three Initiates, The Kybalion (1908), chapters II–VII | keep | keep | keep ×2 |

### Holographic Monism

Based on the quantum physics of David Bohm. It posits that the tangible, separate world we see (the Explicate Order) is a projection unfolding from a deeper, invisible reality (the Implicate Order). Mind and Matter are not separate substances but different aspects of one unbroken movement (the Holomovement). The universe functions like a hologram: the whole is contained in every part.

Recommended reading · Wholeness and the Implicate Order by David Bohm

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Neutral Monism | Neutral Monism\* | Neutral Monism | Neutral Monism | Current ×3 |
| Topology | Emanationism | Strict Monism\* | Strict Monism\* | Strict Monism\* | → Strict Monism ×3 |
| Dynamics | Flowing | Flowing | Flowing | Flowing | Current ×3 |
| Teleology | Expressive | Expressive\* | Expressive | Expressive\* | Current ×3 |
| Manifestation | Constructivism | Relationalism\* | Relationalism\* | Relationalism\* | → Relationalism ×3 |
| Divinity | Panentheism | unknown | Immanent\* | Naturalist\* | Open |
| Character | Impersonal | Impersonal\* | Ineffable\* | Impersonal\* | Current ×2 |
| Axiology | Benevolent | unknown | unknown | Amoral\* | Open |
| name | Above | David Bohm’s Implicate Order | Implicate Order (David Bohm) | Bohm's Implicate Order | revise ×3 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Huayan

A major school of East Asian Buddhism famous for its metaphysics of total interpenetration (Indra's Net). It teaches that every phenomenon contains every other phenomenon; the part contains the whole. The universe is a harmonious, infinite interplay of events without obstruction.

Recommended reading · Avatamsaka Sutra

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Idealism | Idealism\* | Idealism\* | Idealism\* | Current ×3 |
| Topology | Emanationism | Indeterminate\* | Indeterminate | Indeterminate\* | → Indeterminate ×3 |
| Dynamics | Momentary | Rhythmic\* | Disputed (Flowing / Eternal) | Rhythmic\* | → Rhythmic ×2 |
| Teleology | Expressive | gap | gap | Expressive\* | Gap ×2 |
| Manifestation | Relationalism | Relationalism | Relationalism | Relationalism | Current ×3 |
| Divinity | Panentheism | Immanent\* | Immanent\* | Immanent\* | → Immanent ×3 |
| Character | Ineffable | Ineffable\* | Ineffable\* | Ineffable\* | Current ×3 |
| Axiology | Benevolent | Benevolent\* | Benevolent\* | Benevolent\* | Current ×3 |
| name | Above | keep | keep | keep | keep ×3 |
| description | Above | revise | revise | keep | revise ×2 |
| primary_source | Above | keep | Treatise on the Golden Lion by Fazang (in Wing-tsit Chan, A Source Book in Chinese Philosophy) | keep | keep ×2 |

### Kashmir Shaivism

A Tantric non-dual tradition that views reality as the dynamic vibration (Spanda) of a single, supreme Consciousness (Shiva). Unlike Advaita, it regards the world not as an illusion, but as the real and creative expression of the Divine. The universe is the "dance" or "play" (Lila) of God, meant to be experienced and enjoyed.

Recommended reading · The Shiva Sutras

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Idealism | Idealism | Idealism | Idealism | Current ×3 |
| Topology | Emanationism | Emanationism | Emanationism | Emanationism | Current ×3 |
| Dynamics | Rhythmic | Rhythmic | Rhythmic | Rhythmic | Current ×3 |
| Teleology | Expressive | Expressive | Expressive | Expressive | Current ×3 |
| Manifestation | Realism | gap | Realism\* | gap | Gap ×2 |
| Divinity | Panentheism | Panentheism | Panentheism | Panentheism | Current ×3 |
| Character | Archetypal | Personal\* | Personal\* | Personal\* | → Personal ×3 |
| Axiology | Amoral | Benevolent\* | Benevolent | Benevolent | → Benevolent ×3 |
| name | Above | Nondual Kashmir Shaivism | keep | keep | keep ×2 |
| description | Above | revise | keep | keep | keep ×2 |
| primary_source | Above | keep | The Shiva Sutras of Vasugupta, with Kshemaraja's commentary (e.g. trans. Jaideva Singh, Siva Sutras: The Yoga of Supreme Identity) | keep | keep ×2 |

### Lurianic Kabbalah

The mystical tradition of Judaism, particularly the school of Isaac Luria. It teaches that the creation began with God's contraction (Tzimtzum) to make space for the world. However, the divine light was too strong for the containing vessels, causing them to shatter (Shevirat HaKelim). Our reality consists of these broken shards and 'sparks' of holiness trapped in matter. The purpose of human life is Tikkun Olam (Repair of the World)—gathering these sparks through ethical action and mystical intention to restore cosmic unity.

Recommended reading · Etz Chaim (Tree of Life) by Chaim Vital

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Idealism | gap | Idealism\* | Idealism\* | Current ×2 |
| Topology | Emanationism | Emanationism | Emanationism | Emanationism | Current ×3 |
| Dynamics | Rhythmic | Rhythmic\* | Flowing\* | gap | Open |
| Teleology | Teleological | Teleological | Teleological | Teleological | Current ×3 |
| Manifestation | Realism | Illusionism\* | Illusionism\* | gap | → Illusionism ×2 |
| Divinity | Panentheism | Panentheism | Transcendent\* | Panentheism | Current ×2 |
| Character | Archetypal | Disputed (Personal / Archetypal) | Disputed (Ineffable / Personal) | Disputed (Ineffable / Personal) | Open |
| Axiology | Conflictual | Disputed (Benevolent / Deficient) | Disputed (Benevolent / Conflictual) | Benevolent\* | Open |
| name | Above | keep | keep | keep | keep ×3 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | keep | Etz Chaim (Tree of Life) by Hayyim Vital, recording the teachings of Isaac Luria (ed. Meir Poppers; first printed 1782) | keep | keep ×2 |

### Madhyamaka

Founded by Nagarjuna, this "Middle Way" school of Mahayana Buddhism teaches the "Emptiness" (Sunyata) of all phenomena. Nothing possesses intrinsic, independent existence; all things arise dependently (Pratityasamutpada). It avoids the extremes of Eternalism (things exist permanently) and Nihilism (nothing exists). Samsara and Nirvana are ultimately non-different.

Recommended reading · Mulamadhyamakakarika by Nagarjuna

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Neutral Monism | gap | gap | gap | Gap ×3 |
| Topology | Indeterminate | Indeterminate\* | Indeterminate | Indeterminate\* | Current ×3 |
| Dynamics | Momentary | gap | Flowing\* | gap | Gap ×2 |
| Teleology | Mechanistic | gap | gap | gap | Gap ×3 |
| Manifestation | Relationalism | Relationalism | Relationalism | Relationalism | Current ×3 |
| Divinity | Naturalist | gap | Naturalist\* | gap | Gap ×2 |
| Character | Ineffable | gap | Ineffable\* | Ineffable\* | Current ×2 |
| Axiology | Amoral | gap | Disputed (Deficient / Amoral) | gap | Gap ×2 |
| name | Above | keep | keep | keep | keep ×3 |
| description | Above | keep | keep | keep | keep ×3 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Metaphysical Pessimism

Posits that the ultimate reality is a blind, insatiable, and irrational 'Will' that strives without purpose. The world of representation is objectified Will. Because the Will can never be satisfied, existence is fundamentally characterized by suffering.

Recommended reading · The World as Will and Representation by Arthur Schopenhauer

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Idealism | gap | Idealism\* | Idealism\* | Current ×2 |
| Topology | Strict Monism | Strict Monism\* | Strict Monism | Strict Monism | Current ×3 |
| Dynamics | Rhythmic | gap | Disputed (Flowing / Eternal) | gap | Gap ×2 |
| Teleology | Mechanistic | Expressive\* | Disputed (Expressive / Mechanistic) | Expressive\* | → Expressive ×2 |
| Manifestation | Constructivism | Illusionism\* | Illusionism | Disputed (Illusionism / Constructivism) | → Illusionism ×2 |
| Divinity | Immanent | gap | Naturalist\* | Naturalist\* | → Naturalist ×2 |
| Character | Impersonal | Impersonal | Impersonal | Impersonal | Current ×3 |
| Axiology | Deficient | Deficient | Deficient | Deficient | Current ×3 |
| name | Above | Schopenhauer’s Metaphysical Pessimism | Schopenhauer's Pessimism | keep | revise ×2 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Monadology

The metaphysical system of G.W. Leibniz. It posits that the universe is composed of infinite, indivisible, immaterial substances called 'Monads' (spiritual atoms). Monads do not interact ('they have no windows'); instead, each Monad reflects the entire universe from its own perspective. The apparent interaction between mind and matter is actually a 'Pre-established Harmony' orchestrated by God, like clocks synchronized to strike the same hour without touching.

Recommended reading · The Monadology by G.W. Leibniz

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Idealism | Idealism\* | Idealism\* | Idealism\* | Current ×3 |
| Topology | Pluralism | Pluralism | Pluralism | Pluralism | Current ×3 |
| Dynamics | Flowing | Rhythmic | Rhythmic\* | gap | → Rhythmic ×2 |
| Teleology | Teleological | Teleological | Teleological | Teleological | Current ×3 |
| Manifestation | Constructivism | Constructivism\* | Constructivism\* | gap | Current ×2 |
| Divinity | Transcendent | Transcendent\* | Transcendent | Transcendent | Current ×3 |
| Character | Personal | Personal | Personal | Personal | Current ×3 |
| Axiology | Benevolent | Benevolent | Benevolent | Benevolent | Current ×3 |
| name | Above | keep | keep | keep | keep ×3 |
| description | Above | keep | revise | keep | keep ×2 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Neoplatonism

Founded by Plotinus, this philosophy posits a single, ineffable source of all reality called 'The One'. All things emanate from The One in a hierarchy of being (Intellect, Soul, Nature) and strive to return to it. Evil is merely the absence of good (privation). It bridges Greek rationalism with mysticism.

Recommended reading · The Enneads by Plotinus

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Idealism | gap | Idealism\* | Idealism\* | Current ×2 |
| Topology | Emanationism | Emanationism | Emanationism | Emanationism | Current ×3 |
| Dynamics | Eternal | Eternal | Eternal | Eternal\* | Current ×3 |
| Teleology | Teleological | Disputed (Expressive / Teleological) | Expressive\* | Expressive\* | → Expressive ×2 |
| Manifestation | Realism | gap | Illusionism\* | Illusionism\* | → Illusionism ×2 |
| Divinity | Panentheism | Panentheism\* | Panentheism\* | Panentheism | Current ×3 |
| Character | Ineffable | Ineffable | Ineffable | Ineffable | Current ×3 |
| Axiology | Benevolent | Benevolent | Benevolent | Benevolent | Current ×3 |
| name | Above | keep | keep | keep | keep ×3 |
| description | Above | revise | revise | keep | revise ×2 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### New Materialism

A contemporary philosophy that rejects the view of matter as passive, inert, or 'dead.' Instead, it posits that matter itself is vibrant, self-organizing, and possesses agency. Drawing on Deleuze and complexity theory, it views reality as a mesh of 'assemblages'—dynamic interactions between human and non-human actors (like microbes, electricity, and waste)—without prioritizing the human subject.

Recommended reading · Vibrant Matter by Jane Bennett

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Physicalism | Physicalism\* | Physicalism\* | Physicalism\* | Current ×3 |
| Topology | Pluralism | gap | Pluralism\* | Pluralism\* | Current ×2 |
| Dynamics | Flowing | Flowing | Flowing | Flowing | Current ×3 |
| Teleology | Expressive | Expressive | Expressive | Expressive\* | Current ×3 |
| Manifestation | Realism | Relationalism\* | Realism\* | Relationalism\* | → Relationalism ×2 |
| Divinity | Immanent | Naturalist | Naturalist | Naturalist | → Naturalist ×3 |
| Character | Impersonal | Impersonal | Impersonal\* | Impersonal\* | Current ×3 |
| Axiology | Amoral | gap | Amoral\* | Amoral\* | Current ×2 |
| name | Above | Jane Bennett’s Vital Materialism | keep | keep | keep ×2 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Platonism

Founded by Plato, this philosophy posits that the changing physical world is merely a shadow of a higher, eternal reality: the World of Forms. These abstract Forms (like Beauty, Justice, and the Good) are the true objects of knowledge. The soul's goal is to transcend the material realm and ascend to the contemplation of these divine perfections.

Recommended reading · The Republic by Plato

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Dualism | Dualism\* | Dualism\* | Dualism | Current ×3 |
| Topology | Pluralism | Pluralism\* | Emanationism\* | Pluralism | Current ×2 |
| Dynamics | Eternal | Eternal | Eternal | Eternal\* | Current ×3 |
| Teleology | Teleological | Teleological\* | Teleological | Teleological | Current ×3 |
| Manifestation | Illusionism | Illusionism\* | Illusionism\* | Illusionism\* | Current ×3 |
| Divinity | Transcendent | Transcendent\* | Transcendent\* | Transcendent | Current ×3 |
| Character | Impersonal | Impersonal | Impersonal\* | Disputed (Impersonal / Personal) | Current ×2 |
| Axiology | Benevolent | Benevolent | Benevolent | Benevolent | Current ×3 |
| name | Above | Plato’s Theory of Forms | keep | keep | keep ×2 |
| description | Above | revise | revise | keep | revise ×2 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Process Philosophy

Developed by A.N. Whitehead, this system views reality not as static "things" but as a flow of "actual occasions" or events. It is a philosophy of becoming rather than being. God is not an unmoved mover, but the "poet of the world" who participates in the unfolding process, luring the universe toward novelty and harmony.

Recommended reading · Process and Reality by Alfred North Whitehead

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Neutral Monism | gap | Neutral Monism\* | Idealism\* | Open |
| Topology | Pluralism | Pluralism\* | Pluralism\* | Pluralism | Current ×3 |
| Dynamics | Momentary | Momentary\* | Disputed (Flowing / Momentary) | Disputed (Momentary / Flowing) | Open |
| Teleology | Evolutionary | Evolutionary | Evolutionary | Evolutionary | Current ×3 |
| Manifestation | Constructivism | Relationalism\* | Constructivism\* | Relationalism\* | → Relationalism ×2 |
| Divinity | Panentheism | Panentheism | Panentheism | Panentheism | Current ×3 |
| Character | Archetypal | Disputed (Personal / Impersonal) | Personal\* | Personal\* | → Personal ×2 |
| Axiology | Benevolent | Benevolent\* | Benevolent | Benevolent | Current ×3 |
| name | Above | Whitehead’s Process Philosophy | keep | keep | keep ×2 |
| description | Above | revise | revise | keep | revise ×2 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Pure Land Buddhism

A major branch of Mahayana Buddhism focused on the savior figure Amitabha (Amida) Buddha. It posits that the world we inhabit (Saha) is a realm of corruption where enlightenment is difficult. However, through the power of Amida's 'Primal Vow,' a parallel reality—the Pure Land—has been established. By entrusting oneself to this power (Other-Power), beings can be reborn in this uncorrupted realm, guaranteeing their eventual enlightenment. It emphasizes faith and gratitude over ascetic self-effort.

Recommended reading · The Three Pure Land Sutras

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Idealism | gap | unknown | gap | Gap ×2 |
| Topology | Emanationism | Indeterminate\* | Pluralism\* | Disputed (Pluralism / Indeterminate) | Open |
| Dynamics | Eternal | gap | Disputed (Flowing / Eternal) | gap | Gap ×2 |
| Teleology | Teleological | gap | Teleological\* | Teleological\* | Current ×2 |
| Manifestation | Constructivism | Illusionism\* | Illusionism\* | Relationalism\* | → Illusionism ×2 |
| Divinity | Panentheism | Panentheism\* | Transcendent\* | gap | Open |
| Character | Personal | Disputed (Ineffable / Personal) | Personal\* | Disputed (Personal / Ineffable) | Open |
| Axiology | Benevolent | Benevolent\* | Disputed (Deficient / Benevolent) | Benevolent\* | Current ×2 |
| name | Above | Shinran’s Pure Land Buddhism | keep | keep | keep ×2 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | Shinran, “Response to an Inquiry from the Nembutsu People of Kasama,” in The Collected Works of Shinran | keep | keep | keep ×2 |

### Samkhya

The oldest of the six orthodox schools of Hindu philosophy, Samkhya is a strict dualism that does not rely on a Creator God. It posits two eternal, irreducible realities: Purusha (pure, passive consciousness) and Prakriti (blind, active matter/nature). Unlike Western dualism, the mind, ego, and intellect are considered parts of Matter (Prakriti), not Consciousness. The universe evolves through the dynamic interplay of three qualities (Gunas) within Prakriti, solely for the purpose of the Spirit's experience and eventual liberation (Kaivalya).

Recommended reading · The Samkhyakarika by Ishvarakrishna

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Dualism | Dualism\* | Dualism | Dualism | Current ×3 |
| Topology | Pluralism | Pluralism | Pluralism | Pluralism | Current ×3 |
| Dynamics | Flowing | Rhythmic\* | Rhythmic\* | gap | → Rhythmic ×2 |
| Teleology | Teleological | Teleological\* | Teleological\* | Teleological\* | Current ×3 |
| Manifestation | Realism | Realism\* | Realism\* | Realism\* | Current ×3 |
| Divinity | Transcendent | gap | Naturalist\* | gap | Gap ×2 |
| Character | Impersonal | Impersonal\* | Impersonal\* | gap | Current ×2 |
| Axiology | Amoral | gap | Deficient\* | Deficient\* | → Deficient ×2 |
| name | Above | keep | keep | keep | keep ×3 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Sartrean Existentialism

Associated with Jean-Paul Sartre, this philosophy focuses on the radical freedom of the individual in a meaningless universe. It posits a fundamental split between 'Being-in-itself' (inert, solid matter) and 'Being-for-itself' (consciousness, which is a 'nothingness' or lack). Because there is no God to design human nature, 'existence precedes essence'—we must create our own values and meaning through action, bearing the weight of total responsibility.

Recommended reading · Being and Nothingness by Jean-Paul Sartre

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Dualism | Dualism\* | Dualism\* | Dualism\* | Current ×3 |
| Topology | Pluralism | gap | Pluralism\* | Pluralism | Current ×2 |
| Dynamics | Flowing | gap | Disputed (Flowing / Eternal) | gap | Gap ×2 |
| Teleology | Expressive | gap | gap | gap | Gap ×3 |
| Manifestation | Constructivism | Constructivism | Disputed (Realism / Constructivism) | Constructivism\* | Current ×2 |
| Divinity | Naturalist | Naturalist\* | Naturalist | Naturalist\* | Current ×3 |
| Character | Impersonal | Impersonal\* | Impersonal | gap | Current ×2 |
| Axiology | Amoral | Amoral\* | Amoral | Amoral | Current ×3 |
| name | Above | keep | keep | keep | keep ×3 |
| description | Above | revise | revise | keep | revise ×2 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Scientific Materialism

The prevailing worldview of modern science, which posits that physical matter and energy are the fundamental reality. Consciousness and culture are emergent properties of complex neural interactions. The universe is governed by impersonal physical laws without inherent purpose or design, evolving from the Big Bang through natural selection and entropy.

Recommended reading · The Selfish Gene by Richard Dawkins

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Physicalism | Physicalism | Physicalism | Physicalism | Current ×3 |
| Topology | Pluralism | unknown | Pluralism\* | Pluralism\* | Current ×2 |
| Dynamics | Flowing | Rhythmic\* | Flowing\* | Flowing\* | Current ×2 |
| Teleology | Mechanistic | Mechanistic\* | Mechanistic | Mechanistic | Current ×3 |
| Manifestation | Realism | unknown | Realism\* | Realism\* | Current ×2 |
| Divinity | Naturalist | Naturalist | Naturalist | Naturalist | Current ×3 |
| Character | Impersonal | Impersonal | Impersonal | Impersonal | Current ×3 |
| Axiology | Amoral | Amoral | Amoral | Amoral\* | Current ×3 |
| name | Above | keep | keep | keep | keep ×3 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | Sean Carroll, The Big Picture: On the Origins of Life, Meaning, and the Universe Itself | The Big Picture: On the Origins of Life, Meaning, and the Universe Itself by Sean Carroll (2016) | The Big Picture: On the Origins of Life, Meaning, and the Universe Itself by Sean Carroll | revise ×3 |

### Spinozism

Based on the philosophy of Baruch Spinoza, this system argues that God and Nature are one and the same (Deus sive Natura). There is only one infinite substance, and everything we see—mind and matter—are simply attributes or modes of this single reality. It is a vision of profound unity where everything follows from the necessity of the divine nature, leaving no room for chance or miracles.

Recommended reading · Ethics by Baruch Spinoza

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Neutral Monism | Neutral Monism\* | Neutral Monism | Neutral Monism\* | Current ×3 |
| Topology | Strict Monism | Strict Monism\* | Strict Monism\* | Strict Monism\* | Current ×3 |
| Dynamics | Eternal | Rhythmic\* | Eternal\* | Disputed (Eternal / Rhythmic) | Open |
| Teleology | Expressive | Expressive | Expressive | Expressive | Current ×3 |
| Manifestation | Realism | Constructivism | Constructivism\* | Realism\* | → Constructivism ×2 |
| Divinity | Immanent | Immanent | Immanent | Immanent | Current ×3 |
| Character | Impersonal | Impersonal | Impersonal | Impersonal | Current ×3 |
| Axiology | Amoral | Amoral\* | Amoral | Amoral | Current ×3 |
| name | Above | keep | keep | keep | keep ×3 |
| description | Above | revise | revise | keep | revise ×2 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Stoicism

An ancient philosophy that views the universe as a living, rational organism. The cosmos is permeated by the Logos (Divine Reason), which orders all things for the best. For the Stoic, wisdom consists in aligning one's own will with this cosmic order, accepting what cannot be changed, and cultivating inner virtue. It is a materialist but deeply spiritual worldview.

Recommended reading · Meditations by Marcus Aurelius

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Physicalism | Physicalism\* | Physicalism\* | Physicalism\* | Current ×3 |
| Topology | Emanationism | gap | Emanationism\* | Strict Monism\* | Open |
| Dynamics | Rhythmic | Rhythmic | Rhythmic | Rhythmic | Current ×3 |
| Teleology | Teleological | Teleological | Teleological | Teleological | Current ×3 |
| Manifestation | Realism | Realism\* | Realism | Realism\* | Current ×3 |
| Divinity | Immanent | Immanent | Immanent | Immanent | Current ×3 |
| Character | Impersonal | Disputed (Archetypal / Personal) | Archetypal\* | Archetypal\* | → Archetypal ×2 |
| Axiology | Benevolent | Benevolent | Benevolent | Benevolent | Current ×3 |
| name | Above | keep | keep | keep | keep ×3 |
| description | Above | keep | keep | keep | keep ×3 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Subjective Idealism

Associated with Bishop Berkeley, this view argues that 'to be is to be perceived' (esse est percipi). There is no mind-independent matter. Reality consists entirely of finite minds (us) and the Infinite Mind (God) who perceives and sustains all things. The physical world is real, but it is a mental reality coordinated by God.

Recommended reading · A Treatise Concerning the Principles of Human Knowledge by George Berkeley

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Idealism | Idealism\* | Idealism | Idealism | Current ×3 |
| Topology | Pluralism | Pluralism | Pluralism | Pluralism | Current ×3 |
| Dynamics | Eternal | Rhythmic\* | Rhythmic\* | gap | → Rhythmic ×2 |
| Teleology | Teleological | Teleological\* | Teleological | Teleological | Current ×3 |
| Manifestation | Constructivism | gap | Realism\* | Realism\* | → Realism ×2 |
| Divinity | Transcendent | Transcendent\* | Transcendent\* | Disputed (Panentheism / Transcendent) | Current ×2 |
| Character | Personal | Personal | Personal | Personal | Current ×3 |
| Axiology | Benevolent | Benevolent | Benevolent | Benevolent | Current ×3 |
| name | Above | Berkeley’s Immaterialism | uncertain | keep | Open |
| description | Above | revise | keep | keep | keep ×2 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Taoism

Rooted in the Tao Te Ching, Taoism emphasizes living in harmony with the Tao (The Way)—the natural, spontaneous flow of the universe. The Tao is the ineffable source of all things, yet it is not a god. The ideal life is one of Wu Wei (effortless action), simplicity, and alignment with the rhythms of nature.

Recommended reading · Tao Te Ching by Laozi

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Neutral Monism | gap | Neutral Monism\* | Neutral Monism\* | Current ×2 |
| Topology | Indeterminate | Disputed (Emanationism / Indeterminate) | Disputed (Emanationism / Indeterminate) | Indeterminate\* | Open |
| Dynamics | Rhythmic | Rhythmic | Rhythmic | Rhythmic | Current ×3 |
| Teleology | Expressive | Expressive | Expressive | Expressive | Current ×3 |
| Manifestation | Realism | Relationalism\* | Realism\* | Relationalism\* | → Relationalism ×2 |
| Divinity | Immanent | Panentheism\* | Immanent\* | Immanent\* | Current ×2 |
| Character | Ineffable | Ineffable\* | Ineffable | Disputed (Ineffable / Impersonal) | Current ×2 |
| Axiology | Amoral | Disputed (Amoral / Benevolent) | Disputed (Amoral / Benevolent) | Disputed (Amoral / Benevolent) | Open |
| name | Above | Daoism of the Tao Te Ching | Classical Taoism (Daoism) | Classical Daoism | revise ×3 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | Tao Te Ching (Daodejing), traditionally attributed to Laozi, chapters 1–2, 16, 25 and 42 | keep | keep | keep ×2 |

### Theistic Vedanta

Represents the Vishishtadvaita (Qualified Non-Dualism) school of Hindu philosophy, primarily associated with Ramanuja. It teaches that the Supreme Reality (Brahman/Vishnu) is a Personal God who possesses the souls and the material world as His 'body'. While God is the only independent reality, the world and souls are real, distinct attributes that exist in an organic, inseparable unity with Him. It emphasizes Bhakti (loving devotion) as the means to liberation.

Recommended reading · Sri Bhashya by Ramanuja

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Idealism | Dualism\* | Dualism\* | Dualism\* | → Dualism ×3 |
| Topology | Emanationism | Pluralism\* | Emanationism\* | Emanationism\* | Current ×2 |
| Dynamics | Rhythmic | Rhythmic\* | Rhythmic\* | Rhythmic\* | Current ×3 |
| Teleology | Teleological | Expressive | Expressive | Disputed (Teleological / Expressive) | → Expressive ×2 |
| Manifestation | Realism | Realism\* | Realism | Realism\* | Current ×3 |
| Divinity | Panentheism | Panentheism | Panentheism | Panentheism | Current ×3 |
| Character | Personal | Personal | Personal | Personal | Current ×3 |
| Axiology | Benevolent | Benevolent | Benevolent | Benevolent | Current ×3 |
| name | Above | Rāmānuja’s Qualified Nondualism (Viśiṣṭādvaita) | Vishishtadvaita Vedanta | Vishishtadvaita Vedanta | revise ×3 |
| description | Above | keep | keep | keep | keep ×3 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Transcendental Empiricism

A philosophy of pure difference and becoming. Reality is not composed of stable identities, but of dynamic intensities and multiplicities. 'Being' is univocal—it is said in one and the same sense of all things, but that sense is Difference itself. The world is a creative chaosmos of virtual potentials actualizing themselves.

Recommended reading · Difference and Repetition by Gilles Deleuze

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Neutral Monism | gap | Neutral Monism\* | Neutral Monism\* | Current ×2 |
| Topology | Pluralism | Indeterminate\* | Indeterminate\* | Indeterminate\* | → Indeterminate ×3 |
| Dynamics | Flowing | Flowing | Flowing | Flowing | Current ×3 |
| Teleology | Expressive | Expressive\* | Expressive\* | Expressive\* | Current ×3 |
| Manifestation | Constructivism | Relationalism\* | Relationalism\* | Relationalism\* | → Relationalism ×3 |
| Divinity | Immanent | Immanent\* | Naturalist\* | Naturalist | → Naturalist ×2 |
| Character | Impersonal | Impersonal | Impersonal | Impersonal | Current ×3 |
| Axiology | Amoral | Amoral\* | Amoral | Amoral | Current ×3 |
| name | Above | keep | Deleuze's Philosophy of Difference | keep | keep ×2 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Transcendental Idealism

The revolutionary philosophy of Immanuel Kant. It argues that the 'things-in-themselves' (noumena) are unknowable, and that the world we perceive (phenomena) is constructed by the categories of the human mind (such as Space, Time, and Causality). It bridges Rationalism and Empiricism by limiting knowledge to the realm of possible experience while preserving a space for faith and morality.

Recommended reading · Critique of Pure Reason by Immanuel Kant

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Idealism | gap | gap | gap | Gap ×3 |
| Topology | Pluralism | gap | Indeterminate\* | gap | Gap ×2 |
| Dynamics | Eternal | gap | Disputed (Rhythmic / Eternal) | gap | Gap ×2 |
| Teleology | Teleological | Mechanistic\* | Mechanistic\* | Mechanistic\* | → Mechanistic ×3 |
| Manifestation | Constructivism | Constructivism | Constructivism | Constructivism | Current ×3 |
| Divinity | Transcendent | gap | Transcendent\* | Transcendent\* | Current ×2 |
| Character | Impersonal | gap | Personal\* | Personal\* | → Personal ×2 |
| Axiology | Amoral | gap | Disputed (Benevolent / Amoral) | gap | Gap ×2 |
| name | Above | keep | keep | keep | keep ×3 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | keep | keep | keep | keep ×3 |

### Yogacara

Also known as the "Mind-Only" or "Consciousness-Only" school of Buddhism. It asserts that the external world we perceive is actually a projection of our own consciousness, similar to a dream. There is no independent material reality; there is only the stream of momentary perceptions arising from the storehouse consciousness (Alaya-vijnana).

Recommended reading · The Lankavatara Sutra

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Idealism | Idealism\* | Idealism\* | Idealism\* | Current ×3 |
| Topology | Emanationism | Indeterminate\* | Pluralism\* | Disputed (Pluralism / Indeterminate) | Open |
| Dynamics | Momentary | Momentary\* | Momentary | Momentary | Current ×3 |
| Teleology | Expressive | gap | Mechanistic\* | gap | Gap ×2 |
| Manifestation | Constructivism | Disputed (Illusionism / Relationalism) | Illusionism | Illusionism\* | → Illusionism ×2 |
| Divinity | Immanent | gap | Disputed (Naturalist / Immanent) | gap | Gap ×2 |
| Character | Ineffable | Ineffable\* | Ineffable | Ineffable\* | Current ×3 |
| Axiology | Amoral | gap | Deficient\* | Deficient\* | → Deficient ×2 |
| name | Above | keep | keep | keep | keep ×3 |
| description | Above | revise | revise | keep | revise ×2 |
| primary_source | Above | keep | Twenty Verses and Thirty Verses by Vasubandhu (in Stefan Anacker, Seven Works of Vasubandhu) | Twenty Verses (Vimsatika) and Thirty Verses (Trimsika) by Vasubandhu | revise ×2 |

### Zero Ontology

A metaphysical framework proposed by David Pearce, also known as 'Non-Materialist Physicalism' or 'Constitutive Panpsychism'. It posits that the universe is a single, timeless quantum superposition whose total conserved properties (mass, charge, angular momentum) sum to exactly zero. While it accepts the structural descriptions of physics, it argues that the intrinsic nature of the physical is qualia (consciousness). The world we perceive is a user-illusion or virtual reality constructed by the brain to track fitness-relevant patterns.

Recommended reading · The Hedonistic Imperative by David Pearce

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Idealism | Disputed (Physicalism / Idealism) | Idealism\* | Idealism\* | Current ×2 |
| Topology | Strict Monism | Strict Monism\* | Strict Monism\* | Strict Monism\* | Current ×3 |
| Dynamics | Eternal | Eternal\* | Eternal\* | Eternal\* | Current ×3 |
| Teleology | Mechanistic | Mechanistic\* | Mechanistic\* | Mechanistic\* | Current ×3 |
| Manifestation | Constructivism | Constructivism | Constructivism\* | Constructivism\* | Current ×3 |
| Divinity | Naturalist | Naturalist | Naturalist | Naturalist | Current ×3 |
| Character | Impersonal | Impersonal | Impersonal | Impersonal | Current ×3 |
| Axiology | Amoral | gap | Deficient\* | gap | Gap ×2 |
| name | Above | David Pearce’s Zero Ontology Conjecture | Non-Materialist Physicalism (David Pearce) | keep | revise ×2 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | David Pearce, Quora Answers, “Why is there something rather than nothing?” (p. 55) | Non-Materialist Physicalism: An Experimentally Testable Conjecture by David Pearce (physicalism.com) | "Non-Materialist Physicalism: An Experimentally Testable Conjecture" by David Pearce | revise ×3 |

### Zoroastrianism

One of the world's oldest monotheistic faiths, featuring a sharp cosmological dualism. The history of the universe is defined by the battle between Ahura Mazda (Truth/Order) and Angra Mainyu (Lie/Chaos). Humans have free will to choose sides in this cosmic conflict.

Recommended reading · The Avesta

| Field | Published | Codex | Claude | Gemini | Result |
| --- | --- | --- | --- | --- | --- |
| Ontology | Dualism | gap | Dualism\* | Dualism\* | Current ×2 |
| Topology | Pluralism | Pluralism | Pluralism\* | Pluralism | Current ×3 |
| Dynamics | Flowing | gap | Flowing\* | gap | Gap ×2 |
| Teleology | Teleological | Teleological | Teleological | Teleological | Current ×3 |
| Manifestation | Realism | Realism\* | Realism | Realism\* | Current ×3 |
| Divinity | Transcendent | Transcendent\* | Transcendent\* | Transcendent\* | Current ×3 |
| Character | Personal | Personal | Personal | Personal | Current ×3 |
| Axiology | Conflictual | Conflictual\* | Conflictual\* | Conflictual\* | Current ×3 |
| name | Above | Zoroastrianism (Middle Persian Cosmology) | keep | keep | keep ×2 |
| description | Above | revise | revise | revise | revise ×3 |
| primary_source | Above | Zoroastrian tradition, Bundahišn, chapter 1, translated by E. W. West | The Avesta, especially the Gathas of Zarathushtra (Yasna 28-34, 43-51, 53) | keep | revise ×2 |

## Input fingerprints

SHA-256 over the original bytes. The input reports stay local. Run `node compare.js` in this folder to rebuild this report from the same files.

- GPT-6 · 2026-12-14 · `7ff710adc5978533cc62ca43e9dafd1302d7f2087bddfe97fbf09a6f17ef4a7c`

- Claude Fable 5.2 (claude-fable-5-2) · 2026-12-14 · `a88f5a623fafce0474c3fe1a010054c8f6fa962361c80b92c28569212bef5fe5`

- Gemini 4 Neon · 2026-12-14 · `02da7292ea9f86aff2e0121711695c73cf7bc9c68989d2ebcee15e2c93c68b33`
