// Offline thought experiment. Run node docs/review-2026/taxonomy-2.0/cornerstones.js
// to print the tables. No changes to the quiz, map, published bundles or scoring.
'use strict';
const assert = require('node:assert/strict');
const dimensions = require('../../../data/v2/dimensions.json');
const systems = require('../../../studies/v2/original/systems.json');
const scoring = require('../../../js/scoring-v2')(dimensions);
const {models, series} = require('../../../scripts/ai-v2').originalReport();
const dm = 'dialectical-materialism';

// One existing answer from each profile. Asterisk flags an indirect proxy.
// An optional additional answer preserves the narrower commitment for the
// narrower tests only. It still incurs its normal square distance.
const initial = {
    'abhidharma': ['unity', 'Experience resolves into many distinct factors, with no single enduring self behind them.'],
    'absolute-idealism': ['unity', 'Hegel’s whole comes to know itself through real differences within it. A featureless One would miss the point.'],
    'advaita-vedanta': ['unity', 'The apparently separate self is ultimately identical with Brahman.'],
    'analytic-panpsychism': ['ontology', 'Even elementary physical things have an experiential side. Dualists can share this answer for very different reasons.'],
    'aristotelianism': ['purpose', 'The end toward which an acorn develops comes from the kind of living thing it is.', 'Both'],
    'asharism-occasionalism': ['purpose', '*God acts directly in every event. Intention is the nearest available answer to a claim about who causes events.'],
    'avicennism': ['modality', '*The chain of dependent beings leads to the Necessary Existent. The quiz makes the stronger claim that the entire order is necessary.', 'Both'],
    'holographic-monism': ['manifestation', 'The visible order really unfolds from a deeper order in which seemingly separate things are enfolded.'],
    'cartesian-dualism': ['ontology', 'Thinking and extension are irreducible to each other.'],
    'taoism': ['harmony', '*Opposites complement one another in the working of the Way. The quiz can only hint at spontaneous, unforced order.', 'Both'],
    'deism': ['divinity', '*The maker is distinct from the world. The answer leaves open the extent of later divine intervention.'],
    'dialectical-materialism': ['harmony', 'Internal opposition drives development. This picks out the dialectical part among nearby materialisms. Matter is the strongest rival.', 'Both'],
    'dvaita-vedanta': ['unity', 'The differences among God, individual souls and matter survive liberation.', 'Both'],
    'eleatic-monism': ['dynamics', 'Real being cannot come into being, change or pass away.'],
    'epicureanism': ['ontology', 'Even the soul is composed of atoms.'],
    'evolutionary-theism': ['purpose', 'Evolution has a direction of its own and is drawn toward union in Christ.'],
    'gnosticism': ['goodness', 'In the Secret Book of John the goodness of the highest source contrasts with the flawed order of creation.'],
    'heracliteanism': ['harmony', 'A bow holds together by opposing pulls. Remove the tension and you lose the unity it produces.'],
    'hermeticism': ['ontology', 'Divine Mind precedes and orders the elements of the cosmos in the Poimandres.'],
    'huayan': ['structure', 'Each thing is what it is through its connections with all the others.', 'Both'],
    'jainism': ['unity', 'Liberated souls retain their distinct identities.', 'Both'],
    'kashmir-shaivism': ['ontology', 'The entire world is an expression of the creative power of consciousness.'],
    'lurianic-kabbalah': ['harmony', '*Rupture and repair both reach into divine life. The square captures the tension but loses the story of restoration.'],
    'madhyamaka': ['manifestation', 'All things depend on conditions. Treating emptiness as an ultimate substance would undo the insight.'],
    'metaphysical-pessimism': ['harmony', '*The same Will struggles against itself in its many expressions. The quiz misses the suffering of endless striving.', 'Both'],
    'monadology': ['unity', 'Reality consists of many distinct centers of perception. Their coordination preserves their individuality.', 'Both'],
    'neo-confucianism': ['structure', '*For Zhu Xi, patterns of relationship help constitute things. This leaves out the vital activity that embodies the pattern.', 'Both'],
    'neoplatonism': ['ontology', 'The One is prior even to Intellect, and therefore deeper than either mind or matter.'],
    'new-materialism': ['dynamics', '*For Bennett, seemingly stable bodies are temporary formations of active matter. The activity of matter is the harder idea to capture.', 'Both'],
    'platonism': ['goodness', 'The Good grounds intelligibility and being. The ordered cosmos also expresses goodness. The first claim bears more weight here.', 'Foundation'],
    'process-philosophy': ['structure', 'For Whitehead, an event comes into being by taking other events into itself. This expresses process better than denying every permanence.', 'Both'],
    'pure-land-buddhism': ['character', '*For Shinran, formless reality reaches beings as Amida’s personal compassion. Trust in the vow lies outside this quiz.'],
    'samkhya': ['ontology', '*Pure witnessing awareness and material nature are independent. Everyday thinking falls on the side of nature here.'],
    'sartrean-existentialism': ['modality', 'Existence is contingent. No prior necessity explains why we are here.'],
    'scientific-materialism': ['ontology', 'Conscious experience itself has a wholly physical basis.'],
    'spinozism': ['modality', 'Everything follows from God or Nature. Even one genuinely contingent fact would challenge this reading.'],
    'stoicism': ['divinity', 'Divine reason runs through and organizes the cosmos from within.', 'Both'],
    'subjective-idealism': ['ontology', 'For Berkeley, minds and what they perceive suffice. A material substrate does no work.'],
    'classical-theism': ['manifestation', 'Created things really exist and depend on God for their existence at every moment.'],
    'transcendental-empiricism': ['dynamics', 'Stable identities emerge through processes of differentiation. Becoming has priority.'],
    'theistic-vedanta': ['unity', 'Souls and the world retain their distinct identities within the single living whole of Brahman.'],
    'yogacara': ['ontology', 'On the catalogue’s reading, the objects of perception arise within consciousness.'],
    'zero-ontology': ['unity', '*A single total state can contain real local differences. The crucial claim of zero net information has no corner.'],
    'zoroastrianism': ['harmony', 'A real destructive opposition confronts the good order of creation. The eventual victory of good matters too.']
};
// Among equally good matchings by number of first choices, select the
// remaining answers editorially. Keep these fixed across all scoring tests.
const substitutions = {
    'abhidharma': ['harmony', '*Factors can support or hinder one another as conditions change. Neither tendency governs every event.'],
    'absolute-idealism': ['divinity', 'Spirit expresses itself in nature and human history while exceeding any one of those expressions.'],
    'analytic-panpsychism': ['divinity', '*The catalogue’s secular reading treats experience as a natural feature of matter. Other panpsychists could accept divinity.'],
    'avicennism': ['structure', '*A thing has a nature we can describe before we ask what causes it to exist. The answer misses the full distinction between essence and existence.'],
    'holographic-monism': ['ontology', 'Observer and physical world unfold from a deeper, undivided order.'],
    'epicureanism': ['purpose', 'Natural forms can arise through the movement of atoms without any goal guiding their formation.'],
    'heracliteanism': ['goodness', '*What looks bad from a local perspective can have a place in the good order of the whole.'],
    'hermeticism': ['character', 'In the Poimandres, divine Mind chooses to create and reveals its purposes to the human listener.', 'Both'],
    'jainism': ['goodness', '*A soul can attain perfection, yet even good actions can bind it through karma. The cosmos as a whole carries no guarantee of goodness.'],
    'kashmir-shaivism': ['structure', 'Things and their relations arise together through the creative activity of consciousness. Both depend on something deeper.'],
    'lurianic-kabbalah': ['structure', '*The vessels that receive divine light and the ways they connect both shape the world. This captures only part of the story of rupture and repair.'],
    'madhyamaka': ['dynamics', 'Treating either persistence or change as ultimate assumes something with a fixed identity. Emptiness challenges that assumption.'],
    'metaphysical-pessimism': ['modality', '*The Will lies outside the framework in which we explain events and imagine alternatives. This leaves out the suffering of endless striving.'],
    'monadology': ['modality', 'Leibniz distinguishes necessary truths from the contingent facts of the world God chose among possible worlds.'],
    'neo-confucianism': ['character', '*For Zhu Xi, the guiding pattern of Heaven works through things without a separate agent making decisions.'],
    'neoplatonism': ['character', 'The One precedes even Intellect. Calling it personal or impersonal would confine it to a distinction it exceeds.'],
    'process-philosophy': ['manifestation', 'God and the world depend on each other. Neither provides a self-sufficient foundation for the other.'],
    'samkhya': ['dynamics', 'Witnessing awareness remains unchanged while nature undergoes real transformations.'],
    'transcendental-empiricism': ['unity', 'On this reading of Deleuze, difference comes before the division into one whole or many separate things.'],
    'yogacara': ['manifestation', '*Seemingly independent objects are projections of consciousness. Calling consciousness a final ground goes further than this reading warrants.'],
    'zero-ontology': ['manifestation', '*The proposed zero balance describes the physical world as a whole. No separate foundation has to produce it.']
};
const choices = {...initial,...substitutions};
assert.deepEqual(Object.keys(choices).sort(), systems.map(s => s.id).sort());
const anchors = systems.map(({id, name, profile}) => {
    const [axis, why, also] = choices[id];
    const value = profile[axis];
    const d = dimensions.find(d => d.id === axis);
    const label = v => d.options.find(o => o.value === v).profile_label;
    if (also) assert.equal(scoring.dimensionDistance(axis, value, also), 1);
    return {id, name, axis, value, also, why, title: d.label + ' · ' + label(value), extra: also && label(also)};
});
const log = console.log;
function table(head, rows) {
    log('| ' + head.join(' | ') + ' |');
    log('|' + head.map(() => '---').join('|') + '|');
    for (const row of rows) log('| ' + row.join(' | ') + ' |');
    log('');
}
const ordered = dimensions.flatMap(d => d.options.map(o => {
    const matches = anchors.filter(a => a.axis === d.id && a.value === o.value);
    assert.equal(matches.length, 1, d.id + '/' + o.value + ' must occur exactly once');
    return matches[0];
}));
assert.equal(ordered.length, systems.length);
log('## The 44 unique cornerstones\n');
log('Each group of four rows covers one dimension in quiz order. Each system appears once. † marks an indirect fit.\n');
table(['Dimension', 'Corner', 'System', 'Why this fits'], ordered.map(a =>
    [...a.title.split(' · '), a.name, a.why.replace(/^\*/, '† ')]));
