// Descriptive audit of the scored v1.9 catalogue. Node 20+, no external packages.
// node docs/review-2026/taxonomy-2.0/overlap.js > /tmp/overlap.json
'use strict';
const assert = require('node:assert/strict');
const {catalogue} = require('../../../scripts/catalogue-v1.9');
const Catalogue = require('../../../js/catalogue');
const Scoring = require('../../../js/distance-calc');
const dims = require('../../../data/dimensions.json');
const opts = dims.map(d => d.options.map(o => o.value));
const codes = opts.map((labels, i) => labels.map(v => parseInt(Scoring.code(dims[i].id, v), 2)));
const names = dims.map(d => d.label);
const systems = Catalogue.edition(catalogue(), require('../../../data/editorial-v1.9.json'));
const n = systems.length;
const columns = rows => dims.map(({id}, i) => rows.map(s => opts[i].indexOf(s.profile[id])));
const current = columns(systems), old = columns(catalogue([]));
assert.equal(n, 40);
assert.equal(names.length, 8);
const sum = xs => xs.reduce((a,b) => a+b, 0);
const xlog = Array.from({length:n+1}, (_,k) => k ? k*Math.log2(k) : 0);
const logSum = xs => sum(xs.map(k => xlog[k]));
const counts = xs => [0,1,2,3].map(a => xs.filter(v => v === a).length);
const choose = (a,b) => {
    let v = 1;
    for (let i=1; i<=b; i++) v = v*(a-i+1)/i;
    return v;
};
function table(a,b) {
    const t = Array(16).fill(0);
    a.forEach((v,k) => t[v*4+b[k]]++);
    return t;
}

// The expected count of empty cells and the expected MI both follow from
// the hypergeometric distribution of each cell under fixed margins.
function association(a,b) {
    const N = a.length, rows = counts(a), cols = counts(b);
    const t = table(a,b);
    let expectedLog = 0, expectedEmpty = 0;
    for (const r of rows) for (const c of cols) {
        for (let k = Math.max(0, r+c-N); k <= Math.min(r,c); k++) {
            const p = choose(r,k)*choose(N-r,c-k)/choose(N,c);
            expectedLog += p*xlog[k];
            if (!k) expectedEmpty += p;
        }
    }
    const Hx = Math.log2(N) - logSum(rows)/N, Hy = Math.log2(N) - logSum(cols)/N;
    const base = Hx + Hy - Math.log2(N);
    const mi = base + logSum(t)/N, expected = base + expectedLog/N;
    const adjusted = (mi-expected)/((Hx+Hy)/2-expected);
    return {rows,cols,t,empty:t.filter(x=>!x).length,expectedEmpty,mi,expected,adjusted};
}

// Fixed seed for a reproducible shuffle reference. Count ties in the tail.
let seed = 190040;
function random() {
    seed = (seed + 0x6D2B79F5) >>> 0;
    let x = Math.imul(seed ^ seed >>> 15, seed | 1);
    x ^= x + Math.imul(x ^ x >>> 7, x | 61);
    return ((x ^ x >>> 14) >>> 0) / 4294967296;
}
const draws = 100000;
function tail(a,b) {
    const y = b.slice(), threshold = logSum(table(a,b)) - 1e-10;
    const t = Array(16).fill(0);
    let equalOrHigher = 0;
    for (let s=0; s<draws; s++) {
        for (let i=n-1; i>0; i--) {
            const j = Math.floor(random()*(i+1));
            const tmp=y[j]; y[j]=y[i]; y[i]=tmp;
        }
        t.fill(0);
        for (let i=0; i<n; i++) t[4*a[i]+y[i]]++;
        if (logSum(t) >= threshold) equalOrHigher++;
    }
    return (1+equalOrHigher)/(1+draws);
}
function correlation(x,y) {
    const center = z => { const m = sum(z)/z.length; return z.map(v=>v-m); };
    const a = center(x), b = center(y);
    const dot = (s,t) => sum(s.map((v,k)=>v*t[k]));
    return dot(a,b)/Math.sqrt(dot(a,a)*dot(b,b));
}
const costs = dims.map(({id},i) => opts[i].map(x=>opts[i].map(y=>Scoring.dimensionDistance(id,x,y))));
const distances = current.map((a,i)=>a.flatMap((v,k)=>a.slice(0,k).map(w=>costs[i][v][w])));
const pairs = [], bitPairs = [];
for (let i=0; i<8; i++) for (let j=i+1; j<8; j++) {
    const a = current[i], b = current[j];
    const omit = a.map((_,r)=>association(a.filter((_,k)=>k!==r),b.filter((_,k)=>k!==r)).adjusted);
    pairs.push({i,j,pair:[names[i],names[j]],...association(a,b),p:tail(a,b),
        previous:association(old[i],old[j]).adjusted,range:[Math.min(...omit),Math.max(...omit)],
        distanceCorrelation:correlation(distances[i], distances[j])});
    for (const x of [2,1]) for (const y of [2,1]) {
        const left = a.map(k=>Number(!!(codes[i][k]&x))), right = b.map(k=>Number(!!(codes[j][k]&y)));
        const t = table(left,right);
        const label = (axis,mask)=>opts[axis].filter((_,k)=>codes[axis][k]&mask).join(' or ');
        bitPairs.push({i,j,left:label(i,x),right:label(j,y),t:[t[0],t[1],t[4],t[5]],phi:correlation(left,right)});
    }
}
let holm = 0;
pairs.sort((a,b)=>a.p-b.p).forEach((p,k)=>{
    holm = Math.max(holm,Math.min(1,p.p*(pairs.length-k)));
    p.holm = holm;
});
pairs.sort((a,b)=>b.adjusted-a.adjusted);
bitPairs.sort((a,b)=>Math.abs(b.phi)-Math.abs(a.phi));

