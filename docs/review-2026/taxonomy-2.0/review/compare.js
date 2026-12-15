// Output categorical votes with reviewer IDs. Inspect the originals before recommending edits.
'use strict';
const {reviewers,axes,choices,pairs,keyed,input} = require('./input');
const {load,check} = require('./review');
function compare(reports) {
    const evidence = reviewers.map(id=>check(reports[id],id));
    const vote = select => {
        const byReviewer=keyed(reviewers,id=>select(reports[id]));
        const counts=new Map();
        for(const value of Object.values(byReviewer)) counts.set(value,1+(counts.get(value)||0));
        const [top,total]=[...counts].sort((a,b)=>b[1]-a[1])[0];
        return {byReviewer,matching:total,majority:total>1?top:null};
    };
    const questions=input('codex').questions;
    const dimensions=keyed(axes,axis=>{
        const d=r=>r.dimensions[axis], f=r=>r.first[axis];
        const expected=key=>['a+b','both+neither'].includes(key)?'far':'near';
        return {
            decision:vote(r=>d(r).decision),
            comparison:vote(r=>d(r).comparison.verdict),
            changedCases:reviewers.filter(id=>d(reports[id]).choice!==f(reports[id]).choice),
            criteria:keyed(Object.keys(d(reports.codex).criteria),k=>vote(r=>d(r).criteria[k])),
            distances:keyed(pairs(choices),k=>({expected:expected(k),...vote(r=>f(r).distances[k])})),
            corners:keyed(choices,k=>({
                label:questions.find(q=>q.id===axis).options[k][0],
                clarity:vote(r=>f(r).corners[k].clarity),
                support:vote(r=>d(r).corners[k].support),
                firstExample:vote(r=>d(r).corners[k].first),
                secondExample:vote(r=>d(r).corners[k].second)
            }))
        };
    });
    return {evidence,metadata:keyed(reviewers,id=>{
        const {model,date,exposure,research,limitations}=reports[id];
        return {model,date,exposure,research,limitations};
    }),overall:vote(r=>r.overall.verdict),dimensions,
    overlap:keyed(pairs(axes),k=>vote(r=>r.overlap[k].relation))};
}
if(require.main===module) {
    try {
        const summary=compare(keyed(reviewers,load));
        if(process.argv.includes('--json'))console.log(JSON.stringify(summary,null,2));
        else {
            console.log('Reviewer order:',reviewers.join(', '));
            const list=v=>Object.values(v.byReviewer).join(' / ');
            console.table(axes.map(axis=>{
                const d=summary.dimensions[axis];
                return {axis,decision:list(d.decision),comparison:list(d.comparison),
                    changedCases:d.changedCases.length};
            }));
            console.log('Overall:',list(summary.overall));
            console.log('Matching categories do not establish agreement on reasons or edits. Use --json for all cells.');
        }
    } catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports=compare;
