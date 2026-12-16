// Offline comparison. Run with Node 20+ in this directory. Null means open.
// Read the published research register so this works without private ballots.
'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const dims = require('../../../data/v2/dimensions.json');
const systems = require('../../../studies/v2/original/systems.json');
const score = require('../../../js/scoring-v2')(dims);
const axes = dims.map(d=>d.id);
assert.deepEqual(axes,['ontology','unity','structure','manifestation','dynamics','modality',
    'purpose','divinity','character','goodness','harmony']);
score.validateCatalogue(systems);
const retained = systems.filter(s=>s.id!=='zero-ontology');
assert.equal(retained.length,43);
const register = fs.readFileSync(__dirname+'/coverage-register.md','utf8').split('## By question')[0];
const open = new Map(register.split('\n').filter(l=>l.startsWith('| ')).slice(2).map(l=>{
    const [name,n,gaps] = l.slice(2,-2).split(' | ');
    const keys=gaps==='–'?[]:gaps.toLowerCase().split(', ');
    assert(keys.length===Number(n) && keys.every(k=>axes.includes(k)));
    return [name,keys];
}));
assert.deepEqual([...open.keys()].sort(),systems.map(s=>s.name).sort());
const profile = values=>{
    assert.equal(values.length,axes.length);
    return Object.fromEntries(axes.map((k,i)=>[k,values[i]]));
};
const candidates = [
    {name:'Nahua Process Metaphysics', trio:['dynamics','harmony','unity'],
        profile:profile(['Neither','Both','Relations','World','Becoming',null,'Neither','Within','Impersonal',null,'Both'])},
    {name:'Ubu-ntu', trio:['dynamics','unity','structure'],
        profile:profile(['Neither','Both','Relations',null,'Becoming',null,null,null,null,null,'Harmony'])},
    {name:'Object-Oriented Ontology', trio:['structure','unity','ontology'],
        profile:profile(['Neither','Many','Things',null,'Both',null,null,null,null,null,'Neither'])}
];
function mask(s) {
    return {...s,profile:profile(axes.map(k=>open.get(s.name).includes(k)?null:s.profile[k]))};
}
function differences(a,b) {
    return axes.filter(k=>a.profile[k]!==null && b.profile[k]!==null && a.profile[k]!==b.profile[k]);
}
function analyze(s,pool) {
    const gaps=axes.filter(k=>s.profile[k]===null);
    const known=axes.filter(k=>s.profile[k]!==null);
    const possible=new Set(), unavoidable=new Set(pool.map(t=>t.name));
    const margins=new Map();
    // Integer distances on the supported cells, then add each possible
    // contribution from open cells against the other fixed profiles.
    const fixed=pool.map(t=>known.reduce((sum,k)=>sum+score.dimensionDistance(k,s.profile[k],t.profile[k]),0));
    const extra=gaps.map(k=>dims.find(d=>d.id===k).options.map(o=>
        pool.map(t=>score.dimensionDistance(k,o.value,t.profile[k]))));
    const costs=[...fixed];
    let cases=0;
    function visit(i) {
        if(i<extra.length) {
            for(const inc of extra[i]) {
                for(let j=0;j<pool.length;j++) costs[j]+=inc[j];
                visit(i+1);
                for(let j=0;j<pool.length;j++) costs[j]-=inc[j];
            }
            return;
        }
        cases++;
        const min=Math.min(...costs);
        margins.set(min,(margins.get(min)||0)+1);
        for(let j=0;j<pool.length;j++) {
            if(costs[j]===min) possible.add(pool[j].name);
            else unavoidable.delete(pool[j].name);
        }
    }
    visit(0);
    assert.equal(cases,4**gaps.length);
    const comparisons=pool.map(mask).map(t=>({name:t.name,diff:differences(s,t)}));
    return {name:s.name,open:gaps.length,cases,
        indistinguishable:comparisons.filter(t=>!t.diff.length).map(t=>t.name),
        oneQuestion:comparisons.filter(t=>t.diff.length===1).map(t=>[t.name,...t.diff]),
        matchingTrio:s.trio?.every(k=>known.includes(k)) ? pool.filter(t=>s.trio.every(k=>t.profile[k]===s.profile[k])).map(t=>t.name):null,
        possible:possible.size,always:[...unavoidable],minimum:Math.min(...margins.keys()),
        maximum:Math.max(...margins.keys()),nearestDistances:Object.fromEntries(margins)};
}
const baseline = systems.filter(s=>['zero-ontology','holographic-monism','analytic-panpsychism'].includes(s.id)).map(mask);
const results=[...candidates,...baseline].map(s=>analyze(s,retained.filter(t=>t.id!==s.id)));
const pairwise=candidates.flatMap((s,i)=>candidates.slice(i+1).map(t=>[s.name,t.name,differences(s,t)]));
const alternate=(i,change)=>analyze({...candidates[i],profile:{...candidates[i].profile,...change}},retained);
const sensitivity={
    nahuaStructure:alternate(0,{structure:'Neither'}),
    nahuaUnity:alternate(0,{unity:'One'}),
    nahuaHarmony:alternate(0,{harmony:null}),
    ubuntuStructure:alternate(1,{structure:'Both'}),
    ubuntuHarmony:alternate(1,{harmony:null}),
    oooOntology:alternate(2,{ontology:null})
};
console.log(JSON.stringify({candidates,results,pairwise,sensitivity},null,2));
