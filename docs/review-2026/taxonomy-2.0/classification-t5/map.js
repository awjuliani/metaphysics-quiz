// T5 research preview. Coordinates only illustrate the distances. Arrow sets are exact.
'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const reference = require('./map-b.json');
const {crossings,angularResolution,clearance,visibleLinks} = require('./map-geometry');
const {forMatrix} = require('../../../../scripts/map-layout');
const {sumDistance} = require('./register');
const {validateCatalogue} = require('./focus/catalogue');
const catalogue = require('./catalogue.json');
validateCatalogue(catalogue);
const systems = catalogue.map(({id,name})=>({id,name}));
const axes = Object.keys(catalogue[0].profile);
const vectors = catalogue.map(s=>axes.map(key=>s.profile[key]));
// Two integer steps per dimension. The diagram optimizer uses units of 1/16.
const steps = vectors.map(x=>vectors.map(y=>2*sumDistance(x,y)));
const max = 2*axes.length;
const nearest = steps.map((row,i)=>{
    const best = Math.min(...row.filter((_,j)=>i!==j));
    return row.flatMap((d,j)=>d===best ? [j] : []);
});
const links = nearest.flatMap((ns,i)=>ns.flatMap(j=>{
    const mutual=nearest[j].includes(i);
    return mutual&&i>j ? [] : [{from:i,to:j,mutual}];
}));
const config = {seed:reference.seed,spread:reference.spread};
function project(){
    // B includes a final spacing pass. Refitting the seed alone loses those edits.
    assert.equal(createHash('sha256').update(JSON.stringify(steps)).digest('hex'),
        reference.distanceSha256,'Distance matrix changed. Review the T5 reference layout.');
    const points=systems.map(({id})=>reference.points[id]);
    const fit = forMatrix(steps.map(row=>row.map(d=>d*16/max)),config);
    const metrics=fit.measure(points.flat());
    const focusOnly=reference.focusOnly.map(([a,b])=>{
        const index=links.findIndex(({from,to,mutual})=>
            !mutual&&systems[from].id===a&&systems[to].id===b&&nearest[from].length>1);
        assert(index>=0,'Expected a tied one-way link from '+a+' to '+b);
        return index;
    });
    const display={focusOnly,crossings:crossings(points,links)};
    const overview=visibleLinks({links,display});
    assert.equal(crossings(points,overview).length,0,'Review T5 overview crossings');
    display.overviewAngles=angularResolution(points,overview);
    display.minimumClearance=clearance(points,links);
    return {systems,axes,vectors,steps,max,nearest,links,config,metrics,points,display};
}
function verify(){
    // Cross-check every pair with direct set arithmetic, independent of sumDistance.
    const {questions}=require('./classify');
    const sets=catalogue.map(s=>questions.map(q=>{
        const label=s.profile[q.id];
        return new Set(label==='Neither'?[]:label==='Both'?q.options.slice(0,2).map(o=>o.label):[label]);
    }));
    assert.deepEqual(axes,questions.map(q=>q.id));
    for(const [i,a] of sets.entries()){
        const row=sets.map(b=>a.reduce((total,x,k)=>{
            const y=b[k], union=new Set([...x,...y]).size;
            return total+(union?2*(1-[...x].filter(v=>y.has(v)).length/union):0);
        },0));
        assert.deepEqual(row,steps[i]);
        assert.equal(row.filter(x=>x===0).length,1);
        const adjacent = links.flatMap(l=>l.from===i?[l.to]:l.mutual&&l.to===i?[l.from]:[]).sort((a,b)=>a-b);
        assert.deepEqual(adjacent,nearest[i]);
    }
}
module.exports={project,verify,visibleLinks};
if(require.main===module){
    verify();
    const data=project();
    assert.equal(data.metrics.misses,0,'Review projection after changing a system');
    if(process.argv.includes('--json'))console.log(JSON.stringify(data));
    else {
        console.log('T5 layout B',data.config,{overviewLinks:visibleLinks(data).length,
            ...data.display.overviewAngles,minimumClearance:data.display.minimumClearance});
        console.log(data.metrics,{mutual:links.filter(l=>l.mutual).length,oneWay:links.filter(l=>!l.mutual).length,
            tied:nearest.filter(ns=>ns.length>1).length});
        for(const [i,js] of nearest.entries())
            console.log(systems[i].name,(100*(1-steps[i][js[0]]/max)).toFixed(2)+'%',js.map(j=>systems[j].name).join(', '));
    }
}
