// Exercise the portable reviewer workflow in a temporary copy, never in the live responses folder.
'use strict';
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'t2-test-'));
const cwd=path.join(root,'docs/review-2026/taxonomy-2.0/review');
const run=(args,success=true)=>{
    const result=spawnSync(process.execPath,args.split(' '),{cwd,encoding:'utf8'});
    assert.equal(result.status,success?0:1,args+' '+result.stderr);
    return result.stdout;
};
const save=(id,x)=>fs.writeFileSync(path.join(cwd,'responses',id+'.json'),JSON.stringify(x));
const get=id=>JSON.parse(fs.readFileSync(path.join(cwd,'responses',id+'.json'),'utf8'));
try {
    fs.mkdirSync(cwd,{recursive:true});
    fs.mkdirSync(path.join(root,'data'));
    for (const file of ['review.js','input.js','compare.js','../t2.md','../t2-interpretations.md','../../../../data/dimensions.json']){
        fs.copyFileSync(path.join(__dirname,'review',file),path.join(cwd,file));
    }
    assert.match(run('review.js complete',false),/0\/3/);
    const applicants=['codex','claude','gemini'];
    const orders=[];
    for(const id of applicants) {
        const data=JSON.parse(run('review.js start '+id));
        assert.equal(data.questions.length,10);
        orders.push(data.questions.map(x=>x.id).join(','));
        assert(!data.geometry);
        for (const item of data.questions) {
            assert.deepEqual(Object.keys(item).sort(),['heading','id','options','question']);
            assert.equal(Object.keys(item.options).length,4);
        }
        run('review.js reveal '+id,false);
        const r=get(id);
        assert(!r.seal && !r.dimensions);
        Object.assign(r,{model:'Synthetic fixture',date:'2026-12-15',exposure:'none'});
        for(const d of Object.values(r.first)) {
            for (const c of Object.values(d.corners)) Object.assign(c,{meaning:'meaning',clarity:'clear'});
            Object.assign(d,{view:'probe',choice:'a',why:'reason'});
            for(const key of Object.keys(d.distances)) d.distances[key]='near';
        }
        save(id,r);
        run('review.js start '+id);
        assert.deepEqual(get(id),r);
        const full=JSON.parse(run('review.js reveal '+id));
        assert.equal(full.questions.filter(x=>x.v19).length,8);
        assert(full.geometry);
        for(const item of full.questions){
            assert(item.boundary && item.context);
            assert.equal(Object.values(item.examples).filter(x=>x.first&&x.second).length,4);
        }
        run('review.js check '+id,false);
        const f=get(id);
        Object.assign(f,{research:'none',limitations:'fixture only'});
        for(const [k,d] of Object.entries(f.dimensions)) {
            Object.assign(d,{choice:'a',effect:'same',geometry:'test',decision:'keep',reason:'test'});
            for(const c of Object.values(d.corners))Object.assign(c,{support:'constructed',witness:'one',alternative:'two',
                boundary:'edge',first:'fits',second:'unclear',why:'illustrative'});
            for(const key of Object.keys(d.criteria))d.criteria[key]='pass';
            Object.assign(d.comparison,{verdict:['structure','modality'].includes(k)?'adds':'similar',test:'case',gain:'gain',loss:'loss'});
        }
        if(id==='gemini') f.dimensions.character.decision='defer';
        for(const pair of Object.values(f.overlap))Object.assign(pair,{relation:'distinct',test:'case'});
        Object.assign(f.overall,{verdict:'inconclusive',caseFor:'for',caseAgainst:'against',priorities:['structure'],nextTest:'test'});
        for(const breakIt of [x=>{x.first.character.view='changed';},x=>{delete x.overlap['ontology+unity'];},
            x=>{x.dimensions.value.corners.a.refs=['missing'];},x=>{x.dimensions.value.corners.a.support='documented';},
            x=>{x.dimensions.unity.decision='revise';},x=>{x.dimensions.structure.comparison.verdict='better';},
            x=>{delete x.dimensions.value.corners.neither;},x=>{x.reviewer='other';}]){
            const bad=structuredClone(f);breakIt(bad);save(id,bad);run('review.js check '+id,false);
        }
        save(id,f);
        run('review.js reveal '+id+' character');
        assert.deepEqual(get(id),f);
        run('review.js check '+id);
    }
    assert.equal(new Set(orders).size,3);
    assert.match(run('review.js complete'),/3\/3/);
    const report=JSON.parse(run('compare.js --json'));
    assert.equal(report.dimensions.character.decision.majority,'keep');
    assert.equal(report.dimensions.character.decision.matching,2);
    assert.equal(report.overall.matching,3);
    assert.equal(Object.keys(report.overlap).length,45);
    fs.appendFileSync(path.join(cwd,'../t2.md'),'changed');
    run('review.js complete',false);
    console.log('T2 workflow tests passed for all three reviewers, including invalid reports and input drift.');
} finally {
    fs.rmSync(root,{recursive:true,force:true});
}
