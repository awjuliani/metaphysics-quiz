// Research only. Never overwrite a ballot or substitute a draft decision for a recorded vote.
'use strict';
const {reviewers,keyed,checked} = require('../../classification/classify');
const {tally} = require('../../classification/compare');
const t5 = require('../classify');
const {compare} = require('../compare');
const {profiles,sumDistance,neighbors} = require('../register');
const focus = require('./classify');

const assert = require('node:assert/strict');
// See ../decisions.md for the reasoning. These choices never change the archived register.
const decisions = {
    'classical-theism': {structure:'Both'},
    'kashmir-shaivism': {purpose:'Both'},
    platonism: {purpose:'Design'},
    heracliteanism: {purpose:'Neither'},
    taoism: {modality:'Both', divinity:'Within'},
    huayan: {modality:'Both'},
    'metaphysical-pessimism': {modality:'Neither'},
    'transcendental-empiricism': {unity:'Neither'},
    gnosticism: {character:'Neither'},
    'asharism-occasionalism': {goodness:'Both'},
    'cartesian-dualism': {harmony:'Neither'},
    'eleatic-monism': {harmony:'Neither'},
    'pure-land-buddhism': {harmony:'Neither'}
};
function validateCatalogue(systems) {
    assert.equal(systems.length,44);
    assert.equal(new Set(systems.map(s=>s.id)).size,44);
    const seen=new Map();
    for(const {profile,name} of systems) {
        assert.equal(Object.keys(profile).length,t5.questions.length);
        const vector=t5.questions.map(q=>{
            const label=profile[q.id];
            assert(q.options.some(o=>o.label===label),'Missing or invalid '+name+' / '+q.id);
            return label;
        });
        const key=JSON.stringify(vector);
        assert(!seen.has(key),'Duplicate T5 profiles: '+seen.get(key)+' and '+name);
        seen.set(key,name);
    }
}
function draft() {
    const {rows}=compare(keyed(reviewers,t5.load));
    const systems=profiles(rows).map(({id,name,x})=>{
        const original=t5.systems.find(s=>s.id===id);
        const entry=focus.systems.find(s=>s.id===id) ?? original;
        const updated=x.map((value,i)=>decisions[id]?.[t5.questions[i].id] ?? value);
        return {...entry,aliases:name===entry.name?[]:[name],x:updated,variants:[updated],
            previous:x,profile:Object.fromEntries(t5.questions.map((q,i)=>[q.id,updated[i]]))};
    }).sort((a,b)=>a.name.localeCompare(b.name,'en'));
    validateCatalogue(systems);
    return systems;
}
function assessment(systems) {
    const [a,b]=focus.systems.map(({id})=>systems.find(s=>s.id===id));
    const possibleDuplicates=systems.flatMap((s,i)=>systems.slice(i+1)
        .filter(t=>s.x.every((v,k)=>!v||!t.x[k]||v===t.x[k])).map(t=>[s.name,t.name]));
    return {similarity:100*(1-sumDistance(a.x,b.x)/t5.questions.length),possibleDuplicates,
        neighbors:keyed([a,b].map(t=>t.name),name=>neighbors(systems.find(s=>s.name===name),systems))};
}
function review(reports,systems=draft()) {
    for(const k of reviewers) focus.validate(reports[k],k);
    return focus.systems.flatMap(({id,name})=>focus.questions.map(({id:axis},i)=>{
        const system=systems.find(s=>s.id===id);
        const votes=keyed(reviewers,k=>{
            const s=reports[k].systems[id], c=s.dimensions[axis];
            return {...c,checked:checked(s,c),sources:c.refs.map(ref=>s.sources[ref])};
        });
        return {id,name,axis,previous:system.previous[i],draft:system.x[i],
            ...tally(Object.values(votes)),votes};
    }));
}
module.exports={draft,assessment,review,validateCatalogue};
if(require.main===module){
    const systems=draft();
    const cmd=process.argv[2];
    if(cmd==='--json') console.log(JSON.stringify(systems.map(({x,variants,previous,...s})=>s),null,2));
    else if(cmd==='--review'){
        const rows=review(keyed(reviewers,focus.load),systems);
        console.table(rows.map(({name,axis,previous,draft,majority,verdict,votes})=>({
            name,axis,previous,draft,...keyed(reviewers,k=>votes[k].pick??votes[k].status),majority,verdict
        })));
    } else console.log(JSON.stringify(assessment(systems),null,2));
}
