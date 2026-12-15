// Descriptive counterfactual using v1.9 placements, never a T3 crosswalk.
// Run with Node 20+. The optional --details includes individual neighbor sets.
'use strict';
const assert = require('node:assert/strict');
const {catalogue} = require('../../../scripts/catalogue-v1.9');
const {edition,id} = require('../../../js/catalogue');
const scoring = require('../../../js/distance-calc');
const axes = require('../../../data/dimensions.json').map(d=>d.id);
const systems = edition(catalogue(),require('../../../data/editorial-v1.9.json'));
const remaining = axes.filter(k=>k!=='axiology');
const trio = ['divinity','character','teleology'];
const group = s=>s.profile.axiology;
const labels = ['Benevolent','Amoral'];
const target = systems.filter(s=>labels.includes(group(s)));
const names = rows=>rows.map(s=>s.name);
const sum = xs=>xs.reduce((a,b)=>a+b,0);
const mean = xs=>sum(xs)/xs.length;
const code = (s,k)=>parseInt(scoring.code(k,s.profile[k]),2);
const bits = n=>(n>>1)+(n&1);
function distance(a,b,keys,metric){
    return mean(keys.map(k=>{
        const x=code(a,k), y=code(b,k);
        if(metric==='J')return x===y?0:bits(x^y)/bits(x|y);
        return bits(x^y)/2;
    }));
}
function separation(rows,keys,metric){
    const within=[], across=[];
    rows.forEach((a,i)=>rows.slice(0,i).forEach(b=>{
        (group(a)===group(b)?within:across).push(distance(a,b,keys,metric));
    }));
    assert.equal(within.length,273);
    assert.equal(across.length,288);
    return {within:mean(within),across:mean(across),gap:mean(across)-mean(within)};
}
function neighbors(candidates,keys,metric){
    const sets=target.map(s=>{
        const distances=candidates.map(t=>t===s?Infinity:distance(s,t,keys,metric));
        const min=Math.min(...distances);
        const nearest=candidates.filter((_,i)=>distances[i]===min);
        const cross=nearest.filter(t=>labels.includes(group(t))&&group(t)!==group(s));
        const same=nearest.filter(t=>group(t)===group(s));
        return {name:s.name,nearest:names(nearest),cross:names(cross),same:names(same),distance:min};
    });
    return {anyCross:sets.filter(s=>s.cross.length).length,
        onlyCross:sets.filter(s=>s.cross.length===s.nearest.length).map(s=>s.name),
        mixed:sets.filter(s=>s.cross.length&&s.same.length).map(s=>s.name),
        sets:process.argv.includes('--details')?sets:undefined};
}
const predict = s=>s.profile.divinity==='Panentheism'||['Personal','Archetypal'].includes(s.profile.character)
    ? 'Benevolent':'Amoral';
function errors(rows,fn) {
    const wrong=rows.filter(s=>fn(s)!==group(s));
    return {correct:rows.length-wrong.length,total:rows.length,exceptions:names(wrong)};
}
// Fit the conditional frequencies on 33 systems each time. Equal class priors.
// This checks sensitivity to the choice of prediction rule, not external validity.
function leaveOneOut(features){
    return errors(target,s=>{
        const probs=labels.map(label=>{
            const train=target.filter(t=>t!==s&&group(t)===label);
            return features.reduce((p,k)=>p*(train.filter(t=>t.profile[k]===s.profile[k]).length+1)/(train.length+4),1);
        });
        return probs[0]===probs[1]?null:labels[Number(probs[1]>probs[0])];
    });
}
function combinations(keys){
    const groups = new Map();
    for(const s of target){
        const key=keys.map(k=>s.profile[k]).join(' / ');
        if(!groups.has(key)) groups.set(key,[]);
        groups.get(key).push(s);
    }
    return Object.fromEntries([...groups].map(([key,rows])=>[key,
        Object.fromEntries(labels.map(label=>[label,names(rows.filter(s=>group(s)===label))]))]));
}
// Systems with the same inputs must receive the same prediction. Even a lookup
// table fitted to every label can return only the larger count in each cell.
function ceiling(keys){
    return sum(Object.values(combinations(keys)).map(c=>Math.max(...labels.map(l=>c[l].length))));
}
const reports=require('../catalogue-1.9/input').reviewers.map(who=>new Map(
    require('../catalogue-1.9/responses/'+who+'.json').systems.map(s=>[s.id,s.dimensions])));
const votes=(s,k)=>reports.map(r=>r.get(id(s.name))[k]);
const clear=target.filter(s=>votes(s,'axiology').filter(v=>v.status==='fit'&&v.pick===group(s)).length>=2);
const alternate=target.map(s=>{
    const profile={...s.profile};
    for(const k of remaining){
        const picks=votes(s,k).filter(v=>v.status==='fit'||v.status==='partial').map(v=>v.pick);
        profile[k]=picks.find((v,i)=>picks.indexOf(v)<i)??profile[k];
    }
    return {...s,profile};
});
function audit(rows,metric){
    const reduced=separation(rows,remaining,metric);
    const differences=Object.fromEntries(remaining.map(k=>[k,separation(rows,[k],metric).gap]));
    const contribution=sum(trio.map(k=>differences[k]))/sum(Object.values(differences));
    assert(Math.abs(mean(Object.values(differences))-reduced.gap)<1e-12);
    return {reduced,differences,contribution};
}
assert.deepEqual(labels.map(k=>target.filter(s=>group(s)===k).length),[18,16]);
assert.equal(Object.keys(combinations(remaining)).length,34);
assert.equal(new Set(systems.map(s=>remaining.map(k=>s.profile[k]).join('|'))).size,40);
for(const s of systems)for(const t of systems){
    assert.equal(distance(s,t,axes,'H'),scoring.compare(s.profile,t.profile).distance/16);
}
const results={pairCeiling:ceiling(trio.slice(0,2)),trioCeiling:ceiling(trio),
    rule:errors(target,predict),alternateRule:errors(alternate,predict),
    clear:labels.map(l=>errors(clear.filter(s=>group(s)===l),predict)),
    leaveOneOut:[['divinity'],['character'],trio.slice(0,2),trio,remaining].map(features=>({features,...leaveOneOut(features)})),
    byPair:combinations(trio.slice(0,2)),byTrio:combinations(trio)};
for(const m of ['H','J']){
    results[m]={full:separation(target,axes,m),...audit(target,m),alternate:audit(alternate,m),
        amongAll:{full:neighbors(systems,axes,m),reduced:neighbors(systems,remaining,m)},
        among34:{full:neighbors(target,axes,m),reduced:neighbors(target,remaining,m)}};
}
console.log(JSON.stringify(results,null,2));
