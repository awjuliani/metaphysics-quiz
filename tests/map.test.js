const test = require('node:test');
const assert = require('node:assert/strict');
const { candidates, measure, artifact } = require('../scripts/map-layout');
const saved = require('../data/map-v1.3.json');

test('v1.3 projection regenerates from the frozen catalogue and v1 distances', () => {
    const layouts = candidates();
    assert.deepEqual(artifact(layouts.local), saved);
    const before = measure(layouts.original);
    const after = measure(layouts.local);
    assert.equal(before.misses, 22);
    assert.equal(before.ties, 34);
    assert.equal(after.total, 77);
    assert.equal(after.misses, 0);
    assert.ok(Number(after.margin) > 4); // A strict separation even after rounding coordinates.
    assert.equal(after.ties, 66);
    assert.equal(after.top3, 90);
    assert.equal(after.top5, 155);
    assert.ok(Number(after.stress) < 0.286);
});
