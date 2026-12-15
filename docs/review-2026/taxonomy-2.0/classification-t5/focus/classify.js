// Independent reassessment. No previous response files or editorial picks are loaded.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {reviewers, keyed, validatePacket} = require('../../classification/classify');
const {questions} = require('../classify');
const systems = require('./systems.json');
const hash = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
const protocol = 'T5-focus-1';
const digest = hash({protocol, systems, questions});
assert.equal(digest, 'a8dcb3965df1f9d27489c37fdaa8bb92566cab5f9b007824fa59261b0d673a77',
    'The two-system packet has changed. Restore this round before comparing.');
function file(id) {
    assert(reviewers.includes(id),'Choose codex, claude or gemini');
    return path.join(__dirname,'responses',id+'.json');
}
function input(id) {
    const index = reviewers.indexOf(id);
    assert(index >= 0,'Unknown reviewer');
    function order(list, salt) {
        const sorted = list.map(x=>[hash([digest,salt,x.id||x.label]),x]).sort().map(pair=>pair[1]);
        const offset = index * Math.max(1,Math.floor(list.length/reviewers.length)) % list.length;
        return sorted.slice(offset).concat(sorted.slice(0,offset));
    }
    return {systems:order(systems,'systems'),questions:order(questions,'questions')
        .map(q=>({...q,options:order(q.options,q.id)}))};
}
function create(id) {
    const packet = input(id);
    return {protocol,digest,reviewer:id,model:'',date:'',exposure:'',limitations:'',
        systems:keyed(packet.systems.map(s=>s.id),()=>({reading:'',sources:{},
            dimensions:keyed(packet.questions.map(q=>q.id),()=>({pick:null,status:'',why:'',refs:[]}))}))};
}
const validate = (r,id)=>validatePacket(r,id,{protocol,digest,systems,questionsFor:()=>questions});
const load = id=>JSON.parse(fs.readFileSync(file(id),'utf8'));
function main([cmd,id,section,...rest]) {
    assert(!rest.length && (!section || cmd==='input'),'Unexpected arguments');
    if(cmd==='status'&&!id) {
        for(const key of reviewers) {
            if(!fs.existsSync(file(key))) console.log(key,'missing');
            else try {console.log(JSON.stringify(validate(load(key),key)));}
            catch(e) {console.error(key,e.message);process.exitCode=1;}
        }
        return;
    }
    const dest=file(id);
    if(cmd==='input'&&['systems','questions'].includes(section))
        return console.log(JSON.stringify(input(id)[section],null,2));
    if(cmd==='start') {
        if(fs.existsSync(dest)) return console.log('Preserved',dest);
        fs.mkdirSync(path.dirname(dest),{recursive:true});
        fs.writeFileSync(dest,JSON.stringify(create(id),null,2)+'\n',{flag:'wx'});
        return console.log('Created',dest);
    }
    if(cmd==='check') return console.log(JSON.stringify(validate(load(id),id)));
    throw Error('Use start ID, input ID questions|systems, check ID or status');
}
module.exports = {systems,questions,input,create,load,validate};
if(require.main===module) try {main(process.argv.slice(2));}catch(e){console.error(e.message);process.exitCode=1;}