log('### Assignment checks\n');
log(ordered.length + ' systems · ' + new Set(anchors.map(a=>a.title)).size +
    ' unique corners · ' + anchors.filter(a=>a.why.startsWith('*')).length + ' indirect fits.\n');

// Maximum bipartite matching, optionally locking one choice.
function match(lock, axis) {
    const held = new Map();
    const key = (s,d) => d + '/' + s.profile[d];
    if (lock) held.set(key(lock,axis),lock);
    function place(s, seen) {
        for (const d of Object.keys(s.profile)) {
            const k = key(s,d);
            if (seen.has(k) || (lock && held.get(k) === lock)) continue;
            seen.add(k);
            if (!held.has(k) || place(held.get(k),seen)) {
                held.set(k,s);
                return true;
            }
        }
        return false;
    }
    for (const s of systems) if (s !== lock) place(s, new Set());
    return held;
}
log('Maximum distinct assignments using any existing answer per system is ' + match().size + '. The following systems have at most two options across all perfect assignments.\n');
for (const s of systems) {
    const possible = Object.keys(s.profile).filter(d => match(s,d).size === systems.length);
    if (possible.length <= 2) log('- ' + s.name + ' · ' + possible.map(d => d + ' / ' + s.profile[d]).join(' or '));
}
log('');
// Start with a perfect assignment. A directed edge i -> j means i can
// take j's assigned answer. A negative cycle trades answers for a net gain.
// Optimality follows because permutations decompose into disjoint cycles.
const perfect = match();
assert.equal(perfect.size, systems.length);
const assignment = systems.map(s => [...perfect].find(([,t])=>s===t)[0]);
const targets = systems.map(s => {
    const axis = initial[s.id][0];
    return axis + '/' + s.profile[axis];
});
const cost = (i, k) => Number(k !== targets[i]);
const edges = systems.map(s=>Object.entries(s.profile).map(([d,v])=>d+'/'+v));
const ids = systems.map((_,i)=>i);
while (true) {
    const dist = ids.map(()=>0), prev = [];
    let changed;
    for (const pass of ids) {
        changed = undefined;
        for (const i of ids) for (const k of edges[i]) {
            const j = assignment.indexOf(k);
            const next = dist[i] + cost(i,k) - cost(i,assignment[i]);
            if (next >= dist[j]) continue;
            dist[j] = next;
            prev[j] = i;
            changed = j;
        }
        if (changed === undefined) break;
    }
    if (changed === undefined) break;
    for (const step of ids) changed = prev[changed];
    const old = [...assignment];
    let j = changed;
    do {
        assignment[prev[j]] = old[j];
        j = prev[j];
    } while (j !== changed);
    assert.ok(ids.filter(i=>assignment[i]===targets[i]).length > ids.filter(i=>old[i]===targets[i]).length);
}
assert.equal(new Set(assignment).size, systems.length);
assert.ok(ids.every(i=>edges[i].includes(assignment[i])));
const kept = ids.filter(i => assignment[i] === targets[i]).length;
assert.equal(anchors.filter((a,i)=>a.axis+'/'+a.value===targets[i]).length, kept);
log('The initial independent choices used ' + new Set(targets).size + ' corners. This table keeps ' +
    kept + ' of the original choices, the maximum possible, and reassigns ' + (systems.length-kept) + '.\n');
