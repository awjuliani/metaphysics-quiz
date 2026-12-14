const { test } = require('node:test');
const assert = require('node:assert/strict');
const Catalogue = require('../js/catalogue');
const original = require('../data/systems.json');
const edits = require('../data/editorial-v1.9.json');
const systems = Catalogue.edition(original, edits);

test('public edits preserve frozen names, IDs, order and 40 unique profiles', () => {
    const changed = key => systems.filter((s,i) => s[key] !== original[i][key]).length;
    assert.equal(changed('name'), 4);
    assert.equal(changed('description'), 23);
    assert.equal(changed('primary_source'), 5);
    assert.equal(new Set(systems.map(s => s.name)).size, 40);
    const axes = require('../data/dimensions.json').map(d => d.id);
    assert.equal(new Set(systems.map(s => axes.map(d => s.profile[d]).join('|'))).size, 40);
    for (const [i, s] of systems.entries()) {
        const key = Catalogue.id(original[i].name);
        assert.equal(Catalogue.originalName(key), original[i].name);
        assert.equal(Catalogue.id(s.name), key);
        assert.equal(Catalogue.resolve(key), s.name);
        assert.deepEqual(s.profile, original[i].profile);
        assert.ok(Catalogue.searchNames(s.name).includes(Catalogue.searchKey(original[i].name)));
    }
    for (const [key, patch] of Object.entries(edits)) {
        assert.ok(Catalogue.resolve(key));
        assert.ok(Object.keys(patch).every(k => ['description','primary_source','wiki'].includes(k)));
    }
});

test('alphabetical lists keep the underlying catalogue in its original order', () => {
    const source = Object.freeze([...systems].reverse());
    const sorted = Catalogue.alphabetical(source);
    assert.deepEqual(sorted.map(s => s.name), systems.map(s => s.name).sort((a, b) => a.localeCompare(b, 'en')));
    assert.deepEqual(source, [...systems].reverse());
});

test('every v1 fragment and canonical ID resolves to exactly one system', () => {
    const ids = new Set();
    for (const {name} of original) {
        const id = Catalogue.id(name);
        assert.match(id, /^[a-z0-9-]+$/);
        assert.equal(Catalogue.originalName(id), name);
        assert.equal(Catalogue.resolve(name.toLowerCase().replace(/\s+/g, '-')), Catalogue.resolve(id));
        assert.equal(Catalogue.profile(name), 'explore.html#' + id);
        assert.equal(Catalogue.mapLink(name), 'map.html?system=' + id);
        ids.add(id);
    }
    assert.equal(ids.size, 40);
    assert.equal(Catalogue.resolve('ash’arism-occasionalism'), "Ash’arite Occasionalism");
    for (const key of ['constructor', '__proto__', 'toString', '', null]) {
        assert.equal(Catalogue.resolve(key), undefined);
    }
});

test('both sides of every public comparison round trip independently of order', () => {
    for (const a of systems) for (const b of systems) {
        const link = new URL(Catalogue.comparison(a.name, b.name, true), 'https://example.org/quiz/');
        assert.equal(link.pathname, '/quiz/compare.html');
        assert.equal(Catalogue.resolve(link.searchParams.get('a')), a.name);
        assert.equal(Catalogue.resolve(link.searchParams.get('b')), b.name);
        assert.equal(link.searchParams.get('differences'), '1');
    }
    assert.equal(Catalogue.comparison(undefined, 'Deism', true), 'compare.html?b=deism');
});

test('the historical snapshot contains only public IDs, their frozen counts and the cutoff', () => {
    const snapshot = require('../data/first-matches-v1.json');
    assert.deepEqual(Object.keys(snapshot).sort(), ['asOf', 'counts']);
    assert.equal(snapshot.asOf, '2026-12-13');
    const ids = systems.map(system => Catalogue.id(system.name));
    assert.deepEqual(Object.keys(snapshot.counts).sort(), ids.sort());
    const counts = Object.values(snapshot.counts);
    assert.ok(counts.every(n => Number.isSafeInteger(n) && n >= 0));
    assert.equal(counts.reduce((sum, n) => sum + n, 0), 980);
    assert.equal(new Set(counts).size, 26);
    assert.equal(snapshot.counts['asharism-occasionalism'], 9);
});
