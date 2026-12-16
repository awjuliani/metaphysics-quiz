'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {reviewers,template,validate,read,glossary} = require('./review');
const systems = require('../../../../studies/v2/original/systems.json');
const dimensions = require('../../../../data/v2/dimensions.json');
const explanations = require('../../../../studies/v2/original/explanations.json');

test('All reviewers see the same 484 explanations in reproducible, varied orders',()=>{
    const orders = new Set();
    for (const id of reviewers) {
        const keys = Object.keys(template(id).systems);
        orders.add(keys.join());
        assert.equal(keys.length,44);
        const all = read(id,1,44);
        assert.equal(all,read(id,1,44));
        const windows = Array.from({length:11},(_,i)=>read(id,4*i+1,4*i+4));
        assert.equal(windows.join('\n\n'),all);
        for(const [i,key] of keys.entries()) {
            const s = systems.find(s=>s.id===key);
            const text = read(id,i+1,i+1);
            assert(text.includes(s.description));
            assert(text.includes(s.primary_source));
            for (const d of dimensions) {
                const o = d.options.find(o=>o.value===s.profile[d.id]);
                assert(text.includes(`[${d.id}] ${d.question} → ${o.label} ${explanations[key][d.id].why}`));
            }
        }
        const definitions = glossary(id);
        for(const d of dimensions) for(const o of d.options) assert(definitions.includes(o.label));
    }
    assert.equal(orders.size,3);
    assert.throws(()=>read('codex',0,44));
    assert.throws(()=>read('claude',1,45));
});

test('Validate only complete, independent, compact responses, including weak fits',()=>{
    const id = reviewers[0];
    const data = template(id);
    assert.throws(()=>validate(data,id));
    data.model='test';
    data.exposure='none';
    for(const row of Object.values(data.systems)) {
        row.ranked.forEach((pick,i)=>{
            pick.dimension=dimensions[i].id;
            pick.why='Synthetic validation fixture.';
        });
        row.centralCount=3;
    }
    const key=systems[0].id;
    const row=data.systems[key];
    row.centralCount=0;
    row.concern='Example limitation.';
    row.fourth=dimensions[3].id;
    assert.deepEqual(validate(data,id),{reviewer:id,valid:true,systems:44,ranked:132,flagged:1,runnersUp:1});
    assert.throws(()=>validate(data,reviewers[1]));
    assert.throws(()=>validate({...data,digest:'stale'},id));
    for (const mutate of [
        r=>{r.ranked.pop();},
        r=>{r.ranked[1].dimension=r.ranked[0].dimension;},
        r=>{r.ranked[1].dimension='absent';},
        r=>{r.fourth=r.ranked[0].dimension;},
        r=>{r.centralCount=1.5;},
        r=>{r.concern=null;},
        r=>{r.ranked[2].why='word '.repeat(26);},
        r=>{r.ranked[2].why='';},
    ]) {
        const copy=structuredClone(data);
        mutate(copy.systems[key]);
        assert.throws(()=>validate(copy,id));
    }
    delete data.systems[key];
    assert.throws(()=>validate(data,id));
});
