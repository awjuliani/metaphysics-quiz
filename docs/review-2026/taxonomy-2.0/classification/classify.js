'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const packet = require('./input.json');
const {questions, systems} = packet;
const hash = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
const digest = hash(packet);
assert.equal(digest,'bbb1574de37cc076eca9cbbd3c0b5b64ce5b3abf06089399618ad4a072e69f75',
    'The T4 packet has changed. Restore the original input.json.');
const protocol = 'T4-classification-1';
const reviewers = ['codex','claude','gemini'];
const statuses = ['fit','partial','disputed','gap','reject','unknown'];
const keyed = (items, fn) => Object.fromEntries(items.map(x => [x,fn(x)]));
function file(id) {
    assert(reviewers.includes(id),'Choose codex, claude or gemini');
    return path.join(__dirname,'responses',id+'.json');
}
function input(id) {
    const n = reviewers.indexOf(id);
    assert(n >= 0,'Choose codex, claude or gemini');
    // Rotate a seeded shuffle. Every item occupies three different presentation slots.
    function order(list, salt) {
        const shuffled = list.map((v,k)=>[hash([digest,salt,k]),v]).sort().map(([,v])=>v);
        const offset = n * Math.floor(list.length/3);
        return shuffled.slice(offset).concat(shuffled.slice(0,offset));
    }
    return {...packet, systems:order(systems,'systems'),
        questions:order(questions,'questions').map(q=>({...q,options:order(q.options,q.id)}))};
}
function create(id) {
    const data = input(id);
    const axes = data.questions.map(q=>q.id);
    return {protocol,digest,reviewer:id,model:'',date:'',exposure:'',limitations:'',
        systems:keyed(data.systems.map(s=>s.id),()=>({
            reading:'',sources:{},
            dimensions:keyed(axes,()=>({pick:null,status:'',why:'',refs:[]}))
        }))};
}
function start(id) {
    const dest = file(id);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    if (fs.existsSync(dest)) return console.log('Existing file preserved. Resume or validate',dest);
    fs.writeFileSync(dest,JSON.stringify(create(id),null,2)+'\n',{flag:'wx'});
    console.log('Created',dest);
}
function keys(o,expected,where) {
    assert(o && typeof o==='object' && !Array.isArray(o),where+' needs an object');
    const missing = expected.filter(k=>!Object.hasOwn(o,k));
    const extra = Object.keys(o).filter(k=>!expected.includes(k));
    assert(!missing.length && !extra.length,where+' missing ['+missing+'] extra ['+extra+']');
}
function text(s,where) {
    assert(typeof s==='string' && s.trim() && !/^(<|todo\b|tbd\b|placeholder\b|\.\.\.$)/i.test(s.trim()),where+' needs text');
}
function checked(system,cell) {
    return cell.refs.some(key=>system.sources[key].access==='checked');
}
function validate(r,id) {
    return validatePacket(r,id,{protocol,digest,systems,questionsFor:()=>questions});
}
// Follow-up rounds may ask different questions for new and returning systems.
function validatePacket(r,id,{protocol,digest,systems,questionsFor}) {
    file(id);
    keys(r,['protocol','digest','reviewer','model','date','exposure','limitations','systems'],'report');
    assert.equal(r.protocol,protocol,'Wrong review round');
    assert.equal(r.digest,digest,'Wrong classification input');
    assert.equal(r.reviewer,id,'Reviewer does not match filename');
    text(r.model,'model');
    text(r.exposure,'exposure');
    assert(typeof r.limitations==='string','Explain limitations or leave the string empty');
    assert(/^\d{4}-\d{2}-\d{2}$/.test(r.date) && new Date(r.date).toISOString().startsWith(r.date),'Use YYYY-MM-DD');
    keys(r.systems,systems.map(s=>s.id),'systems');
    const counts = keyed(statuses,()=>0);
    let judgments = 0;
    let unchecked = 0;
    for(const [sid,s] of Object.entries(r.systems)) {
        keys(s,['reading','sources','dimensions'],sid);
        text(s.reading,sid+'.reading');
        assert(s.sources && typeof s.sources==='object' && !Array.isArray(s.sources),sid+' needs sources object');
        for(const [key,source] of Object.entries(s.sources)){
            const where = sid+'.sources.'+key;
            text(key,where);
            keys(source,['work','locator','access','url'],where);
            text(source.work,where+'.work');
            assert(['checked','lead'].includes(source.access),where+' invalid access');
            if(source.access==='checked' || source.locator!==null) text(source.locator,where+'.locator');
            assert(source.url===null || (typeof source.url==='string' && /^https?:\/\//.test(source.url)
                && URL.canParse(source.url)),where+' invalid URL');
        }
        const questions = questionsFor(sid);
        judgments += questions.length;
        keys(s.dimensions,questions.map(q=>q.id),sid+'.dimensions');
        for(const q of questions){
            const c = s.dimensions[q.id], where = sid+'.'+q.id;
            keys(c,['pick','status','why','refs'],where);
            assert(statuses.includes(c.status),where+' invalid status');
            const allowed = ['fit','partial'].includes(c.status) ? q.options.map(o=>o.label) : [null];
            assert(allowed.includes(c.pick),where+' expected one of '+JSON.stringify(allowed));
            text(c.why,where+'.why');
            assert(Array.isArray(c.refs) && new Set(c.refs).size===c.refs.length &&
                c.refs.every(k=>typeof k==='string' && Object.hasOwn(s.sources,k)),where+' invalid refs');
            if (!checked(s,c)) unchecked++;
            counts[c.status]++;
        }
    }
    if (unchecked===judgments) text(r.limitations,'limitations when no evidence was checked');
    return {reviewer:id,judgments,placements:counts.fit+counts.partial,counts,unchecked};
}
function load(id) {
    return JSON.parse(fs.readFileSync(file(id),'utf8'));
}
function main([cmd,id,section,...rest]) {
    assert(!rest.length && (!section || cmd==='input'),'Unexpected arguments');
    if(cmd==='start') return start(id);
    if(cmd==='input'){
        const data = input(id);
        assert(!section || ['questions','systems'].includes(section),'Use questions or systems');
        const part = section==='questions'?{intro:data.intro,questions:data.questions}:section?data.systems:data;
        return console.log(JSON.stringify(part,null,2));
    }
    if(cmd==='check') return console.log(JSON.stringify(validate(load(id),id)));
    assert(cmd==='status' && !id,'Use start, input, check or status');
    for(const who of reviewers){
        if(!fs.existsSync(file(who))) console.log(who,'missing');
        else try {console.log(JSON.stringify(validate(load(who),who)));}
        catch(e){console.log(who,'unfinished or invalid:',e.message);}
    }
}
module.exports = {reviewers,systems,questions,statuses,keyed,checked,load,validate,validatePacket,create,input};
if(require.main===module) {
    try {main(process.argv.slice(2));}
    catch(e){console.error(e.message);process.exitCode=1;}
}
