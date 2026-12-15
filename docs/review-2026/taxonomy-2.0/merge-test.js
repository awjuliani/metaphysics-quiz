// node docs/review-2026/taxonomy-2.0/merge-test.js [--details]
// Compare all ways of keeping two of the four existing bits of two v1.9
// dimensions. New propositions require fresh classifications.
const assert = require('node:assert/strict');
const {catalogue} = require('../../../scripts/catalogue-v1.9');
const {edition} = require('../../../js/catalogue');
const {code, compare} = require('../../../js/distance-calc');
const axes = require('../../../data/dimensions.json').map(d => d.id);
const systems = edition(catalogue(), require('../../../data/editorial-v1.9.json'));
const bits = systems.map(({profile}) => axes.map(d => code(d, profile[d])).join(''));
const index = axes.flatMap(d => [d + '.A', d + '.B']);
const pairs = xs => xs.flatMap((x,i) => xs.slice(i+1).map(y => [x,y]));
const distance = (a,b,drop=[]) => index.reduce((n,_,k) =>
    n + Number(!drop.includes(k) && a[k] !== b[k]), 0);
function neighbors(drop) {
    return bits.map((a,i) => {
        const costs = bits.map((b,j) => i===j ? Infinity : distance(a,b,drop));
        const min = Math.min(...costs);
        return systems.filter((_,j) => costs[j]===min).map(s => s.name);
    });
}
const before = neighbors([]);
const ids = systems.map((_,i) => i);
const systemPairs = pairs(ids);
assert.equal(systemPairs.length,780);
for (const [i,j] of systemPairs) assert.equal(distance(bits[i],bits[j]),
    compare(systems[i].profile,systems[j].profile).distance);

const results = pairs(axes).map(([left,right]) => {
    const keys = [left,right].flatMap(d => [2*axes.indexOf(d),2*axes.indexOf(d)+1]);
    const project = (row,columns) => columns.map(k => row[k]).join('');
    const joint = bits.map(b => project(b,keys));
    const counts = [...new Set(joint)].map(v => joint.filter(x=>x===v).length);
    // A decoder using one four-way answer alone can return at most four original pairs.
    const recoverable = counts.sort((a,b)=>b-a).slice(0,4).reduce((a,b)=>a+b);
    const trials = pairs(keys).map(keep => {
        const drop = keys.filter(k => !keep.includes(k));
        const after = neighbors(drop);
        const changed = ids.filter(i => before[i].join('|') !== after[i].join('|'));
        const collisions = systemPairs.filter(([i,j]) => !distance(bits[i],bits[j],drop));
        const kept = keep.map(k=>index[k]);
        return {kept, mixed: Math.floor(keep[0]/2)!==Math.floor(keep[1]/2),
            corners:new Set(bits.map(b=>project(b,keep))).size,
            mergers:collisions.map(ij=>ij.map(i=>systems[i].name)),
            changed:changed.length, replaced:changed.filter(i=>!before[i].some(s=>after[i].includes(s))).length};
    });
    assert.equal(trials.length,6);
    const mixed = trials.filter(t=>t.mixed);
    const feasible = mixed.filter(t=>!t.mergers.length && t.corners===4);
    return {left,right,combinations:counts.length,recoverable,
        minChanged:Math.min(...mixed.map(t=>t.changed)),maxChanged:Math.max(...mixed.map(t=>t.changed)),
        eligible:feasible.length, bestEligible:feasible.length?Math.min(...feasible.map(t=>t.changed)):null,
        trials};
});
assert.equal(results.length,28);
if (process.argv.includes('--details')) console.log(JSON.stringify(results,null,2));
else console.table(results.map(({trials,...summary})=>summary));
