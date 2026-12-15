'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {reviewers,keyed}=require('../../classification/classify');
const {input,create,validate}=require('./classify');
const {draft,assessment,review,validateCatalogue}=require('./catalogue');

function fixture(id){
    const r=create(id);
    Object.assign(r,{model:'synthetic',date:'2026-12-15',exposure:'none',limitations:'test data'});
    for(const s of Object.values(r.systems)){
        s.reading='Test scope';
        for(const c of Object.values(s.dimensions)) Object.assign(c,{status:'unknown',why:'Test abstention'});
    }
    return r;
}
test('packet contains two scoped descriptions and 11 questions without previous answers',()=>{
    for(const k of reviewers){
        const data=input(k);
        assert.equal(data.questions.length,11);
        assert.deepEqual(data.systems.map(s=>s.name).sort(),['Hermeticism','Thomism']);
        for(const s of data.systems)
            assert.deepEqual(Object.keys(s).sort(),['description','id','name','primary_source','scope']);
        const report=fixture(k);
        assert.equal(validate(report,k).judgments,22);
        assert.throws(()=>validate({...report,digest:'old'},k));
        delete report.systems.hermeticism.dimensions.modality;
        assert.throws(()=>validate(report,k));
    }
});
test('T5 resolves all 13 gaps, overrides only Thomism and preserves all prior votes',()=>{
    const cat=draft();
    const a=cat.find(s=>s.id==='classical-theism'),b=cat.find(s=>s.id==='hermeticism');
    assert.equal(cat.length,44);
    assert.deepEqual(a.aliases,['Classical Theism']);
    assert.equal(a.name,'Thomism');
    assert.match(b.primary_source,/Poimandres/);
    assert.equal(a.profile.structure,'Both');
    assert.equal(b.profile.structure,'Things');
    assert.equal(cat.flatMap(s=>s.previous).filter(v=>v===null).length,13);
    assert.equal(cat.flatMap(s=>s.x.filter((v,i)=>s.previous[i]!==null&&v!==s.previous[i])).length,1);
    assert.equal(cat.flatMap(s=>s.x).filter(Boolean).length,484);
    assert.equal(new Set(cat.map(s=>JSON.stringify(s.x))).size,44);
    assert.deepEqual(cat.map(({x,variants,previous,...s})=>s),require('../catalogue.json'));
    for(const [i,s] of cat.entries()) for(const t of cat.slice(i+1)){
        // Even ignoring all 13 tie-breaks, each pair already has a difference.
        assert(s.x.some((v,j)=>s.previous[j]&&t.previous[j]&&v!==t.x[j]),s.name+' / '+t.name);
    }
    const result=assessment(cat);
    assert.deepEqual(result.possibleDuplicates,[]);
    assert.equal(result.similarity.toFixed(2),'95.45');
    assert.deepEqual(result.neighbors.Thomism.always,['Evolutionary Theism','Hermeticism']);
});
test('catalogue refuses duplicates, missing answers and wrong labels',()=>{
    const cat=draft();
    const other=cat[1].profile;
    cat[0].profile={...other};
    assert.throws(()=>validateCatalogue(cat),/Duplicate T5 profiles/);
    for(const value of [null,'Order']){
        cat[0].profile.harmony=value;
        assert.throws(()=>validateCatalogue(cat),/Missing or invalid/);
    }
});
test('new votes stay separate from the previous majority and editorial decision',()=>{
    const reports=keyed(reviewers,fixture);
    assert.throws(()=>review({codex:reports.codex}));
    const rows=review(reports);
    assert.equal(rows.length,22);
    const s=rows.find(r=>r.name==='Thomism'&&r.axis==='structure');
    assert.deepEqual([s.previous,s.draft,s.majority],['Things','Both',null]);
});
