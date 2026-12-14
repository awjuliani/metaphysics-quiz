// Derive the scored catalogue from the immutable v1 menu. Names in this file retain the v1 tie order.
const assert = require('node:assert/strict');
const Catalogue = require('../js/catalogue');
const Scoring = require('../js/distance-calc');
const dimensions = require('../data/dimensions.json');
const baseline = require('../data/systems.json');
const changes = require('../data/placements-v1.9.json');

function catalogue(placements = changes) {
    const systems = structuredClone(baseline);
    const entries = new Map(systems.map(s => [Catalogue.id(s.name), s]));
    const seen = new Set();
    for (const {id, axis, from, to} of placements) {
        const key = id + '/' + axis;
        assert(!seen.has(key), 'Duplicate placement ' + key);
        seen.add(key);
        assert(entries.has(id) && dimensions.some(d => d.id === axis), 'Unknown placement ' + key);
        const profile = entries.get(id).profile;
        assert.equal(profile[axis], from, 'Baseline mismatch for ' + key);
        assert.notEqual(from, to, 'Unchanged placement ' + key);
        profile[axis] = to;
    }
    Scoring.validateCatalogue(dimensions, systems);
    for (const [i, a] of systems.entries()) {
        for (const b of systems.slice(i + 1)) {
            assert(Scoring.compare(a.profile, b.profile).distance > 0,
                'Identical profiles for ' + a.name + ' and ' + b.name);
        }
    }
    return systems;
}

function publicCatalogue() {
    const data = JSON.stringify(catalogue());
    // These fit settings keep the mobile labels clear for the v1.9 placements.
    const layout = require('./map-layout').forCatalogue(data, {seed: 7, spread: 2.3});
    const xy = layout.candidates().local;
    assert.equal(layout.measure(xy).misses, 0, 'Refit the projection before publication');
    return {'data/systems-v1.9.json': data, 'data/map-v1.9.json': JSON.stringify(layout.artifact(xy))};
}

module.exports = {catalogue, changes, publicCatalogue};
