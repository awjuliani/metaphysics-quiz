const { test } = require('node:test');
const assert = require('node:assert/strict');
const Catalogue = require('../js/catalogue');
const systems = require('../data/systems.json');

test('every v1 fragment and canonical ID resolves to exactly one system', () => {
    const ids = new Set();
    for (const {name} of systems) {
        const id = Catalogue.id(name);
        assert.match(id, /^[a-z0-9-]+$/);
        assert.equal(Catalogue.resolve(id), name);
        assert.equal(Catalogue.resolve(name.toLowerCase().replace(/\s+/g, '-')), name);
        assert.equal(Catalogue.profile(name), 'explore.html#' + id);
        assert.equal(Catalogue.mapLink(name), 'map.html?system=' + id);
        ids.add(id);
    }
    assert.equal(ids.size, 40);
    assert.equal(Catalogue.resolve('ash’arism-occasionalism'), "Ash'arism Occasionalism");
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
