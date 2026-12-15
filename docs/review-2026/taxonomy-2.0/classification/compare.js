// Read-only. Agreement is categorical, independent of the eventual quiz distance.
'use strict';
const assert = require('node:assert/strict');
const {reviewers,systems,questions,keyed,checked,load,validate} = require('./classify');

function tally(votes) {
    const picks = votes.map(v=>v.pick).filter(v=>v!==null);
    const majority = picks.find(p=>picks.filter(q=>p===q).length>=2) ?? null;
    const verdict = picks.length<3 ? (majority ? 'twoWithAbstention':'unresolved')
        : !majority ? 'split' : picks.every(p=>p===majority) ? 'unanimous':'majority';
    const supporters = votes.filter(v=>majority!==null && v.pick===majority);
    return {verdict,majority,clearSupport:supporters.filter(v=>v.status==='fit').length,
        checkedSupport:supporters.filter(v=>v.checked).length};
}
function summary(rows) {
    const count = verdict => rows.filter(r=>r.verdict===verdict).length;
    const unanimous = count('unanimous'), majority = count('majority'), split = count('split');
    return {total:rows.length,threeVotes:unanimous+majority+split,unanimous,
        allClear:rows.filter(r=>r.clearSupport===3).length,
        allChecked:rows.filter(r=>r.checkedSupport===3).length,
        majority,split,twoWithAbstention:count('twoWithAbstention'),unresolved:count('unresolved')};
}
function compare(reports) {
    const reviewersInfo = keyed(reviewers,id=>{
        const r = reports[id];
        return {...validate(r,id),model:r.model,date:r.date,exposure:r.exposure,limitations:r.limitations};
    });
    const rows = systems.flatMap(({id,name})=>questions.map(q=>{
        const votes = keyed(reviewers,key=>{
            const s = reports[key].systems[id], c = s.dimensions[q.id];
            return {...c,checked:checked(s,c)};
        });
        return {id,name,axis:q.id,...tally(Object.values(votes)),votes};
    }));
    const pairwise = [];
    reviewers.forEach((a,i)=>reviewers.slice(i+1).forEach(b=>{
        const common = rows.filter(({votes:v})=>v[a].pick!==null && v[b].pick!==null);
        pairwise.push({a,b,comparable:common.length,
            agree:common.filter(({votes:v})=>v[a].pick===v[b].pick).length});
    }));
    return {protocol:reports.codex.protocol,digest:reports.codex.digest,reviewers:reviewersInfo,
        overall:summary(rows),pairwise,
        byDimension:keyed(questions.map(q=>q.id),axis=>summary(rows.filter(r=>r.axis===axis))),
        bySystem:keyed(systems.map(s=>s.id),id=>summary(rows.filter(r=>r.id===id))),
        readings:keyed(systems.map(s=>s.id),id=>keyed(reviewers,key=>{
            const {reading,sources}=reports[key].systems[id];
            return {reading,sources};
        })),rows};
}
function print(result) {
    console.table({overall:result.overall,...result.byDimension});
    console.table(result.pairwise);
    console.log('AllClear and allChecked are separate subsets of unanimous. TwoWithAbstention is separate from 2–1.');
    console.log('Use --json for all 400 decisions, each reviewer’s rationale and the evidence.');
}
module.exports = {tally,summary,compare};
if(require.main===module) {
    try {
        const args = process.argv.slice(2);
        assert(!args.length || (args.length===1 && args[0]==='--json'),'Use node compare.js [--json]');
        const result = compare(keyed(reviewers,load));
        if(args.length) console.log(JSON.stringify(result,null,2));
        else print(result);
    } catch(e) {console.error(e.message);process.exitCode=1;}
}
