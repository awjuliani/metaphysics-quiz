// Maintainer only. Keep earlier scores and all reviewer responses out of the packet.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const Catalogue = require('../../../../js/catalogue');
const {catalogue} = require('../../../../scripts/catalogue-v1.9');
const edits = require('../../../../data/editorial-v1.9.json');
const systems = Catalogue.edition(catalogue(), edits).map(({name, description, primary_source}) =>
    ({id: Catalogue.id(name), name, description, primary_source}));
const sections = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8')
    .replaceAll('\r\n','\n').split(/^## (?=\d+\. )/m);
const [heading,...copy] = sections('t4.md');
const [, ...guide] = sections('t4-interpretations.md');
const rows = section => section.split('\n').filter(line => line.startsWith('| ')).slice(1)
    .map(line => line.slice(1,-1).split('|').map(s => s.trim()));
const intro = heading.trim().split('\n').at(-1);
const questions = copy.map((body,i) => {
    const title = body.split('\n')[0];
    assert.equal(guide[i].split('\n')[0],title);
    const id = title.split(' ')[1].toLowerCase();
    const examples = rows(guide[i]);
    const options = rows(body).map(([label, meaning],j) => {
        const [name, first, second] = examples[j];
        assert.equal(name,label);
        return {label,meaning,examples:[first,second]};
    });
    assert.equal(options.length,4);
    assert.deepEqual(options.slice(2).map(o=>o.label),['Both','Neither']);
    return {id,question:body.match(/^\*\*(.+\?)\*\*$/m)[1],context:guide[i].split('\n')[2],
        options,boundary:guide[i].split('**Try the distinction.** ')[1].trim()};
});
assert.equal(new Set(questions.map(q=>q.id)).size,10);
assert.equal(new Set(systems.map(s=>s.id)).size,40);
const snapshot = {taxonomy:'T4',catalogue:'v1.9.1',intro,questions,systems};
const file = path.join(__dirname,'input.json');
if (process.argv[2] === '--create') fs.writeFileSync(file, JSON.stringify(snapshot,null,2)+'\n',{flag:'wx'});
assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')),snapshot,'Source wording or catalogue changed');
console.log('Verified T4 questions, interpretations and 40 public catalogue entries.');
