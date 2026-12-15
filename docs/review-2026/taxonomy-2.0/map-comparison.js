// Research only. Run with --json to get both fits and the exact neighborhoods.
'use strict';
const assert = require('node:assert/strict');
const {catalogue, publicCatalogue} = require('../../../scripts/catalogue-v1.9');
const {forMatrix} = require('../../../scripts/map-layout');
const {edition, id} = require('../../../js/catalogue');
const scoring = require('../../../js/distance-calc');
const systems = edition(catalogue(), require('../../../data/editorial-v1.9.json'));
const names = systems.map(s => s.name);
const axes = require('../../../data/dimensions.json').map(d => d.id);
const profiles = systems.map(s => axes.map(k => s.profile[k]));
const codes = profiles.map(row => row.map((v,k) => parseInt(scoring.code(axes[k],v),2)));
const bits = [0,1,1,2];
assert.equal(systems.length,40);
assert.equal(axes.length,8);

// Keep distances in sixteenths for the optimizer, whose minimum spacing and
// ranking margins use these units. Divide by 16 to obtain the profile mean.
const h = systems.map(a => systems.map(b => scoring.compare(a.profile,b.profile).distance));
const j = codes.map(a => codes.map(b => a.reduce((sum,x,k) => {
    const y = b[k];
    return sum + (x === y ? 0 : 2 * bits[x ^ y] / bits[x | y]);
},0)));
let affected = 0;
for (const [a,row] of j.entries()) for (const [b,d] of row.entries()) {
    const extra = codes[a].filter((x,k) => {
        const y = codes[b][k];
        return (x === 0 && bits[y] === 1) || (y === 0 && bits[x] === 1);
    }).length;
    assert.equal(d,h[a][b]+extra);
    assert.equal(d,j[b][a]);
    if (b < a && extra) affected++;
}

function project(matrix) {
    const fit = forMatrix(matrix,{seed:7,spread:2.3});
    const xy = fit.candidates().local;
    const points = names.map((_,i) => xy.slice(2*i,2*i+2));
    const nearest = matrix.map((row,i) => {
        const min = Math.min(...row.filter((_,k) => k !== i));
        return row.flatMap((d,k) => d === min && k !== i ? [k] : []);
    });
    const mutual = nearest.reduce((n,row,i) => n+row.filter(k => k<i && nearest[k].includes(i)).length,0);
    const tied = nearest.filter(row => row.length>1).length;
    const remaining = new Set(nearest.keys());
    const components = [];
    while (remaining.size) {
        const group = new Set([remaining.values().next().value]);
        for (const i of group) {
            remaining.delete(i);
            nearest.forEach((row,k) => {
                if (row.includes(i) || nearest[i].includes(k)) group.add(k);
            });
        }
        components.push([...group]);
    }
    const metrics = fit.measure(xy);
    return {points,nearest,metrics,mutual,tied,components};
}
const H = project(h), J = project(j);
const published = JSON.parse(publicCatalogue()['data/map-v1.9.json']).points;
assert.deepEqual(H.points,names.map(name => published[id(name)]));
const changed = names.flatMap((_,i) => H.nearest[i].join() === J.nearest[i].join() ? [] : [i]);
const replaced = changed.filter(i => !H.nearest[i].some(k => J.nearest[i].includes(k)));
const shared = H.nearest.reduce((n,row,i) => n + row.filter(k => J.nearest[i].includes(k)).length,0);
if (process.argv.includes('--json')) {
    console.log(JSON.stringify({names,axes,profiles,codes,h,j,H,J,changed,replaced,shared,affected}));
} else {
    for (const [key,p] of Object.entries({H,J})) {
        console.log(key,{...p.metrics, mutual:p.mutual, tied:p.tied, groups:p.components.map(c=>c.length)});
    }
    console.log({affected,shared,changed:changed.length,replaced:replaced.length});
    const list = (p,i) => p.nearest[i].map(k => names[k]).sort().join(', ');
    for (const i of changed) console.log([names[i],list(H,i),list(J,i)].join(' | '));
}
