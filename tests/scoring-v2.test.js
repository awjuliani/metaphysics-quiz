const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {createHash} = require('node:crypto');
const dimensions = require('../data/v2/dimensions.json');
const systems = require('../data/v2/systems.json');
const notes = require('../data/v2/explanations.json');
const createScorer = require('../js/scoring-v2');
const scoring = createScorer(dimensions);
const {audit} = require('../scripts/audit-v2');
const {validateNotes, manuscript} = require('../scripts/review-v2');
const research = '../docs/review-2026/taxonomy-2.0/';

test('the quiz matches approved reader wording and keeps the original T5 answer keys', () => {
    const approved = readFileSync(require.resolve(research + 'quiz-wording-review.md'), 'utf8');
    const original = readFileSync(require.resolve(research + 't5.md'), 'utf8').split('## Interpretation notes')[0];
    const sections = approved.split(/^### \d+\. /m).slice(1);
    const keys = original.split(/^## \d+\. /m).slice(1);
    assert.equal(sections.length, 11);
    for (const [i, d] of dimensions.entries()) {
        assert(sections[i].startsWith(d.label + ' · ' + d.theme));
        assert(sections[i].includes('**' + d.question + '**'));
        assert(d.help.trim());
        for (const o of d.options) {
            assert(keys[i].includes('| ' + o.value + ' |'));
            assert(sections[i].includes('| ' + (o.short_label ?? o.value) + ' | ' + o.label + ' |'));
            assert(o.example.trim());
        }
    }
});

test('all 484 notes match the approved placements and detect stale or missing content', () => {
    // Preserve the research snapshot. Apply the six Divinity decisions and the Spinoza reading.
    const approved = structuredClone(require(research + 'classification-t5/catalogue.json'));
    const spinoza = approved.find(s => s.id === 'spinozism');
    assert.equal(spinoza.profile.ontology, 'Both');
    spinoza.profile.ontology = 'Neither';
    for (const id of ['abhidharma', 'madhyamaka', 'samkhya', 'yogacara', 'gnosticism', 'platonism']) {
        const {profile} = approved.find(s => s.id === id);
        const within = ['gnosticism', 'platonism'].includes(id);
        assert.equal(profile.divinity, within ? 'Beyond' : 'Neither');
        profile.divinity = within ? 'Both' : 'Within';
    }
    const profiles = rows => rows.map(({id, name, aliases, profile}) => ({id, name, aliases, profile}));
    assert.equal(systems.length, 44);
    assert.deepEqual(profiles(systems.filter(s=>s.id!=='nahua-process-metaphysics')),
        profiles(approved.filter(s=>s.id!=='zero-ontology')));
    const nahua = systems.find(s=>s.id==='nahua-process-metaphysics');
    assert.equal(nahua.name, 'Nahua Process Metaphysics');
    assert.deepEqual(nahua.profile, {
        ontology:'Neither', unity:'Both', structure:'Relations', manifestation:'World', dynamics:'Becoming',
        modality:'Both', purpose:'Neither', divinity:'Within', character:'Impersonal', goodness:'Neither', harmony:'Both'
    });
    assert.equal(scoring.compare(nahua.profile,systems.find(s=>s.id==='heracliteanism').profile).distance,3);
    validateNotes(notes);
    const draft = manuscript();
    for (const s of systems) {
        assert(s.description.trim() && s.primary_source.trim());
        for (const {why} of Object.values(notes[s.id])) assert(draft.includes(why));
    }
    const copy = structuredClone(notes);
    copy['classical-theism'].structure.value = 'Things';
    assert.throws(() => validateNotes(copy), /stale/);
    delete copy['classical-theism'].structure;
    assert.throws(() => validateNotes(copy), /Incomplete/);
});

test('all 176 pairs follow the v1.9 square, independent of question and answer order', () => {
    const shuffled = structuredClone(dimensions).reverse();
    for (const d of shuffled) d.options.reverse();
    const other = createScorer(shuffled);
    const v1 = require('../js/distance-calc');
    const corners = ['Physicalism', 'Idealism', 'Dualism', 'Neutral Monism'];
    for (const {id, options} of dimensions) {
        for (const [i, a] of options.entries()) for (const [j, b] of options.entries()) {
            const cost = v1.dimensionDistance('ontology', corners[i], corners[j]);
            assert.equal(scoring.dimensionDistance(id, a.value, b.value), cost);
            assert.equal(other.dimensionDistance(id, a.value, b.value), cost);
        }
    }
});

test('the distance matrix matches the refitted map and every system wins its own quiz', () => {
    const matrix = systems.map(a => {
        const groups = scoring.rank(a.profile, systems);
        assert.deepEqual(groups[0].matches.map(m => m.system.id), [a.id]);
        assert.equal(groups[0].matches[0].percentage, 100);
        assert.equal(groups.flatMap(g => g.matches).length, 44);
        assert(groups.every((g, i) => !i || groups[i-1].distance < g.distance));
        return systems.map(b => scoring.compare(a.profile, b.profile).distance);
    });
    assert.equal(createHash('sha256').update(JSON.stringify(matrix)).digest('hex'),
        require('../data/v2/map.json').distanceSha256);
    const a = systems.find(s => s.name === 'Thomism'), b = systems.find(s => s.name === 'Hermeticism');
    const match = scoring.compare(a.profile, b.profile);
    assert.equal(match.percentage, 2100 / 22);
    assert.deepEqual(match.differences.filter(d => d.distance), [{id:'structure', distance:1, category:'adjacent'}]);
    const neither = {...a.profile, structure:'Neither'};
    assert.equal(scoring.compare(neither, a.profile).distance, 2);
    assert.equal(scoring.compare(neither, b.profile).distance, 1);
});

test('the two editions reject each other’s answers and malformed inputs', () => {
    const first = systems[0];
    const v1 = require('../js/distance-calc');
    assert.throws(() => v1.validateProfile(first.profile));
    for (const bad of [null, {}, require('../data/systems.json')[0].profile,
        {...first.profile, unity:'constructor'}, {...first.profile, ontology:['Mind']}]) {
        assert.throws(() => scoring.compare(bad, first.profile));
    }
    assert.throws(() => scoring.validateCatalogue([first, {...systems[1], profile:first.profile}]));
    const broken = structuredClone(dimensions);
    broken[0].options[0].code = '00';
    assert.throws(() => createScorer(broken));
    for (const invalid of [-1, 23, NaN, 1.2]) assert.throws(() => scoring.similarity(invalid));
});

test('every T5 response against all 44 profiles matches the 22-bit XOR audit', () => {
    assert.deepEqual(audit(), {
        total: 4194304, tied: 1824073, largestTie: 17, winningSets: 24592, smallestSoleCount: 4602,
        distanceHash: '48ca7a963cfe09c50c28b5a12d537842384c70e79bdf3a5646fbb64d43207b65'
    });
});

test('a reachable 17-way tie keeps every leader in the closest group', () => {
    const group = scoring.rank({
        ontology:'Matter', unity:'One', structure:'Things', manifestation:'Both', dynamics:'Both',
        modality:'Both', purpose:'Both', divinity:'Neither', character:'Both', goodness:'Foundation', harmony:'Neither'
    }, systems)[0];
    assert.equal(group.matches.length, 17);
    assert.equal(group.distance, 8);
});
