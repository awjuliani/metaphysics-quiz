const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const dimensions = require('../data/v2/dimensions.json');
const systems = require('../data/v2/systems.json');
const trios = require('../data/v2/cornerstones.json');

test('every v2 system has a distinct unordered trio of its own answers', () => {
    assert.equal(systems.length, 44);
    assert.deepEqual(Object.keys(trios).sort(), systems.map(s => s.id).sort());
    const seen = new Map();
    for (const {id, profile} of systems) {
        const trio = trios[id];
        const keys = Object.keys(trio).sort();
        assert.equal(keys.length, 3, id);
        for (const key of keys) {
            assert.equal(trio[key], profile[key], id + ' · ' + key);
        }
        const signature = JSON.stringify(keys.map(key => [key, trio[key]]));
        assert(!seen.has(signature), id + ' duplicates ' + seen.get(signature));
        seen.set(signature, id);
    }
});

test('the decision table matches the selected answers in quiz order', () => {
    const path = require.resolve('../docs/review-2026/taxonomy-2.0/cornerstone-decisions.md');
    const table = readFileSync(path, 'utf8').split('## All 44 trios')[1];
    const rows = table.split('\n').filter(line => line.startsWith('| ')).slice(1);
    assert.equal(rows.length, systems.length);
    for (const {id, name} of systems) {
        const row = rows.find(line => line.startsWith('| ' + name + ' |'));
        assert(row, name);
        const cells = row.slice(2, -2).split(' | ').slice(1);
        const choices = dimensions.filter(d => Object.hasOwn(trios[id], d.id));
        assert.equal(choices.length, 3, name);
        assert.deepEqual(cells.map(cell => cell.replace(/ \([123—]\)$/, '')), choices.map(d => {
            const option = d.options.find(o => o.value === trios[id][d.id]);
            return d.label + ' · ' + option.profile_label;
        }), name);
    }
});
