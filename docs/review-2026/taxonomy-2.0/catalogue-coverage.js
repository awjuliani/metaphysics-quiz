// Editorial screen, not a scoring change. Run from this directory with the
// archived ballots present. The hand-assessed gaps refer to the v2 explanations.
'use strict';
const assert = require('node:assert/strict');
const systems = require('../../../studies/v2/original/systems.json');
const dimensions = require('../../../data/v2/dimensions.json');
const explanations = require('../../../studies/v2/original/explanations.json');
const scoring = require('../../../js/scoring-v2')(dimensions);
const axes = dimensions.map(d=>d.id);
const label = k=>dimensions.find(d=>d.id===k).label;
const reviewers = ['codex','claude','gemini'];
const reports = reviewers.map(id=>{
    const first = require('./classification/responses/'+id+'.json').systems;
    const next = require('./classification-t5/responses/'+id+'.json').systems;
    return systems.map(({id:s})=>({...first[s]?.dimensions,...next[s].dimensions}));
});
// Each list identifies the extra premises I would ask an editor to substantiate.
// The absence of a flag indicates a defensible route, not universal agreement.
const screen = {
    'abhidharma': ['goodness', 'A route out of suffering does not decide the intrinsic value of the foundation or order. The analysis of conditioned factors is substantial.'],
    'absolute-idealism': ['', 'Spirit, development and reconciliation provide a connected account. Calling Spirit mind and relating recognition to all things are broad translations.'],
    'advaita-vedanta': ['', 'Distinguishing appearance from ultimate reality supports the answers. The mixed modal answer and the level at which design applies are interpretive.'],
    'analytic-panpsychism': ['dynamics modality purpose goodness harmony', 'The intrinsic character of matter does not fix what persists, which laws could vary, natural ends, cosmic value or the role of accord. The secular restriction is an additional scope choice.'],
    'aristotelianism': ['', 'Substances, form, ends and the unmoved mover give independent support. Dependence for motion and dependence for existence remain distinct.'],
    'asharism-occasionalism': ['', 'The specific al-Ghazālī reading supplies a creator, a view of causation and an account of order. Extending this to all Ash’arites would require more.'],
    'avicennism': ['', 'The causal order, Necessary Existent and providence are a rich basis. Universal necessitation and personal will are contested interpretations of positive doctrines.'],
    'holographic-monism': ['modality purpose divinity goodness harmony', 'The relation of the whole to its expressions does not settle possible alternatives, inner ends, divinity, value or whether accord has priority. The first four questions capture the account well.'],
    'cartesian-dualism': ['harmony', 'Instituted mind–body coordination does not establish the status of all harmony and conflict. Retain the wider Cartesian reading.'],
    'taoism': ['modality', 'Regular return and spontaneous action leave the necessity of facts unclear. The account of natural order supports a distinctive profile.'],
    'deism': ['ontology structure modality', 'A maker’s intelligence does not by itself settle its substance. The planetary example assumes a priority of bodies over relations. Alternative creations need support in Paine.'],
    'dialectical-materialism': ['', 'Engels supplies connected claims about matter, change, internal tension and ends. The council identified all three core answers in the same order.'],
    'dvaita-vedanta': ['modality', 'Enduring differences and divine rule leave the scope for alternative events unclear. The pluralism and dependence claims are strong.'],
    'eleatic-monism': ['divinity goodness', 'A goddess narrating the poem settles neither the divinity of Being nor its denial. Completeness alone does not establish or exclude goodness. Indivisibility does support the revised Harmony answer.'],
    'epicureanism': ['goodness', 'Individual pleasure as a good needs a separate argument about ultimate value. Atoms, void and the swerve do substantial independent work.'],
    'evolutionary-theism': ['', 'The personal Omega, development and union provide a broad account. The explicitly Christian scope matters to the Purpose answer.'],
    'gnosticism': ['modality', 'Sophia acting alone need not mean she could have done otherwise. The Secret Book of John supplies a detailed cosmology despite difficult translations.'],
    'heracliteanism': ['modality purpose', 'Measures of change leave open necessity of every fact and whether steering implies an end. Fragmentary evidence still supports a distinctive account of opposites.'],
    'hermeticism': ['', 'The Poimandres reading supplies a definite hierarchy, account of mind and cosmic order. Fate and liberation require care when translated into modality.'],
    'huayan': ['modality goodness', 'Dependence alone does not establish modal variation. Mutual inclusion as a basis for compassion needs a bridge to inherent goodness of the whole.'],
    'jainism': ['goodness', 'Karmic bondage and an individual soul’s perfection leave the value of the whole open. Souls, matter and an independent cosmos are well represented.'],
    'kashmir-shaivism': ['', 'Creative consciousness and its real expressions support a rich interpretation. The source and the unfolding of purpose can be difficult to separate.'],
    'lurianic-kabbalah': ['modality', 'A role for people in repair does not by itself establish that events could differ. The account of creation, fracture and repair supplies positive commitments.'],
    'madhyamaka': ['', 'The recurring Neither answers are argued from dependent arising and emptiness. Many instances of Neither are not by themselves a symptom of missing evidence.'],
    'metaphysical-pessimism': ['', 'The limits on predicates about Will follow from the distinction between Will and representation. Suffering is expressed imperfectly by Conflict.'],
    'monadology': ['', 'Simple substances, harmony, divine choice and possible worlds supply directly connected claims. The scope of divine presence is an interpretation.'],
    'neo-confucianism': ['modality', 'One enduring pattern expressed through changing qi does not settle which facts had to be so. Pattern and cultivation support the core.'],
    'neoplatonism': ['modality', 'Individual responsibility is consistent with more than one view of contingency. The One, Intellect and Soul anchor the rest.'],
    'new-materialism': ['modality goodness', 'A variable outcome falls short of the contingency of every law. Helpful and harmful effects leave cosmic goodness open. Activity distributed across material arrangements is the defining contribution.'],
    'platonism': ['modality', 'The limits of embodying Forms do not alone establish contingency. The Republic and Timaeus together support a wider account than the listed title suggests.'],
    'process-philosophy': ['', 'Events, eternal possibilities, aims and divine participation form a system. The mental pole is broader than the everyday sense of consciousness.'],
    'pure-land-buddhism': ['modality purpose goodness', 'Assurance under the vow does not settle necessity in general. A salvific aim does not settle natural purposes. The explanation leaves the goodness of the whole order open. Use Shinran explicitly.'],
    'samkhya': ['modality goodness', 'Varied lives do not alone establish contingency. A role for bondage and liberation leaves the value of reality as a whole open.'],
    'sartrean-existentialism': ['harmony', 'A conflict between freedoms does not establish cosmic opposition. Being-in-itself and being-for-itself give a substantive, if imperfect, reading of the mind–matter question.'],
    'scientific-materialism': ['structure modality', 'The priority of things or interactions needs a separate argument. Leaving alternatives open is weaker than affirming universal contingency. Carroll’s other work helps with the second issue.'],
    'spinozism': ['', 'Substance, attributes, necessity and immanence are closely connected. The ontology dispute concerns the relation of substance to attributes.'],
    'stoicism': ['', 'Fate, providence and divine reason supply a broad reading. Translating a bodily Logos as a separate mental aspect is debatable.'],
    'subjective-idealism': ['', 'Perceived ideas, active spirits and divine coordination provide connected claims across the questionnaire.'],
    'classical-theism': ['', 'Aquinas now supplies a specific reading. Treating divine intellect as Mind is an analogy. The Trinity matters for Structure.'],
    'transcendental-empiricism': ['modality goodness', 'Novelty does not entail the contingency of every fact. Difference supplying no standard does not rule out value at the level of the whole.'],
    'theistic-vedanta': ['modality', 'The reality of distinct agents within Brahman leaves the status of alternative choices open. The world as body makes the unity claim distinctive.'],
    'yogacara': ['modality goodness', 'Variable karmic results do not settle modal necessity. Mixed consequences do not decide cosmic goodness. Treat mind-only as a specific reading.'],
    'zero-ontology': ['ontology structure modality purpose divinity character goodness harmony', 'A physical formalism leaves intrinsic nature and structural priority open. Uniqueness of the total is an additional conjecture. Cancellation alone cannot decide ends, divinity, agency, value or conflict.'],
    'zoroastrianism': ['', 'The chosen dualistic reading offers origins, conflict, eventual renewal and a place for choice. It needs more precise textual attribution than the whole Avesta.']
};
assert.deepEqual(Object.keys(screen).sort(),systems.map(s=>s.id).sort());
const rows=systems.map((s,i)=>{
    const [keys,note]=screen[s.id];
    const open=keys?keys.split(' '):[];
    assert(open.every(k=>axes.includes(k)) && new Set(open).size===open.length);
    const oldGaps=[], unknown=[];
    for(const k of axes) {
        assert.equal(explanations[s.id][k].value,s.profile[k]);
        const statuses=reports.map(r=>r[i][k].status);
        if(!statuses.includes('fit')) oldGaps.push(k);
        if(statuses.includes('unknown')) unknown.push(k);
    }
    return {s,open,note,oldGaps,unknown};
});
const list=keys=>keys.map(label).join(', ')||'–';
const table=(headers,body)=>{
    for(const row of [headers,headers.map(()=>'---'),...body]) console.log('| '+row.join(' | ')+' |');
    console.log('');
};
console.log('# Coverage register · 44 current T5 entries\n');
console.log('[Findings and method](catalogue-coverage.md) · [Catalogue](../../../studies/v2/original/systems.json) · [Explanations](../../../studies/v2/original/explanations.json)\n');
console.log('Open is my assessment of where the current explanation needs a substantive extra premise. Historical columns count dimensions with no unqualified fit from any reviewer, and list dimensions with at least one explicit unknown. These measures describe different things. A dash means no flags under that test.\n');
table(['System','Open','Questions to substantiate','No clear fit in old votes','Any old unknown','Editorial assessment'],
    rows.map(r=>[r.s.name,r.open.length,list(r.open),r.oldGaps.length,list(r.unknown),r.note]));
console.log('## By question\n');
const tally=(field,k)=>rows.filter(r=>r[field].includes(k)).length;
table(['Dimension','Open now','No clear fit in old votes','Any old unknown'],axes.map(k=>
    [label(k),tally('open',k),tally('oldGaps',k),tally('unknown',k)]));
console.log('## Differences after setting the open questions aside\n');
const same=[];
for(const [i,r] of rows.entries()) for(const t of rows.slice(i+1)) {
    const diff=scoring.compare(r.s.profile,t.s.profile).differences.filter(d=>d.distance);
    const shared=diff.filter(({id})=>!r.open.includes(id)&&!t.open.includes(id));
    if(!shared.length) same.push([r.s.name,t.s.name,list(diff.map(x=>x.id))]);
}
const n=rows.filter(r=>r.open.length===0).length;
console.log(n+' entries have no open flags. '+rows.reduce((a,r)=>a+r.open.length,0)+' of 484 explanations are flagged. Comparing each pair only on dimensions unflagged for both entries leaves '+same.length+' of 946 pairs without a remaining difference.\n');
if(same.length) table(['First','Second','Differences set aside'],same);
console.log('[Return to the coverage review](catalogue-coverage.md)');
