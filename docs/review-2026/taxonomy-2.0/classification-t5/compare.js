// Read-only comparison. Keep evidence and model identities separate by review round.
'use strict';
const {reviewers,keyed,checked} = require('../classification/classify');
const {tally,summary} = require('../classification/compare');
const {protocol,digest,systems,questions,questionsFor,returning,base,load,validate} = require('./classify');

function compare(reports) {
    const prior=keyed(reviewers,base);
    const stats=keyed(reviewers,k=>validate(reports[k],k));
    const rows=systems.flatMap(({id,name})=>questions.map(q=>{
        const round=questionsFor(id).includes(q)?'T5':'T4';
        const votes=keyed(reviewers,k=>{
            const report=(round==='T5'?reports:prior)[k];
            const s=report.systems[id], c=s.dimensions[q.id];
            return {...c,checked:checked(s,c),sources:c.refs.map(key=>s.sources[key])};
        });
        return {id,name,axis:q.id,round,...tally(Object.values(votes)),votes};
    }));
    function metadata({model,date,exposure,limitations}) {return {model,date,exposure,limitations};}
    return {protocol,digest,reviewers:keyed(reviewers,k=>({T4:metadata(prior[k]),T5:metadata(reports[k]),stats:stats[k]})),
        readings:keyed(systems.map(s=>s.id),sid=>keyed(reviewers,k=>reports[k].systems[sid].reading)),
        groups:{retained:summary(rows.filter(r=>r.round==='T4')),
            replacement:summary(rows.filter(r=>r.round==='T5'&&returning.has(r.id))),
            additions:summary(rows.filter(r=>!returning.has(r.id))),overall:summary(rows)},
        byDimension:keyed(questions.map(q=>q.id),axis=>summary(rows.filter(r=>r.axis===axis))),rows};
}
module.exports={compare};
if(require.main===module)try {
    const data=compare(keyed(reviewers,load));
    if(process.argv[2]==='--json') console.log(JSON.stringify(data,null,2));
    else {console.table(data.groups);console.table(data.byDimension);}
}catch(e){console.error(e.message);process.exitCode=1;}
