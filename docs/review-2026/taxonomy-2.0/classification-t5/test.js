'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {keyed,reviewers}=require('../classification/classify');
const {create,base,input,validate,questionsFor,returning,systems,questions}=require('./classify');
const {compare}=require('./compare');
function fixture(id) {
    const r=create(id);
    Object.assign(r,{model:'test',date:'2026-12-15',exposure:'none',limitations:'synthetic'});
    for(const [sid,s] of Object.entries(r.systems)){
        if(!returning.has(sid)) s.reading='test';
        for(const q of questionsFor(sid))
            Object.assign(s.dimensions[q.id],{pick:q.options[0].label,status:'fit',why:'test'});
    }
    return r;
}
test('44 systems, two or eleven decisions per system, varied orders and independent inputs',()=>{
    assert.equal(systems.length,44);
    assert.equal(returning.size,38);
    assert.deepEqual(systems.filter(s=>!returning.has(s.id)).map(s=>s.id).sort(),
        ['aristotelianism','avicennism','dvaita-vedanta','heracliteanism','jainism','neo-confucianism']);
    const packets=reviewers.map(input);
    for(const [i,id] of reviewers.entries()){
        const p=packets[i], old=base(id), r=create(id);
        assert(!p.systems.some(s=>['animism','transcendental-idealism'].includes(s.id)));
        assert.deepEqual(p.questions.map(q=>q.id).sort(),questions.map(q=>q.id).sort());
        for(const s of p.systems){
            assert.deepEqual(Object.keys(s).sort(),['assignment','description','id','name','primary_source','reading']);
            assert.equal(s.reading,old.systems[s.id]?.reading||'');
            assert.equal(r.systems[s.id].reading,s.reading);
            assert.deepEqual(Object.keys(r.systems[s.id].dimensions).sort(),questionsFor(s.id).map(q=>q.id).sort());
        }
        assert.equal(validate(fixture(id),id).judgments,142);
    }
    for(const get of [p=>p.systems.map(s=>s.id),p=>p.questions.map(q=>q.id),
        ...questions.map(q=>p=>p.questions.find(a=>a.id===q.id).options.map(o=>o.label))]){
        for(const item of get(packets[0]))
            assert.equal(new Set(packets.map(p=>get(p).indexOf(item))).size,3);
    }
});
test('wrong axes, scope drift, excluded systems and invalid labels fail',()=>{
    const r=fixture('codex');
    assert.throws(()=>validate({...r,systems:{...r.systems,animism:{}}},'codex'));
    assert.throws(()=>validate({...r,digest:'old draft'},'codex'));
    const incomplete=structuredClone(r);
    delete incomplete.systems.heracliteanism.dimensions.modality;
    assert.throws(()=>validate(incomplete,'codex'));
    for(const mutate of [s=>s.reading='changed',s=>s.dimensions.value={},s=>delete s.dimensions.harmony,
        s=>s.dimensions.goodness.pick='Neutrality']){
        const copy=structuredClone(r);mutate(copy.systems.platonism);
        assert.throws(()=>validate(copy,'codex'));
    }
});
test('combined report preserves T4 decisions, removes Value and separates cohorts',()=>{
    const result=compare(keyed(reviewers,fixture));
    assert.equal(result.groups.retained.total,342);
    assert.equal(result.groups.retained.unanimous,258);
    assert.equal(result.groups.replacement.total,76);
    assert.equal(result.groups.additions.total,66);
    assert.equal(result.rows.length,484);
    assert.equal(result.rows.filter(r=>r.round==='T5').length,142);
    assert(!result.rows.some(r=>r.axis==='value'));
    for(const k of reviewers){
        const old=base(k);
        for(const r of result.rows.filter(r=>r.round==='T4')){
            const {checked,sources,...vote}=r.votes[k];
            assert.deepEqual(vote,old.systems[r.id].dimensions[r.axis]);
        }
    }
});
test('working T5 copy preserves the packet except the documented Harmony clarification',()=>{
    const text=require('node:fs').readFileSync(require('node:path').join(__dirname,'../t5.md'),'utf8');
    const parts=text.split(/^## \d+\. /m).slice(1);
    assert.equal(parts.length,11);
    for(const [i,q] of questions.entries()){
        assert(parts[i].includes('**'+q.question+'**'));
        const expected=q.options.map(o=>{
            if(q.id==='harmony'&&o.label==='Neither'){
                assert.equal(o.meaning,'Harmony and conflict are patterns that arise within reality.');
                return '| Neither | Neither harmony nor conflict is fundamental. |';
            }
            return '| '+o.label+' | '+o.meaning+' |';
        });
        assert.deepEqual(parts[i].split('\n').filter(s=>s.startsWith('| ')).slice(1),expected);
    }
});
test('isolated reviewer commands preserve work and merge only three complete responses',t=>{
    const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
    const {spawnSync}=require('node:child_process');
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),'t5-review-'));
    t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
    const cwd=path.join(dir,'classification-t5');
    fs.mkdirSync(cwd);
    // Only the earlier read-only inputs are shared. Synthetic responses stay in the temporary folder.
    fs.symlinkSync(path.resolve(__dirname,'../classification'),path.join(dir,'classification'),'dir');
    for(const file of ['classify.js','compare.js','draft.json'])
        fs.copyFileSync(path.join(__dirname,file),path.join(cwd,file));
    function run(command,ok=true) {
        const r=spawnSync(process.execPath,command.split(' '),{cwd,encoding:'utf8',maxBuffer:8*1024*1024});
        assert.equal(r.status,ok?0:1,r.stderr);
        return r.stdout;
    }
    for(const id of reviewers){
        run('compare.js',false);
        run('classify.js start '+id);
        run('classify.js check '+id,false);
        assert.deepEqual(JSON.parse(run('classify.js input '+id+' systems')),input(id).systems);
        assert.deepEqual(JSON.parse(run('classify.js input '+id+' questions')),input(id).questions);
        const dest=path.join(cwd,'responses',id+'.json');
        const response=fixture(id);
        if(id==='gemini') Object.assign(response.systems.heracliteanism.dimensions.modality,
            {status:'unknown',pick:null,why:'Synthetic abstention'});
        const json=JSON.stringify(response);
        fs.writeFileSync(dest,json);
        run('classify.js start '+id);
        assert.equal(fs.readFileSync(dest,'utf8'),json);
        assert.equal(JSON.parse(run('classify.js check '+id)).judgments,142);
    }
    const result=JSON.parse(run('compare.js --json'));
    assert.equal(result.rows.length,484);
    assert.equal(result.groups.additions.twoWithAbstention,1);
    const draft=JSON.parse(fs.readFileSync(path.join(cwd,'draft.json')));
    draft.additions[0].description='Different scope';
    fs.writeFileSync(path.join(cwd,'draft.json'),JSON.stringify(draft));
    run('classify.js check codex',false);
});
