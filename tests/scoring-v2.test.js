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
    // Preserve the research snapshot. Only these six 2.0B placements supersede it.
    const approved = structuredClone(require(research + 'classification-t5/catalogue.json'));
    for (const id of ['abhidharma', 'madhyamaka', 'samkhya', 'yogacara', 'gnosticism', 'platonism']) {
        const {profile} = approved.find(s => s.id === id);
        const within = ['gnosticism', 'platonism'].includes(id);
        assert.equal(profile.divinity, within ? 'Beyond' : 'Neither');
        profile.divinity = within ? 'Both' : 'Within';
    }
    const profiles = rows => rows.map(({id, name, aliases, profile}) => ({id, name, aliases, profile}));
    assert.equal(systems.length, 44);
    assert.deepEqual(profiles(systems), profiles(approved));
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

test('all 176 pairs implement Jaccard distance, independent of question and answer order', () => {
    const shuffled = structuredClone(dimensions).reverse();
    for (const d of shuffled) d.options.reverse();
    const other = createScorer(shuffled);
    const sets = [[0], [1], [0, 1], []];
    for (const {id, options} of dimensions) {
        for (const [i, a] of options.entries()) for (const [j, b] of options.entries()) {
            const union = new Set([...sets[i], ...sets[j]]).size;
            const intersection = sets[i].filter(x => sets[j].includes(x)).length;
            const cost = union ? 2 * (1 - intersection / union) : 0;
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
    assert.deepEqual(match.differences.filter(d => d.distance), [{id:'structure', distance:1, category:'partial'}]);
    const tie = scoring.rank({...a.profile, structure:'Neither'}, systems);
    assert(tie.some(g => [a, b].every(s => g.matches.some(m => m.system === s))));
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

test('every T5 response against all 44 profiles matches independent set arithmetic', () => {
    assert.deepEqual(audit(), {
        total: 4194304, tied: 1632402, largestTie: 17, winningSets: 50959, smallestSoleCount: 7439,
        distanceHash: '13165fb7e7c9b4a05e68b75d42631fa1be1240adbb6dc574920ba352353060c6'
    });
});

test('a reachable 17-way tie keeps every leader in the closest group', () => {
    const group = scoring.rank({
        ontology:'Both', unity:'Neither', structure:'Neither', manifestation:'Ground', dynamics:'Both',
        modality:'Both', purpose:'Neither', divinity:'Beyond', character:'Neither', goodness:'Both', harmony:'Conflict'
    }, systems)[0];
    assert.equal(group.matches.length, 17);
    assert.equal(group.distance, 12);
});
