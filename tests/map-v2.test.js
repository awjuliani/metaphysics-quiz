const {test} = require('node:test');
const assert = require('node:assert/strict');
const {project, visibleLinks} = require('../scripts/map-v2');
const {crossings} = require('../docs/review-2026/taxonomy-2.0/classification-t5/map-geometry');
const map = project();
const {links, systems, points, nearest, display, metrics} = map;
const overview = visibleLinks(map);

function outgoing(edges, i) {
    return edges.flatMap(({from, to, mutual}) =>
        from === i ? [to] : mutual && to === i ? [from] : []).sort((a, b) => a - b);
}

test('the revised overview has a visible closest match for every star and retains all mutual links', () => {
    assert.equal(metrics.misses, 0);
    assert.equal(metrics.total, 93);
    assert.equal(metrics.ties, 69);
    assert.equal(links.length, 70);
    assert.equal(overview.length, 51);
    assert.equal(links.filter(l => l.mutual).length, 23);
    assert.deepEqual(overview.filter(l => l.mutual), links.filter(l => l.mutual));
    assert.deepEqual(crossings(points, overview), []);
    assert(display.overviewAngles.minimumDegrees >= 40);
    assert(display.minimumClearance >= .03);
    for (const [i, [x,y]] of points.entries()) {
        const distances = points.map(([u,v],j) => i === j ? Infinity : Math.hypot(u-x, v-y));
        const closest = distances.indexOf(Math.min(...distances));
        assert(outgoing(overview, i).includes(closest), systems[i].name);
    }
});

test('each focus shows every closest match without crossing any background links', () => {
    for (const [i, system] of systems.entries()) {
        const visible = visibleLinks(map, i);
        assert.deepEqual(outgoing(visible, i), nearest[i], system.name);
        assert.deepEqual(crossings(points, visible), [], system.name);
    }
    assert.deepEqual(visibleLinks(map), overview);
});

test('the one-way example on the map holds under the current scoring rule', () => {
    const peers = id => nearest[systems.findIndex(s => s.id === id)].map(i => systems[i].id);
    assert.deepEqual(peers('spinozism'), ['holographic-monism', 'taoism', 'epicureanism']);
    assert.deepEqual(peers('heracliteanism'), ['nahua-process-metaphysics']);
    assert.deepEqual(peers('nahua-process-metaphysics'), ['heracliteanism']);
    assert.deepEqual(peers('epicureanism'), ['jainism']);
});
