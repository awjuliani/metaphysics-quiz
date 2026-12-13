const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const baseline = require('../docs/review-2026/v1-baseline.json');
const dimensions = require('../data/dimensions.json');
const systems = require('../data/systems.json');
const scoring = require('../js/distance-calc');

test('frozen v1 data, wording and historical artifacts', () => {
    for (const [file, expected] of Object.entries(baseline.sha256)) {
        assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'), expected, file);
    }
    assert.deepEqual(dimensions.map(d => d.id), baseline.dimension_order);
});

test('all 128 option pairs match the independent frozen codes', () => {
    for (const { id, options } of dimensions) {
        const codes = baseline.option_codes[id];
        for (const a of options) for (const b of options) {
            const distance = [...codes[a.value]].filter((bit, i) => bit !== codes[b.value][i]).length;
            assert.equal(scoring.dimensionDistance(id, a.value, b.value), distance);
        }
    }
});

test('all 2,621,440 distances and multiplicities of nearest matches', () => {
    const hash = createHash('sha256');
    let sole = 0, tied = 0;
    // The last dimension changes fastest. Emit raw bytes in catalogue order.
    const bytes = Buffer.alloc(systems.length);
    for (let i = 0; i < 65536; i++) {
        const profile = {};
        dimensions.forEach(({id, options}, j) => {
            profile[id] = options[(i >> (2 * (7 - j))) & 3].value;
        });
        systems.forEach((s, j) => { bytes[j] = scoring.compare(profile, s.profile).distance; });
        hash.update(bytes);
        const best = Math.min(...bytes);
        if (bytes.indexOf(best) === bytes.lastIndexOf(best)) sole++;
        else tied++;
    }
    assert.equal(hash.digest('hex'), baseline.distance_bytes_sha256);
    assert.deepEqual({sole, tied}, {sole: 35610, tied: 29926});
});

test('catalogue validation and pairwise scores survive display reordering', () => {
    const shuffled = structuredClone(dimensions).reverse();
    shuffled.forEach(d => d.options.reverse());
    scoring.validateCatalogue(shuffled, systems);
    let pairs = 0;
    for (const [i, a] of systems.entries()) {
        assert.equal(scoring.compare(a.profile, a.profile).percentage, 100);
        for (const b of systems.slice(i + 1)) {
            const result = scoring.compare(a.profile, b.profile);
            assert.deepEqual(result, scoring.compare(b.profile, a.profile));
            assert.equal(result.maximum, 16);
            assert.equal(result.distance, result.differences.reduce((n, d) => n + d.distance, 0));
            pairs++;
        }
    }
    assert.equal(pairs, 780);
    assert.equal(Math.round(scoring.similarity(6)), 63);
    assert.equal(Math.round(scoring.similarity(14)), 13);
});

for (const fixture of baseline.tests) {
    test(`nearest, next and furthest groups for ${fixture.case}`, () => {
        const groups = scoring.rank(fixture.answers, systems);
        const selected = [groups[0], groups[1], groups.at(-1)];
        assert.deepEqual(selected.map(g => ({
            distance: g.distance, systems: g.matches.map(m => m.system.name).sort()
        })), fixture.expected_groups);
    });
}

test('bad answers or catalogue data never become matches', () => {
    const valid = systems[0].profile;
    const { ontology, ...partial } = valid;
    for (const bad of [null, [], partial, {...valid, extra: 1}, {...valid, ontology: [ontology]},
                       {...valid, ontology: 'unknown'}, {...valid, ontology: 'constructor'}]) {
        assert.throws(() => scoring.compare(valid, bad));
        assert.throws(() => scoring.rank(bad, systems));
        assert.throws(() => scoring.validateCatalogue(dimensions, [systems[0], {name: 'bad', profile: bad}]));
    }
    assert.throws(() => scoring.validateCatalogue(dimensions, [...systems, systems[0]]));
    assert.throws(() => scoring.validateCatalogue(dimensions.slice(1), systems));
    const altered = structuredClone(dimensions);
    altered[0].options[0].value = 'invalid';
    assert.throws(() => scoring.validateCatalogue(altered, systems));
});

test('model means use unrounded values, including historical Python half ties', () => {
    const qwen = require('../data/batch_results.json').find(m => m.model === 'qwen/qwen3-max');
    for (const system of ['Holographic Monism', 'Transcendental Empiricism']) {
        assert.equal(scoring.summarize(qwen.per_system_runs[system], qwen.runs).mean, 76.5625);
    }
    assert.equal(scoring.summarize([62, 62.5, 63], 3).mean, 62.5);
    assert.throws(() => scoring.summarize([100], 2));
    assert.throws(() => scoring.summarize([68], 1));
});
