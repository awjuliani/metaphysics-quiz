// Run with Node 20+. Check coverage and copy length, not philosophical merit.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dimensions = require('../../../data/dimensions.json');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const names = ['Ontology', 'Unity', 'Structure', 'Manifestation', 'Dynamics',
    'Modality', 'Purpose', 'Divinity', 'Character', 'Value'];

function sections(file, width) {
    const blocks = read(file).split(/^## (?=\d+\. )/m).slice(1);
    assert.equal(blocks.length, names.length, file);
    return blocks.map((block, i) => {
        const heading = block.split('\n')[0];
        assert.ok(heading.startsWith((i+1)+'. '+names[i]+' · '), heading);
        const rows = block.split('\n').filter(line=>line.startsWith('| ')).slice(1)
            .map(line=>line.slice(1,-1).split('|').map(cell=>cell.trim()));
        assert.equal(rows.length, 4, heading);
        for(const row of rows) {
            assert.equal(row.length, width, heading);
            assert.ok(row.every(Boolean), heading);
        }
        const labels = rows.map(row=>row[0]);
        assert.equal(new Set(labels).size,4);
        assert.deepEqual(labels.slice(2),['Both','Neither']);
        return {heading,rows,labels,stem:block.match(/^\*\*(.+\?)\*\*$/m)?.[1]};
    });
}
const original = sections('ten.md', 2);
const draft = sections('t2.md', 2);
const guide = sections('t2-interpretations.md', 3);
for (const [i,d] of draft.entries()) {
    assert.deepEqual(d.labels,original[i].labels);
    assert.deepEqual(d.labels,guide[i].labels);
    assert.equal(d.heading,guide[i].heading);
    for (const [,first,second] of guide[i].rows) assert.notEqual(first,second);
}
function copy(questions) {
    return questions.map(({stem,rows})=>{
        assert.ok(stem);
        return [stem,...rows.map(row=>row.join(' '))];
    });
}
function words(s) {
    return s.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)?.length || 0;
}
const live=dimensions.map(d=>[d.question,...d.options.map(o=>o.label)]);
for (const [version,qs] of [['v1.9',live],['T1',copy(original)],['T2',copy(draft)]]) {
    const lengths=qs.map(q=>q.map(words));
    console.log(version,{questions:qs.length,words:lengths.flat().reduce((a,b)=>a+b,0),
        longestChoice: Math.max(...lengths.flatMap(q=>q.slice(1)))});
}
console.log('Verified all 40 T2 choices with two illustrative readings each.');
