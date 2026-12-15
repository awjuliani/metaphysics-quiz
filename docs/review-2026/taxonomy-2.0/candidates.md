# Which distinctions need a square of their own?

**Historical exploration.** [T1](ten.md) superseded this shortlist. The current proposal is [T3](t3.md) with [review notes](t3-review.md).

15 December 2026 · First design pass for 2.0 · [Baseline](README.md) · [Merger experiment](merge-test.js) · [Review register](../catalogue-1.9/comparison.md)

**Recommendation.** Draft eight questions first. Test two additional questions against them before deciding on length. The pairings below are substantive changes of subject in places. There is no crosswalk from v1 scores. All placements and working titles here are provisional.

## Criteria

1. **Clarity.** Fix the subject, level and quantifier for A and B.
2. **Internal independence.** Negate either claim while holding the other fixed.
3. **Viability.** Give each corner a serious motivation. Distinguish a documented position from a possible model invented to test the question.
4. **Purity.** No extra claims when combining or denying the two predicates. The expanded answer must pass the same test.
5. **Geometry.** Explain why each diagonal differs twice and each edge once. Have readers judge similarity without showing the square.
6. **External independence.** Try to change just this answer in a coherent world. Record any other answer that must change.
7. **Discrimination.** Reclassify real systems independently, then measure coverage and contribution to distances. A distinction can matter even when all profiles remain unique without it.
8. **Accessibility.** Ask a newcomer to restate both commitments and predict how the answer changes in a contrasting example.
9. **Metaphysical scope.** Changing only how someone learns a truth or what they ought to do should leave the answer intact.

This pass tests conceptual feasibility. Reviewer agreement, human comprehension and the geometry of the new profiles remain unmeasured. An explicit double denial is 00. Silence, a rejected premise, a dispute or a missing referent remains unscored during review. A system denying *any* ultimate ground must not automatically acquire a series of 00 answers.

## How much of v1.9 can a merger preserve?

Each old pair has four bits. Keep one from each dimension and drop the other two, leaving six other dimensions intact and all retained bits equally weighted. This gives four mixed trials per pair, plus two single-dimension deletion controls. For each system compare its complete set of nearest other systems, ties included, with the original. Eligibility requires four occupied new corners and 40 distinct full profiles. This deliberately strict criterion diagnoses the old encoding. A coherent unoccupied corner remains acceptable in a new candidate.

| v1.9 subjects | Occupied combinations / 16 | Eligible mixed trials / 4 | Changed neighbor sets / 40 across mixed trials |
|---|---:|---:|---:|
| Dynamics × Teleology | 15 | 0 | 22–30 |
| Character × Divinity | 12 | 2 | 16–28 |
| Character × Teleology | 14 | 2 | 19–24 |
| Teleology × Divinity | 11 | 1 | 19–28 |
| Manifestation × Divinity | 13 | 2 | 8–31 |
| Topology × Manifestation | 12 | 4 | 8–27 |

Run `node docs/review-2026/taxonomy-2.0/merge-test.js --details` for all 168 trials, including controls. A/B follow the first/second digits of [the scorer](../../../js/distance-calc.js). The recoverable count is a separate upper bound on reconstructing the original pair *from the merged answer alone*. A four-way decoder can return only four distinct old pairs, so even an unrestricted encoding recovers at most the four largest cell counts combined. That is 19/40 for Dynamics × Teleology. A new square could capture a better distinction and still lose information by this test. Changes in proximity are differences to inspect, not errors.

## Disposition of the 13 candidates

| Candidate | Decision | Main reason and cost |
|---|---|---|
| Ontology | Draft 1 | Mind and matter can be aspects of one thing. Both cannot require two substances. |
| Unity and Multiplicity | Draft 2 with Foundationality | Replace the count of things with the question of what depends on what. Lose a direct count of substances. |
| Relationality | Challenger 9 | Distinguish constitution through relations from dependence on a foundation. Test for overlap with 2 and 3. |
| Foundationality | Test inside 2 | Absence of a foundation is important. Repeating a general question about fundamentality could penalize the same rejection more than once. |
| Modality | Draft 4 | Separate variation in principles from variation in what occurs given those principles. |
| Manifestation | Draft 3 | Distinguish dependent manifestation from the ultimate standing of difference. Keep perception accuracy outside the question. |
| Dynamics | Draft 5 | Preserve endurance and becoming. Exclude discreteness and perfection. |
| Temporality | Retain passage in 5, defer temporal extent | Existence of past and future is a different issue. A growing universe and an all-times universe with a moving present can agree on passage. |
| Causality | Draft 6 with Agency | Ask about sources of productive power. Does not settle the status of laws, causal direction or determinism. |
| Teleology | Draft 7 | What an activity is for can vary independently of how it occurs. |
| Agency | Test inside 6 | Keep irreducible action. Lose the specific question of whether the ultimate is a person. |
| Divinity / Transcendence | Draft 8 | Within and beyond the natural order are distinct from causal agency. Test the scope of “divine.” |
| Axiology | Challenger 10 | Preserve metaphysical value if it adds distinctions beyond purpose and divinity. Exclude judgments of right action. |