log('### Partial agreement in the narrower tests\n');
log('These answers still incur their ordinary distance. Each preserves enough of the claim to avoid the additional penalty. All other systems require an exact match to avoid that penalty.\n');
table(['System','Additional answer accepted'],ordered.filter(a=>a.extra).map(a=>[a.name,a.extra]));

const index = systems.findIndex(s => s.id === dm);
const valid = s => s.runs.filter(r => r.common);
const quizzes = series.flatMap(valid);
const dmLeads = series.filter(s => s.summary.common.meanLeaders.includes(dm));
const dmFirst = quizzes.filter(r => r.common.leaders.includes(dm));
const directCount = series.reduce((n,s) => n + s.summary.direct.valid,0);
const directDM = series.reduce((n,s) => n + s.summary.direct.counts[dm],0);
log('## Where Dialectical Materialism leads\n');
log('Direct selections for Dialectical Materialism across all versions were ' + directDM + ' of ' + directCount + '.\n');
table(['Valid quizzes', 'Total', 'Conflict', 'Both', 'Neither', 'Harmony', 'Matter alone', 'Matter and accepts conflict', 'Mixed modality'],
    [['All',quizzes], ['From the ' + dmLeads.length + ' versions where it leads on average',dmLeads.flatMap(valid)],
     ['First including ties',dmFirst], ['Sole first',dmFirst.filter(r => r.common.leaders.length===1)]].map(([label,runs]) => {
        const count = test => runs.filter(r => test(r.answers)).length;
        return [label,runs.length,...['Conflict','Both','Neither','Harmony'].map(h=>count(a=>a.harmony===h)),
            count(a=>a.ontology==='Matter'), count(a=>a.ontology==='Matter' && ['Conflict','Both'].includes(a.harmony)),
            count(a=>a.modality==='Both')];
    }));
