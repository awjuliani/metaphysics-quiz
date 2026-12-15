// Run from any directory with Node 20+. Validate sample membership, not interpretations.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {systems, reviewers, dimensions} = require('../catalogue-1.9/input');
const read = file => fs.readFileSync(join(__dirname,file),'utf8');
const drafts = read('ten.md').split(/^## (?=\d+\. )/m).slice(1);
const questions = drafts.map((block,i)=>{
    const title = block.match(/^(\d+)\. (.+?) ·/);
    assert.equal(Number(title[1]),i+1);
    const options = [...block.matchAll(/^\| (.+?) \| (.+?) \|$/gm)].slice(1).map(m=>m.slice(1));
    assert.equal(options.length,4);
    assert.deepEqual(options.slice(2).map(r=>r[0]),['Both','Neither']);
    return {label:title[2],q:block.match(/\*\*(.*?)\*\*/)[1],options};
});
assert.deepEqual(questions.map(x=>x.label),['Ontology','Unity','Structure','Manifestation','Dynamics','Modality','Purpose','Divinity','Character','Value']);
const sections=read('evaluation.md').split(/^### (?=\d+\. )/m).slice(1);
assert.equal(sections.length,questions.length);
const statuses=[];
for (const [i,section] of sections.entries()) {
    assert.ok(section.startsWith((i+1)+'. '+questions[i].label+' ·'));
    const rows=[...section.matchAll(/^\| (.+?) \| \*\*(Example|Reading|Model|Unresolved)\.\*\*/gm)];
    assert.deepEqual(rows.map(r=>r[1]),questions[i].options.map(o=>o[0]));
    statuses.push(...rows.map(r=>r[2]));
}
console.log('Corner evidence', Object.fromEntries([...new Set(statuses)].map(k=>[k,statuses.filter(s=>s===k).length])));
const prior = ['ontology','topology',null,'manifestation','dynamics',null,'teleology','divinity','character','axiology'];
const reports = reviewers.map(id=>new Map(require('../catalogue-1.9/responses/'+id+'.json').systems.map(x=>[x.id,x.dimensions])));
const cases = new Map();
for(const {id} of systems) for (const axis of prior.filter(Boolean)){
    const notes=reports.map(r=>r.get(id)[axis]);
    if(notes.filter(n=>n.status==='gap').length>=2) cases.set(axis+'/'+id,'Gap');
    if(notes.every(n=>n.status==='fit'&&n.pick===notes[0].pick)) cases.set(axis+'/'+id,'Control');
}
const sample = [];
let q;
for(const line of read('cases.md').split('\n')){
    const title=line.match(/^## (\d+)\. (.+)$/);
    if(title){
        q=Number(title[1])-1;
        assert.equal(questions[q].label,title[2]);
    }
    if(!/^\| [a-z]/.test(line)) continue;
    const [id,kind,answer,result,why]=line.slice(2,-2).split(' | ');
    const key=prior[q]+'/'+id;
    assert.equal(kind,cases.get(key),key);
    assert.ok(why && ['Direct','Check','Open'].includes(result));
    assert.ok(result==='Open'?answer==='—':questions[q].options.some(o=>o[0]===answer),key);
    sample.push({q,kind,result});
    cases.delete(key);
}
assert.deepEqual([...cases.keys()],[]);
const summarize = rows=>['Direct','Check','Open'].map(x=>rows.filter(r=>r.result===x).length);
const count = s=>s.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)?.length||0;
const old = dimensions.map(d=>[d.question,...d.options.map(o=>o.label)]);
const revised = questions.map(d=>[d.q,...d.options.map(o=>o.join(' '))]);
const length = list=>list.flat().map(count).reduce((a,b)=>a+b,0);
const byAxis=questions.map(({label},q)=>{
    const col = kind=>summarize(sample.filter(r=>r.q===q&&r.kind===kind)).join('/');
    return {label,gaps:col('Gap'),controls:col('Control'),words:length([revised[q]]),
        old:prior[q]?length([old[dimensions.findIndex(d=>d.id===prior[q])]]):null};
});
console.table(byAxis);
for (const kind of ['Gap','Control']) console.log(kind, summarize(sample.filter(r=>r.kind===kind)));
console.log('Words (v1.9, T1 inherited subjects, T1 complete)',length(old),length(revised.filter((_,i)=>prior[i])),length(revised));
console.log('Longest answer (v1.9, T1)',...[old,revised].map(qs=>Math.max(...qs.flatMap(x=>x.slice(1).map(count)))));