## Eight drafts and two challengers

Each row of examples below goes in the order **A only · B only · Both · Neither**. These are conceptual witnesses built for testing, not attributions to named schools. An intelligible example is only the first hurdle.

### 1. Mind and matter

**A** Some physical feature is basic. **B** Some experiential feature is basic.

Physical fields with derivative experience · experience with a derivative physical order · a reality with two basic aspects · a neutral basis from which both derive.

**Test.** Keep a neutral foundation distinct from a refusal of foundations using 2. Test whether “basic” means absolutely ungrounded or irreducible to the other aspect. A neutral basis can make the answers to those two formulations differ. Do not switch senses between questions without warning.

### 2. The whole and its parts

**A** The concrete world as a whole exists in its own right. **B** At least one proper part of the world exists in its own right. Here “in its own right” means independent of a more basic concrete ground. It says nothing about prior causes.

A basic whole with dependent parts · basic constituents with a derivative whole · an independently basic whole alongside basic constituents · endless dependence with no basic concrete entity.

**Hard case.** Both requires a reason to posit an independently basic whole alongside independently basic parts. An emergent whole fully grounded in its parts fails A, even if it has surprising properties. Neither also admits a world grounded only in something outside the proposed domain. One basic part plus derivative surroundings satisfies B without requiring a plurality of basic things. A theory denying that there is any concrete whole may challenge the premise. Compare [priority and existence monism](https://plato.stanford.edu/entries/monism/) and [kinds of independence](https://plato.stanford.edu/entries/fundamentality/).

**Rival.** A single order is irreducible / a plurality of individuals is irreducible. Test the rival on a basic whole with dependent but real parts. If the new Both corner lacks credible support, retain the rival for testing and record foundations separately. Do not score both formulations.

### 3. Manifestation

**A** The diversity of phenomena belongs to reality even at the ultimate level. **B** Reality has a positive ultimate nature that goes beyond the differences and relations among phenomena. “Positive” means something can be affirmed about what it is, without implying goodness, separation or a second world.

- **A only.** The differentiated world is real through and through. Its differences and relations exhaust what is ultimately real.
- **B only.** Reality has a definite ultimate nature. The differences we encounter hold only conventionally.
- **Both.** The world’s diversity is ultimately real, and that diversity expresses a nature that its differences and relations do not exhaust.
- **Neither.** No phenomenal distinction has ultimate standing, and there is no further positive ultimate nature behind or within those distinctions. Ordinary distinctions can still function.

**A test within Mahāyāna.** Every reviewer rated Relationalism a clear fit for both Huayan and Madhyamaka. Keep that shared insight visible. Compare [Fazang on One Mind](https://plato.stanford.edu/entries/buddhism-huayan/) with [a nonfoundational reading of Nāgārjuna](https://plato.stanford.edu/entries/nagarjuna/). Fazang's account makes Both worth testing. Does interpenetration preserve distinctions *ultimately*, and does One Mind exceed their relational pattern? Distinctness by itself proves neither point. For Nāgārjuna, Neither is plausible if both commitments are denied. If a reading rejects the demand for an ultimate description, leave it unscored. Emptiness does not make ordinary phenomena nonexistent.

The proposed diagonal would make these readings maximally different on this dimension. Ask reviewers to justify BOTH disagreements independently. If only B differs, they are adjacent. If the only contrast is vocabulary, retire the distinction. [Yogācāra’s three natures](https://plato.stanford.edu/entries/yogacara/) test whether “phenomena” names dependent experience or an imagined division between independent subject and object. [Śaṅkara](https://plato.stanford.edu/entries/shankara/) tests whether B only accidentally denies ordinary reality. A reality consisting entirely of differentiated events is the control for A only.

### 4. Necessity and contingency

**A** The basic principles governing the concrete world could have differed. **B** With the actual principles unchanged, a different concrete history was genuinely possible. Use the same sense of metaphysical possibility throughout. Principles exclude particular initial conditions and descriptions that simply list everything that happens.

- **A only.** Other principles are possible. The actual principles select a unique history.
- **B only.** The principles are necessary but allow several histories.
- **Both.** The principles could differ, and even these principles allow several histories.
- **Neither.** No alternative principles or history are possible.

**Test.** A deterministic rule with two possible initial states permits two histories. A unique history requires more than determinism. Ask whether the laws also fix a boundary condition by principle. Test a timeless world using “complete arrangement” in place of “history.” A view without a distinction between laws and facts may resist this square. [Determinism](https://plato.stanford.edu/entries/determinism-causal/) and [Spinoza’s modal metaphysics](https://plato.stanford.edu/entries/spinoza-modal/) give the relevant contrasts. Our v1.9 description suggests the strong reading. Interpretations of the necessity of finite modes differ.

### 5. Persistence and passage

**A** Some things persist as the very same subjects through time, beyond a succession of related stages. **B** Time objectively passes. Becoming present is a real feature of events.

An enduring object in a fixed temporal order · successive momentary events genuinely become present · the same subject endures as time passes · a fixed arrangement of event stages with no moving present.

**Test.** A static timeline can contain differences between dates. Ask specifically about passage. A timeless view and a static timeline may agree here for different reasons. Contrast the separate [existence of past and future events](https://plato.stanford.edu/entries/time/) with passage. The past/future square permits past only, future only, both and neither, assuming an existing present. Require a serious motivation for the future-only wing and enough catalogue coverage before spending a second question on time.

### 6. Causal powers

**A** At least some agents have an irreducible power to bring about events by acting. **B** At least some non-agent processes or things have an irreducible power to produce effects. “Irreducible” here concerns *how effects are produced*, not whether the bearer depends on something to exist.

- **A only.** A divine agent directly produces every event. Fire has no power to burn cotton.
- **B only.** Fire has real causal powers. The actions of agents are fully explained by non-agent processes.
- **Both.** Fire can produce burning and at least some agents can initiate effects in their own right.
- **Neither.** There are patterns of succession but no productive powers over and above the pattern.

Use the [strong occasionalist](https://plato.stanford.edu/entries/occasionalism/) as one possible A-only witness. The definition does not require God. Test [agent causation](https://plato.stanford.edu/entries/agency/) against an event-causal theory of action. Treat the regularity model as constructed. A law can describe a pattern or govern events, so specify whether a governing law counts as a productive non-agent principle. A minimal agent might initiate an action without consciousness. Ask for a criterion distinguishing this from an ordinary non-agent power before treating that as established.

**Cost.** This tests productive agency at any level. It cannot distinguish an intentional creator from a universe of finite agents with the same kinds of powers. Test a rival question about cosmic agency if that loss changes important comparisons.

### 7. Ends in nature

**A** Reality as a whole is directed toward an end. **B** Some natural beings have ends of their own independently of anyone assigning them a function.

A designed universe of purely instrumental parts · living things with intrinsic ends in an aimless cosmos · cosmic direction alongside beings with their own ends · no cosmic or intrinsic ends.

**Test.** Ordinary personal projects do not suffice for B. [Aristotle on final causes](https://plato.stanford.edu/entries/aristotle/) makes a good test of B without inferring design. Leave his A to a separate reading. Hold the causal powers of a seed constant while asking whether its mature form helps explain its development as an end or is simply the result. If B becomes synonymous with any regular tendency, rewrite.

### 8. Divinity

**A** Something divine is present within the natural order. **B** Something divine exists beyond that order.

Divinity wholly within nature · a wholly transcendent divinity · an immanent and transcendent divinity · no divinity in either domain.

**Test.** A creator can cause effects within the world while remaining outside it. Mere causal influence does not count as presence. A divine reality beyond nature can be impersonal. Define the scope of divine language before scoring non-theistic traditions. Keep an impersonal nondivine foundation distinct from God and an angry god distinct from a benevolent one. Compare a universe containing nonintervening gods with a godless world. See [Epicurus](https://plato.stanford.edu/entries/epicurus/).

### 9. Challenger • What makes a thing what it is?

**A** What a thing is can depend essentially on its relations to other things at the same time. **B** What a thing is can depend essentially on its origin. In each case, at least one such thing suffices.

A position identified solely by its role in a network · an individual fixed by its origin but free to change every current relationship · something requiring both its origin and a continuing role · individuals whose identities require neither.

**Test.** This is narrower than asking whether relations are fundamental. A node in a graph or an institutional role is an analogy, not evidence that the world works that way. Compare two internally identical entities with different origins, then two with their current positions exchanged. If respondents hear only practical identification, the question fails metaphysical specificity. Compare with the rival intrinsic/relational basis square, where Neither risks repeating a rejection of foundations. Do not quietly treat origin as the same issue as ongoing change.

### 10. Challenger • Value

**A** Some features of existence are good in themselves, independently of anyone approving of them. **B** Some features of existence are bad in themselves, independently of anyone disapproving of them.

Intrinsic goodness with evil understood as lack · intrinsic badness with apparent goods understood as relief · irreducible goods and evils · neither intrinsic good nor intrinsic evil.

**Test.** These are models, not whole-school labels. Hold fixed a universe without cosmic ends. Compare one in which suffering is bad in itself with one in which its badness consists in aversion. If the question mainly differentiates ethical theories or tolerance for suffering, cut it. This version loses the older claim about the overall character of existence.

## Attempts to pull the questions apart

These are constructed contrasts. Hold the listed feature fixed and change one other claim. No assertion that everything else in the two philosophies is identical is needed.

| Hold fixed | Change | Implication for the quiz |
|---|---|---|
| One underlying consciousness | Its many forms express real differentiation, or the differences are conventional only | The number of grounds does not by itself settle Manifestation. |
| An appearance of diversity grounded in an undifferentiated reality | The ground is revered as divine, or has no divine status | If only the attitude toward it changes, Divinity must give the same answer. Require a difference in what exists. |
| One transcendent creator, one cosmic end, no intrinsic ends in the parts | The creator directly brings about every effect, or also gives fire genuine productive power | 6 can change from A only to Both while 7 and 8 stay A only and B only respectively. Derived existence of fire does not settle its causal efficacy. |
| Impersonal causal powers, no agent with a special causal power | A natural development is directed toward a mature form, or the same outcome is simply the effect of earlier states | 7 can change while 6 stays fixed, unless powers are defined as intrinsically purposive. |
| A single history given initial state and laws | Other initial states are possible, or principles require exactly this state | 4 can change while determinism holds. |
| All times are equally real | There is a moving objective present, or no privileged present | 5 can change without a change in what times exist. |
| The same temporal sequence, with no intrinsic ends | The sequence is a brute regularity, or reflects real non-agent powers | 6 can change without changing 5 or 7. |

**Several implications still need work.** If “basic” always means absolutely ungrounded, a rejection of all grounds forces a double denial in 1 as well as 2. If any real difference automatically counts as an irreducible plurality of individuals, 3A would force the plurality claim in the rival version of 2. If exercising agency requires experience, 6A implies the existence of experience, but it implies **basic** experience only with a further premise. Test each implication separately. These are reasons to review the propositions in context, beyond just checking whether all four corners can be filled in isolation.

## What to ask in the next review

For each candidate, collect the two truth judgments separately, the decisive passage for each, the strongest rival reading, and one minimally different worldview for each edge. Require a positive reason for both denials. For new subjects leave unsupported answers open. Even unanimous partial fits count separately from clear fits.

Compare the eight-question draft with the two nine-question variants and the ten-question variant on the **same** cases. Start with the forty systems and add test readings of Aristotle, a regularity theory, a theory of irreducible powers, priority monism and a structural account. Keep test cases separate from proposals to add public entries. Compare clear coverage, disagreements, collisions, changes in complete tied neighborhoods and whether readers can explain why diagonal opposites differ. Inspect results on the same fully supported subset and publish the missing counts. No unsupported imputations to make a short version win.

**First decisions.** Can 3 distinguish two Buddhist readings for independent reasons? Can 4 express necessity without turning every determinist into a necessitarian? Can 6 distinguish an occasionalist from a theist who affirms natural powers while 7 and 8 stay fixed? Can 2 admit a defensible Both? These are the four tests most likely to change the proposed structure.
