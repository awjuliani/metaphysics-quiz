// The portable packet has the same directory layout as the repository.
// The short copy is always shown before the illustrations and the v1.9 comparison.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const read = file => fs.readFileSync(path.resolve(__dirname,file),'utf8').replace(/\r\n/g,'\n');
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const reviewers = ['codex','claude','gemini'];
const choices = ['a','b','both','neither'];
const prior = {ontology:'ontology', unity:'topology', structure:null, manifestation:'manifestation',
    dynamics:'dynamics', modality:null, purpose:'teleology', divinity:'divinity', character:'character', value:'axiology'};
const axes = Object.keys(prior);
const raw = [read('../t2.md'),read('../t2-interpretations.md'),read('../../../../data/dimensions.json')];
const digest = hash(raw);
assert.equal(digest,'0e113cc349c0410ac49fb92232982a55c5fc236fe9ade3a1c1f5d4771bbc4928','T2 inputs changed. Restore the original packet before reviewing.');
const copy = raw[0].split(/^## (?=\d+\. )/m);
const intro = copy.shift().trim().split('\n').at(-1);
const guide = raw[1].split(/^## (?=\d+\. )/m).slice(1);
const old = JSON.parse(raw[2]);
const pairs = list => list.flatMap((a,i)=>list.slice(i+1).map(b=>a+'+'+b));
const keyed = (keys,fn) => Object.fromEntries(keys.map(k=>[k,fn(k)]));
const rows = block => block.split('\n').filter(line=>line.startsWith('| ')).slice(1)
    .map(line=>line.slice(1,-1).split('|').map(s=>s.trim()));
function order(list,reviewer,salt) {
    const out = list.slice().sort((a,b)=>hash([salt,a]).localeCompare(hash([salt,b]),'en'));
    const offset = reviewers.indexOf(reviewer)*Math.floor(list.length/3);
    return out.slice(offset).concat(out.slice(0,offset));
}
function input(reviewer, revealed=false) {
    assert(reviewers.includes(reviewer));
    const questions = order(axes,reviewer,'T2').map(id=>{
        const i=axes.indexOf(id), block=copy[i], heading=block.split('\n')[0];
        assert.equal(heading,guide[i].split('\n')[0]);
        assert.equal(heading.split(' ')[1].toLowerCase(),id);
        const labels=rows(block);
        const item={id, heading, question:block.match(/^\*\*(.+\?)\*\*$/m)[1],
            options:keyed(order(choices,reviewer,id),k=>labels[choices.indexOf(k)])};
        if(revealed) {
            const illustrations=rows(guide[i]);
            item.context=guide[i].split('\n')[2];
            item.examples=keyed(Object.keys(item.options),k=>{
                const [label,first,second]=illustrations[choices.indexOf(k)];
                assert.equal(label,item.options[k][0]);
                return {first,second};
            });
            item.boundary=guide[i].split('**Try the distinction.** ')[1].trim();
            const former=old.find(d=>d.id===prior[id]);
            assert.equal(Boolean(former),Boolean(prior[id]));
            item.v19=former ? {...former,options:order(former.options,reviewer,'old/'+id)} : null;
        }
        return item;
    });
    if(revealed) return {intro,geometry:'Opposite pairs are a/b and both/neither. The four other pairs are adjacent.',questions};
    return {intro,questions};
}
module.exports={reviewers,choices,prior,axes,digest,hash,pairs,keyed,input};
