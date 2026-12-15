// T5 supplement. Only the named reviewer's T4 file is used during collection.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const t4 = require('../classification/classify');
const {questions:newQuestions, excluded, additions} = require('./draft.json');
const {reviewers,keyed} = t4;
const protocol = 'T5-supplement-1';
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const original = {
    codex:'9815aaa3c3beb12b8380ae2d265d1cf00792809c9e09445b01916f070e784994',
    claude:'6931ce2467c44f30923018d22f7975e352fc562c7031ddb38ac90cb543f0133c',
    gemini:'8c85544dabc5b2d919c1597b54f031da35f5dfa64bf0d4115c7012dfefef5657'
};
const retained = t4.systems.filter(s=>!excluded.includes(s.id));
const systems = [...retained,...additions];
const questions = [...t4.questions.filter(q=>q.id!=='value'),...newQuestions];
assert.equal(new Set(systems.map(s=>s.id)).size,systems.length);
assert.equal(new Set(questions.map(q=>q.id)).size,11);
const returning = new Set(retained.map(s=>s.id));
const questionsFor = sid => returning.has(sid) ? newQuestions : questions;
const digest = hash({protocol,original,questions,systems});
assert.equal(digest,'68a078d67a2ce0a6bee3ad2d0c99140cfb6dd5f8df0211d13868cdea088dfe64',
    'T5 review inputs changed. Restore this round before collecting or comparing responses.');
function base(id) {
    const old = t4.load(id);
    t4.validate(old,id);
    assert.equal(hash(old),original[id],'The T4 response has changed. Check provenance before continuing.');
    return old;
}
function file(id) {
    assert(reviewers.includes(id),'Choose codex, claude or gemini');
    return path.join(__dirname,'responses',id+'.json');
}
function input(id) {
    const old = base(id);
    function order(list,salt) {
        const sorted = list.map(item=>[hash([digest,salt,item.id||item.label]),item]).sort().map(x=>x[1]);
        const n = Math.floor(reviewers.indexOf(id)*list.length/3);
        return sorted.slice(n).concat(sorted.slice(0,n));
    }
    return {questions:order(questions,'axes').map(q=>({...q,options:order(q.options,q.id)})),
        systems:order(systems,'systems').map(s=>({...s,reading:old.systems[s.id]?.reading || '',
            assignment:returning.has(s.id)?'goodness and harmony':'all eleven'}))};
}
function create(id) {
    const data = input(id);
    return {protocol,digest,reviewer:id,model:'',date:'',exposure:'',limitations:'',
        systems:keyed(data.systems.map(s=>s.id),sid=>({
            reading:data.systems.find(s=>s.id===sid).reading,sources:{},
            dimensions:keyed(data.questions.filter(q=>questionsFor(sid).some(x=>x.id===q.id)).map(q=>q.id),
                ()=>({pick:null,status:'',why:'',refs:[]}))
        }))};
}
function validate(r,id) {
    const old = base(id);
    const stats = t4.validatePacket(r,id,{protocol,digest,systems,questionsFor});
    for(const sid of returning) assert.equal(r.systems[sid].reading,old.systems[sid].reading,sid+' scope changed');
    return stats;
}
const load = id=>JSON.parse(fs.readFileSync(file(id),'utf8'));
function main([cmd,id,section,...rest]) {
    assert(!rest.length && (cmd==='input'||!section),'Unexpected arguments');
    if(cmd==='status'&&!id){
        for(const k of reviewers){
            if(!fs.existsSync(file(k))) console.log(k,'missing');
            else try {console.log(JSON.stringify(validate(load(k),k)));}
            catch(e){console.log(k,e.message);process.exitCode=1;}
        }
        return;
    }
    const dest=file(id);
    if(cmd==='start'){
        if(fs.existsSync(dest)) return console.log('Existing file preserved',dest);
        const data=create(id);
        fs.mkdirSync(path.dirname(dest),{recursive:true});
        fs.writeFileSync(dest,JSON.stringify(data,null,2)+'\n',{flag:'wx'});
        return console.log('Created',dest);
    }
    if(cmd==='input'&&['questions','systems'].includes(section))
        return console.log(JSON.stringify(input(id)[section],null,2));
    if(cmd==='check') return console.log(JSON.stringify(validate(load(id),id)));
    throw Error('Use status, start ID, input ID questions|systems or check ID');
}
module.exports={protocol,digest,systems,questions,questionsFor,returning,base,input,create,validate,load};
if(require.main===module)try {main(process.argv.slice(2));}catch(e){console.error(e.message);process.exitCode=1;}