// Keep all ties, exclude self, and distinguish loss of a unique profile
// from a change in the set of closest other systems.
const D = systems.map(a=>systems.map(b=>Scoring.compare(a.profile,b.profile).distance));
function closest(r,drop=-1) {
    const v = D[r].map((d,k)=>k===r ? Infinity : d-(drop<0 ? 0 : costs[drop][current[drop][r]][current[drop][k]]));
    const min = Math.min(...v);
    return systems.filter((_,k)=>v[k]===min).map(s=>s.name);
}
const base = systems.map((_,r)=>closest(r));
const axes = current.map((a,i)=>{
    const changes = [], duplicates=[];
    systems.forEach(({name},r)=>{
        const after = closest(r,i);
        if (after.join('|')!==base[r].join('|')) changes.push({name,before:base[r],after});
        for(let k=0;k<r;k++) if (D[r][k]===costs[i][a[r]][a[k]]) duplicates.push([name,systems[k].name]);
    });
    return {name:names[i],counts:counts(a),answers:opts[i],entropy:Math.log2(n)-logSum(counts(a))/n,
        changes,noOverlap:changes.filter(c=>!c.before.some(x=>c.after.includes(x))).length,duplicates};
});
const distinguishing = [];
for(let mask=0; mask<256; mask++) {
    const keep=names.map((_,i)=>i).filter(i=>mask&(1<<i));
    const distinct = new Set(systems.map((_,k)=>keep.map(i=>current[i][k]).join(''))).size;
    if(distinct===n) distinguishing.push(keep.map(i=>names[i]));
}
const minimum = Math.min(...distinguishing.map(k=>k.length));
// Exploratory pattern selected after inspecting the correlations. A missing
// reviewer pick is never replaced by the published corner or by zero.
const group = [[3,2],[5,1],[6,2],[7,2]];
function inspect(cols) {
    const byPattern = {};
    systems.forEach(({name},k)=>{
        const bits = group.map(([i,mask])=>{
            const answer = cols[i][k];
            return answer < 0 ? '?' : Number(!!(codes[i][answer]&mask));
        }).join('');
        if(!bits.includes('?')) (byPattern[bits] ??= []).push(name);
    });
    const total = sum(Object.values(byPattern).map(a=>a.length));
    const aligned = (byPattern['1111']?.length ?? 0)+(byPattern['0000']?.length ?? 0);
    const expected = sum(['1','0'].map(bit=>group.reduce((p,_,j)=>
        p*sum(Object.keys(byPattern).map(key=>key[j]===bit?byPattern[key].length:0))/total,total)));
    return {total,aligned,expected,byPattern};
}
const reviewers = ['codex','claude','gemini'].map(r=>{
    const review = require('../catalogue-1.9/responses/'+r+'.json');
    const records = new Map(review.systems.map(s=>[s.id,s.dimensions]));
    return dims.map(({id},i)=>systems.map(s=>{
        const {status,pick}=records.get(Catalogue.id(s.name))[id];
        if(!['fit','partial'].includes(status)) return -1;
        assert.ok(opts[i].includes(pick));
        return opts[i].indexOf(pick);
    }));
});
const votes = current.map((col,i)=>col.map((_,k)=>{
    const picks = reviewers.map(r=>r[i][k]).filter(v=>v>=0);
    return picks.find((v,j)=>picks.indexOf(v)<j) ?? -1;
}));
const majority = current.map((col,i)=>col.map((v,k)=>votes[i][k]===-1?v:votes[i][k]));
const switchCount = sum(majority.map((col,i)=>col.filter((v,k)=>v!==old[i][k]).length));
assert.equal(switchCount,49);
const cluster = {group,now:inspect(current),prior:inspect(old),reviewers:reviewers.map(inspect),
    completeMajorities:inspect(votes),withFallback:inspect(majority)};
assert.equal(pairs.length,28);
assert.equal(bitPairs.length,112);
assert.equal(distances[0].length,780);
for(const p of pairs) {
    assert.equal(sum(p.t),40);
    assert.ok(Math.abs(association(current[p.j],current[p.i]).adjusted-p.adjusted)<1e-10);
}
console.log(JSON.stringify({edition:'v1.9-40',draws,axes,pairs,bitPairs,minimum,cluster,
    minimal:distinguishing.filter(s=>s.length===minimum),
    profiles:systems.map(({name},k)=>[name,...current.map(c=>c[k])])},null,2));
