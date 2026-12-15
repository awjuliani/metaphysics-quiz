'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {neighbors,distance,nearest}=require('./register');

test('Jaccard covers all 16 corner pairs and fails on missing labels',()=>{
    const values={Harmony:['H'],Conflict:['C'],Both:['H','C'],Neither:[]};
    for(const [a,x] of Object.entries(values))for(const [b,y] of Object.entries(values)){
        const union=new Set([...x,...y]).size;
        assert.equal(distance(a,b),union?1-x.filter(k=>y.includes(k)).length/union:0);
    }
    assert.throws(()=>distance('Neither',null));
});
test('nearest bounds agree with joint enumeration, including ties and duplicates',()=>{
    const q=['Harmony','Conflict','Both','Neither'];
    const all=[[[null,'Both']], [['Harmony',null]], [['Harmony','Conflict']], [['Harmony','Conflict']], [[null,null]]]
        .map(([[a,b]],i)=>({name:String(i),variants:(a?[a]:q).flatMap(x=>(b?[b]:q).map(y=>[x,y]))}));
    const combos=all.reduce((list,s)=>list.flatMap(v=>s.variants.map(x=>[...v,{name:s.name,x}])),[[]]);
    for(const [i,s] of all.entries()){
        const sets=combos.map(c=>nearest(c[i],c));
        const always=all.map(t=>t.name).filter(k=>sets.every(row=>row.includes(k)));
        const sometimes=all.map(t=>t.name).filter(k=>!always.includes(k)&&sets.some(row=>row.includes(k)));
        assert.deepEqual(neighbors(s,all),{always,sometimes});
    }
});