const top = (row, f=Math.min) => {
    const best = f(...row);
    return row.flatMap((n,i) => n===best ? [i] : []);
};
const same = (a,b) => a.join() === b.join();
const names = ids => ids.map(i => systems[i].name).join(' + ');
const base = () => 0;
const opposite = d => Number(d === 2);
const double = d => d;
const miss = d => Number(d !== 0);
const narrow = (d,a,v) => Number(d !== 0 && a.also !== v);
function experiment(label, rule) {
    const perVersion = series.map(s => {
        const totals = systems.map(()=>0);
        const first = valid(s).map(r => {
            const row = anchors.map((a,i) => {
                const v = r.answers[a.axis];
                const steps = scoring.dimensionDistance(a.axis,a.value,v);
                const distance = r.common.distances[a.id] + rule(steps,a,v);
                totals[i] += distance;
                return distance;
            });
            return top(row);
        });
        const leaders = top(totals);
        if (rule===base) {
            assert.deepEqual(leaders.map(i=>systems[i].id).sort(), [...s.summary.common.meanLeaders].sort());
            valid(s).forEach((r,j)=>assert.deepEqual(first[j].map(i=>systems[i].id).sort(),[...r.common.leaders].sort()));
        }
        return {leaders, first, direct:top(systems.map(x=>s.summary.direct.counts[x.id]),Math.max)};
    });
    return {label, perVersion, means:perVersion.map(v=>v.leaders), first:perVersion.flatMap(v=>v.first)};
}
const tiebreak = (d,a,v) => narrow(d,a,v) / 2;
const original = experiment('Equal weight',base);
const tests = [original,experiment('Opposite +1',opposite),experiment('Any mismatch +1',miss),
    experiment('Double dimension',double),experiment('Narrower claim +1',narrow),experiment('Narrower claim +½',tiebreak)];
