// Generate a Markdown register from the unmodified local reports. No source prose is executed.
'use strict';
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {createHash} = require('node:crypto');
const {axes,reviewers,choices,pairs,keyed,input,digest} = require('./input');
const reports = keyed(reviewers,require('./review').load);
const {dimensions,overlap} = require('./compare')(reports);
const items = input('codex',true).questions;
const name = a => a[0].toUpperCase()+a.slice(1);
const joins = key => key.split('+').map(name).join(' × ');
const label = (a,k) => items.find(x=>x.id===a).options[k]?.[0] ?? k;
const votes = v => reviewers.map(id=>v.byReviewer[id]);
const triple = v => votes(v).join(' / ');
const count = (xs,x) => xs.filter(y=>y===x).length;
const print = console.log;
function table(header,rows){
    const line = row => print('| '+row.map(v=>String(v).replaceAll('|','／').replace(/[\r\n]+/g,' ')).join(' | ')+' |');
    print('');
    line(header);
    line(header.map(()=>'---'));
    rows.forEach(row=>{assert.equal(row.length,header.length); line(row);});
    print('');
}
const corners=axes.flatMap(a=>choices.map(k=>({a,k,...dimensions[a].corners[k]})));
const criteria=Object.keys(dimensions.ontology.criteria);
const distances=pairs(choices);
const tests=axes.flatMap(a=>distances.map(k=>({a,k,...dimensions[a].distances[k]})));
const illustrations=corners.flatMap(c=>[c.firstExample,c.secondExample]);
assert.equal(tests.length,60);
assert.equal(illustrations.length,80);
print('# T2 review register');
print('\n[Interpretation and decisions](findings.md) · [Wording](../t2.md) · [Examples](../t2-interpretations.md) · [Method](instructions.md)');
print('\nEvery slash-separated triple follows **Codex / Claude / Gemini**. A and B are the first and second named poles in the reference sheet, regardless of display order. Categories describe judgments on this wording. Agreement on a rating need not imply agreement about an example, argument or remedy.');
table(['Question','Action','Against v1.9 or added subject','Change of case choice'], axes.map(a=>{
    const d=dimensions[a];
    return [name(a),triple(d.decision),triple(d.comparison),d.changedCases.map(name).join(', ')||'—'];
}));
print('## First reading and second reading');
print('\nEach reviewer invented a different case. Read across a cell to compare that case before and after. A single label is unchanged. Do not take a majority vote across cases. The second pass included examples, context, v1.9 and research.');
table(['Question',...reviewers.map(name)],axes.map(a=>[name(a),...reviewers.map(id=>{
    const r=reports[id], f=r.first[a].choice, s=r.dimensions[a].choice;
    return label(a,f)+(f===s?'':' → '+label(a,s));
})]));
print('## First reading distances');
print('\nN = near, F = far, U = unclear, S = same. The expected relation follows the proposed square. Counts retain unclear ratings in the denominator.');
table(['Pair','Expected','Near','Far','Unclear','Same','Majority matches / 10'], distances.map(k=>{
    const rows=tests.filter(t=>t.k===k), all=rows.flatMap(votes);
    return [joins(k),rows[0].expected,...['near','far','unclear','same'].map(x=>count(all,x)),rows.filter(t=>t.majority===t.expected).length];
}));
const compact = (v,codes) => votes(v).map(x=>codes[x]).join('');
table(['Question',...distances.map(joins),'Matches / 18'],axes.map(a=>{
    const rows=tests.filter(t=>t.a===a);
    return [name(a),...rows.map(t=>compact(t,{near:'N',far:'F',unclear:'U',same:'S'})),
        rows.reduce((n,t)=>n+count(votes(t),t.expected),0)];
}));
print('## First clarity, evidence and example fidelity');
print('\nEach three-letter entry follows the reviewer order above. Clarity uses C clear, A ambiguous, O opaque. Support uses D documented, I interpretive, C constructed, U unresolved. These are self-reports. See the evidence caveat below. Example ratings use F fits, S stretches, X contradicts and U unclear. Example 1 and 2 follow the [illustrations](../t2-interpretations.md).');
table(['Question','Choice','Clarity','Support','Example 1','Example 2'],corners.map(c=>{
    const fit=v=>compact(v,{fits:'F',stretches:'S',contradicts:'X',unclear:'U'});
    return [name(c.a),c.label,compact(c.clarity,{clear:'C',ambiguous:'A',opaque:'O'}),
        compact(c.support,{documented:'D',interpretive:'I',constructed:'C',unresolved:'U'}),fit(c.firstExample),fit(c.secondExample)];
}));
print('## Eleven criteria');
print('\nP = pass, R = risk, F = fail, U = unknown. Each triplet represents the three reviewers in the same order. The table is split for legibility.');
table(['Criterion','Pass','Risk','Fail','Unknown','Majority pass / 10','Unanimous pass / 10'],criteria.map(k=>{
    const rows=axes.map(a=>dimensions[a].criteria[k]);
    return [name(k),...['pass','risk','fail','unknown'].map(x=>count(rows.flatMap(votes),x)),
        rows.filter(v=>v.majority==='pass').length,rows.filter(v=>count(votes(v),'pass')===3).length];
}));
for(const group of [criteria.slice(0,6),criteria.slice(6)]) {
    table(['Question',...group.map(name)],axes.map(a=>[name(a),...group.map(k=>compact(dimensions[a].criteria[k],
        {pass:'P',risk:'R',fail:'F',unknown:'U'}))]));
}
print('## All cross-question pairs');
print('\nAn implication vote applies to specific choices under particular meanings. Inspect direction and assumptions in the reports before using it.');
table(['Pair',...reviewers.map(name),'Majority category'],Object.entries(overlap).map(([key,v])=>[joins(key),...votes(v),v.majority??'split']));
print('## Audit trail');
print('\nChecks cover the supplied JSON and the recorded first-reading digest. They cannot prove isolation or evaluate the cited texts. Gemini identifies its references marked checked as web-search summaries. These are research leads for verification. Source counts below use the reviewers’ own labels.');
table(['Reviewer','Model reported','Review date','Research','References marked checked','Clear / 40','Examples rated fits / 80','Distances matching / 60'],reviewers.map(id=>{
    const r=reports[id];
    return [name(id),r.model,r.date,r.research,Object.values(r.sources).filter(s=>s.access==='checked').length,
        corners.filter(c=>c.clarity.byReviewer[id]==='clear').length,illustrations.filter(c=>c.byReviewer[id]==='fits').length,
        tests.filter(t=>t.byReviewer[id]===t.expected).length];
}));
print('Rebuild with `node report.js > register.md` from the review directory with all three original files. SHA-256 fingerprints follow.\n');
print('- Shared input package \u0060'+digest+'\u0060');
for(const id of reviewers) {
    const data=readFileSync(join(__dirname,'responses',id+'.json'));
    print('- '+name(id)+' file \u0060'+createHash('sha256').update(data).digest('hex')+'\u0060');
}
