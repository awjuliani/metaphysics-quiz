// Synthetic reports only. Never touch real response files.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {spawnSync} = require('node:child_process');
const {reviewers,questions,systems,create,input,keyed,validate} = require('./classify');
const {compare} = require('./compare');

function fixture(id) {
    const r = create(id);
    Object.assign(r,{model:'synthetic',date:'2026-12-15',exposure:'none'});
    for(const s of Object.values(r.systems)) {
        s.reading = 'Synthetic scope';
        s.sources.s = {work:'Synthetic source',locator:'Section 1',access:'checked',url:null};
        for(const q of questions) {
            Object.assign(s.dimensions[q.id],{pick:q.options[0].label,status:'fit',why:'Synthetic rationale',refs:['s']});
        }
    }
    return r;
}

test('same inputs, distinct orders, stable labels and no previous profiles',()=>{
    const packets = reviewers.map(input);
    const positions = get => {
        const lists=packets.map(get);
        for(const item of lists[0]) assert.equal(new Set(lists.map(list=>list.indexOf(item))).size,3);
    };
    positions(p=>p.systems.map(s=>s.id));
    positions(p=>p.questions.map(q=>q.id));
    for(const q of questions) positions(p=>p.questions.find(a=>a.id===q.id).options.map(o=>o.label));
    for(const p of packets){
        assert.equal(p.systems.length,40);
        assert.equal(p.questions.length,10);
        for(const s of p.systems) assert.deepEqual(Object.keys(s),['id','name','description','primary_source']);
        for(const q of p.questions) assert.deepEqual(q.options.slice().sort((a,b)=>a.label.localeCompare(b.label)),
            questions.find(v=>v.id===q.id).options.slice().sort((a,b)=>a.label.localeCompare(b.label)));
    }
    assert.throws(()=>create('../other'));
});

test('invalid or incomplete decisions fail validation',()=>{
    const id = systems[0].id;
    const r = fixture('codex');
    assert.equal(validate(r,'codex').placements,400);
    assert.throws(()=>validate(r,'gemini'));
    assert.throws(()=>validate({...r,digest:'different'},'codex'));
    for (const change of [
        x=>delete x.systems[id], x=>delete x.systems[id].dimensions.unity,
        x=>x.systems[id].dimensions.extra={}, x=>x.systems[id].dimensions.value.pick='Bad',
        x=>x.systems[id].dimensions.purpose.why='TODO', x=>x.systems[id].dimensions.structure.refs=['missing'],
        x=>x.systems[id].sources.s.locator=null, x=>x.systems[id].dimensions.divinity.status='reject',
        x=>x.systems[id].dimensions.ontology.pick=null
    ]) {
        const copy = structuredClone(r);
        change(copy);
        assert.throws(()=>validate(copy,'codex'));
    }
});

test('votes align by ID, distinguish partial fits, and never treat abstention as a corner',()=>{
    const reports = keyed(reviewers,fixture);
    const id = systems[0].id;
    const [a,b,c] = reviewers.map(key=>reports[key].systems[id].dimensions);
    b.ontology.status='partial';
    b.ontology.refs=[];
    c.unity.pick='Many';
    b.structure.pick='Relations';
    c.structure.pick='Both';
    Object.assign(a.dynamics,{pick:null,status:'unknown'});
    Object.assign(b.modality,{pick:null,status:'disputed'});
    c.modality.pick='Contingency';
    for(const [k,x] of [a,b,c].entries()) Object.assign(x.value,{pick:null,status:['gap','reject','unknown'][k]});
    for(const x of [a,b,c]) x.divinity.pick='Neither';
    const r = compare(reports);
    assert.deepEqual(r.overall,{total:400,threeVotes:397,unanimous:395,allClear:394,allChecked:394,
        majority:1,split:1,twoWithAbstention:1,unresolved:2});
    assert.equal(r.byDimension.ontology.allClear,39);
    assert.equal(r.bySystem[id].unanimous,5);
    assert.equal(r.rows.find(x=>x.id===id && x.axis==='value').majority,null);
    assert.equal(r.rows.find(x=>x.id===id && x.axis==='divinity').majority,'Neither');
    // A and C abstain on two cells between them and disagree on Unity, Structure and Modality.
    assert.deepEqual(r.pairwise.map(x=>[x.agree,x.comparable]),[[396,397],[395,398],[396,398]]);
});

test('isolated packet starts safely, resumes, validates and compares only complete responses',t=>{
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(),'t4-labels-'));
    t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
    for(const name of ['classify.js','compare.js','input.json','instructions.md','.gitignore'])
        fs.copyFileSync(path.join(__dirname,name),path.join(cwd,name));
    function run(command,ok=true) {
        const result = spawnSync(process.execPath,command.split(' '),{cwd,encoding:'utf8'});
        assert.equal(result.status,ok?0:1,result.stderr);
        return result.stdout;
    }
    assert.match(run('classify.js status'),/codex missing/);
    for(const id of reviewers){
        run('compare.js',false);
        run('classify.js start '+id);
        run('classify.js check '+id,false);
        assert.equal(JSON.parse(run('classify.js input '+id+' systems')).length,40);
        assert.equal(JSON.parse(run('classify.js input '+id+' questions')).questions.length,10);
        const file = path.join(cwd,'responses',id+'.json');
        const report = JSON.stringify(fixture(id));
        fs.writeFileSync(file,report);
        run('classify.js start '+id);
        assert.equal(fs.readFileSync(file,'utf8'),report);
        assert.equal(JSON.parse(run('classify.js check '+id)).placements,400);
    }
    assert.equal(JSON.parse(run('compare.js --json')).overall.unanimous,400);
    assert.match(run('compare.js'),/overall/);
    const altered = JSON.parse(fs.readFileSync(path.join(cwd,'input.json'),'utf8'));
    altered.questions[0].question='Changed?';
    fs.writeFileSync(path.join(cwd,'input.json'),JSON.stringify(altered));
    run('classify.js check codex',false);
});