function summary(t) {
    const changes = (field, pred) => t[field].filter((x,i) => pred(x,original[field][i])).length;
    const changed = (x,y) => !same(x,y);
    const disjoint = (x,y) => !x.some(i=>y.includes(i));
    return [t.label,t.means.filter(x=>x.includes(index)).length,t.first.filter(x=>x.includes(index)).length,
        changes('means',changed),changes('first',changed),changes('first',disjoint),
        t.first.filter(x=>x.length>1).length,t.perVersion.filter(v=>!disjoint(v.leaders,v.direct)).length];
}
const sole = dmFirst.filter(r=>r.common.leaders.length===1);
const materialisms = ['dialectical-materialism','new-materialism','scientific-materialism'];
const subset = systems.filter(s=>materialisms.includes(s.id));
const distinguishing = dimensions.filter(d=>new Set(subset.map(s=>s.profile[d.id])).size>1);
log('### The only differences among the three profiles\n');
table(['System',...distinguishing.map(d=>d.label)],subset.map(s=>[s.name,...distinguishing.map(d=>s.profile[d.id])]));
log('Sole wins that chose Both on Harmony and Both on Modality total ' +
    sole.filter(r=>r.answers.harmony==='Both' && r.answers.modality==='Both').length + ' of ' + sole.length + '.\n');
log('## Scoring experiments\n');
log('Counts include ties. Mean leads and direct agreement count model versions. Firsts and tied quizzes count individual quizzes. Changed means the set of winners differs from equal weighting. No shared winner means the two sets are disjoint on a quiz. Direct agreement requires at least one system in common between the highest mean and the most frequent direct pick.\n');
const headings = ['Rule','DM mean leads','DM firsts','Changed mean winners','Changed quiz winners','No shared winner','Tied quizzes','Mean and direct agree'];
table(headings,tests.map(summary));
log('### Average similarity leaders by version\n');
table(['Version','Current','Opposite +1','Any mismatch +1','Double dimension','Narrower claim +1','Narrower claim +½','Most selected directly'],
    series.map((s,i)=>[models.find(m=>m.version===s.version).label,...tests.map(t=>names(t.means[i])),names(original.perVersion[i].direct)])
        .sort((a,b)=>a[0].localeCompare(b[0],'en',{numeric:true})));
