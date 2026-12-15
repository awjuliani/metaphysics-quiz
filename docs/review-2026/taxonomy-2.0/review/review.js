'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {reviewers,choices,prior,axes,digest,hash,pairs,keyed,input} = require('./input');
const protocol = 'T2-review-1';
const criteria = ['focus','opposition','viability','consistency','geometry','independence',
    'discrimination','accessibility','metaphysics','fidelity','breadth'];
const picks = choices.concat('gap','reject','unclear');
const locations = id=>path.join(__dirname,'responses',id+'.json');
const blanks = keys=>keyed(keys,()=>'');
function create(id) {
    const first={};
    for(const q of input(id).questions){
        first[q.id]={corners:keyed(Object.keys(q.options),()=>({meaning:'',clarity:''})),
            view:'',choice:'',why:'',distances:blanks(pairs(choices))};
    }
    return {protocol,digest,reviewer:id,model:'',date:'',exposure:'',first};
}
function second(first) {
    return {research:'',limitations:'',sources:{},
        dimensions:keyed(Object.keys(first),axis=>({
            choice:'',effect:'',corners:keyed(Object.keys(first[axis].corners),()=>({
                support:'',witness:'',alternative:'',boundary:'',refs:[],first:'',second:'',why:'',edit:null
            })),criteria:blanks(criteria),geometry:'',comparison:{verdict:'',test:'',gain:'',loss:''},
            decision:'',reason:'',proposal:null
        })),overlap:keyed(pairs(axes),()=>({relation:'',test:''})),
        overall:{verdict:'',caseFor:'',caseAgainst:'',priorities:[],nextTest:''}};
}
function text(s,label) {
    assert(typeof s==='string' && s.trim() && !/^(<|todo\b|tbd\b|\.\.\.$)/i.test(s.trim()),label+' needs text');
}
function one(value,values,label) {
    assert(values.includes(value),label+' expected '+values.join('/'));
}
function keys(o,expected,label) {
    assert(o && typeof o==='object' && !Array.isArray(o),label+' needs an object');
    assert.deepEqual(Object.keys(o).sort(),[...expected].sort(),label+' missing or unexpected keys');
}
function words(o,fields,label) {
    for(const k of fields) text(o[k],label+'.'+k);
}
function checkFirst(r,id) {
    assert.equal(r.protocol,protocol);
    assert.equal(r.digest,digest,'Wrong review inputs');
    assert.equal(r.reviewer,id,'Wrong reviewer for this file');
    words(r,['model','exposure'],'metadata');
    assert(/^\d{4}-\d{2}-\d{2}$/.test(r.date) && new Date(r.date).toISOString().startsWith(r.date),'Use YYYY-MM-DD');
    keys(r.first,axes,'first');
    for(const [axis,h] of Object.entries(r.first)){
        keys(h.corners,choices,axis+'.first.corners');
        for(const [k,c] of Object.entries(h.corners)) {
            text(c.meaning,axis+'.'+k+'.meaning');
            one(c.clarity,['clear','ambiguous','opaque'],axis+'.'+k+'.clarity');
        }
        words(h,['view','why'],axis);
        one(h.choice,picks,axis+'.choice');
        keys(h.distances,pairs(choices),axis+'.distances');
        for(const [k,v] of Object.entries(h.distances)) one(v,['same','near','far','unclear'],axis+'.'+k);
    }
}
function fingerprint(r) {
    // Ignore serialization order but retain the exact original wording.
    const sort = x=>x && typeof x==='object' && !Array.isArray(x)
        ? keyed(Object.keys(x).sort(),k=>sort(x[k])) : x;
    return hash(sort({protocol,digest,reviewer:r.reviewer,model:r.model,date:r.date,exposure:r.exposure,first:r.first}));
}
function verify(r,id) {
    checkFirst(r,id);
    assert.equal(r.seal,fingerprint(r),'First reading changed after reveal. Restore the original answers.');
}
function check(r,id) {
    verify(r,id);
    one(r.research,['full','limited','none'],'research');
    text(r.limitations,'limitations');
    assert(r.sources && typeof r.sources==='object' && !Array.isArray(r.sources),'Missing sources');
    for(const [k,s] of Object.entries(r.sources)) {
        text(k,'source key');
        text(s.work,'source '+k);
        one(s.access,['checked','lead'],k);
        assert(s.url===null || (typeof s.url==='string' && /^https?:\/\//.test(s.url)),k+' URL');
        if(s.access==='checked') assert(r.research!=='none',k+' checked without research');
        if(s.access==='checked'||s.locator!==null)text(s.locator,k+'.locator');
    }
    let checked=0,changed=0;
    keys(r.dimensions,axes,'dimensions');
    for(const [axis,d] of Object.entries(r.dimensions)){
        one(d.choice,picks,axis+'.choice');
        if(d.choice!==r.first[axis].choice) changed++;
        words(d,['effect','geometry','reason'],axis);
        keys(d.criteria,criteria,axis+'.criteria');
        for(const [k,v] of Object.entries(d.criteria))one(v,['pass','risk','fail','unknown'],axis+'.'+k);
        keys(d.corners,choices,axis+'.corners');
        for(const [k,c] of Object.entries(d.corners)){
            const key=axis+'.'+k;
            one(c.support,['documented','interpretive','constructed','unresolved'],key+'.support');
            words(c,['witness','alternative','boundary','why'],key);
            if(c.edit!==null)text(c.edit,key+'.edit');
            for(const ex of ['first','second'])one(c[ex],['fits','stretches','contradicts','unclear'],key+'.'+ex);
            assert(Array.isArray(c.refs)&&c.refs.every(ref=>typeof ref==='string'&&Object.hasOwn(r.sources,ref)),key+' bad refs');
            const evidence=c.refs.some(ref=>r.sources[ref].access==='checked');
            if(evidence)checked++;
            if(c.support==='documented')assert(evidence,key+' documented requires checked evidence');
        }
        const verdicts=prior[axis]?['better','similar','worse','tradeoff','unknown']:['adds','redundant','unknown'];
        one(d.comparison.verdict,verdicts,axis+'.comparison');
        words(d.comparison,['test','gain','loss'],axis+'.comparison');
        one(d.decision,['keep','revise','replace','defer'],axis+'.decision');
        if(d.decision==='revise'||d.decision==='replace'||d.proposal!==null) {
            keys(d.proposal,['question','options'],axis+'.proposal');
            text(d.proposal.question,axis+'.proposal.question');
            keys(d.proposal.options,choices,axis+'.proposal.options');
            words(d.proposal.options,choices,axis+'.proposal.options');
        }
    }
    keys(r.overlap,pairs(axes),'overlap');
    for(const [key,p] of Object.entries(r.overlap)){
        one(p.relation,['distinct','overlap','implies','duplicate','unknown'],key);
        text(p.test,key+'.test');
    }
    one(r.overall.verdict,['advance','revise','retain-v1.9','inconclusive'],'overall.verdict');
    words(r.overall,['caseFor','caseAgainst','nextTest'],'overall');
    const list=r.overall.priorities;
    assert(Array.isArray(list)&&list.length>0&&list.length<=3&&new Set(list).size===list.length&&
        list.every(x=>axes.includes(x)),'Choose 1–3 distinct priority IDs');
    return {reviewer:id,dimensions:10,corners:40,illustrations:80,comparisons:45,firstChoicesChanged:changed,
        cornersWithCheckedRefs:checked,firstDigest:r.seal};
}

function load(id){
    const file=locations(id);
    assert(fs.lstatSync(file).isFile(),'Expected a regular response file');
    const r=JSON.parse(fs.readFileSync(file,'utf8'));
    assert.equal(r.reviewer,id);
    assert.equal(r.protocol,protocol);
    assert.equal(r.digest,digest);
    return r;
}
function show(id,sealed,axis){
    const data=input(id,sealed);
    if(axis) data.questions=data.questions.filter(q=>q.id===axis);
    console.log(JSON.stringify(data,null,2));
}
function main([cmd,id,axis,...more]){
    const dir=path.join(__dirname,'responses');
    if(['status','complete'].includes(cmd)) {
        assert(!id,'No reviewer argument expected');
        let ready=0;
        for(const who of reviewers){
            try{
                if(!fs.existsSync(locations(who))) { console.log(who,'missing');continue; }
                const r=load(who);
                console.log(check(r,who));
                ready++;
            } catch(e){console.error(who,'incomplete or invalid:',e.message);}
        }
        console.log(ready+'/3 complete');
        if(cmd==='complete')assert.equal(ready,3,'Three validated reports required');
        return;
    }
    one(cmd,['start','reveal','check'],'command');
    one(id,reviewers,'reviewer');
    assert(!more.length && (!axis||(axes.includes(axis)&&cmd!=='check')),'Optional dimension ID only for start or reveal');
    const file=locations(id);
    if(cmd==='start'&&!fs.existsSync(file)){
        fs.mkdirSync(dir,{recursive:true});
        fs.writeFileSync(file,JSON.stringify(create(id),null,2)+'\n',{flag:'wx'});
    }
    const r=load(id);
    if(cmd==='check')return console.log(check(r,id));
    if(Object.hasOwn(r,'seal'))verify(r,id);
    else if(cmd==='reveal') {
        checkFirst(r,id);
        keys(r,Object.keys(create(id)),'unsealed report');
        const updated={...r,seal:fingerprint(r),...second(r.first)};
        const tmp=file+'.'+process.pid+'.tmp';
        fs.writeFileSync(tmp,JSON.stringify(updated,null,2)+'\n',{flag:'wx'});
        fs.renameSync(tmp,file);
    }
    show(id,cmd==='reveal',axis);
}
if(require.main===module) {
    try{main(process.argv.slice(2));}catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={check,load};
