// Offline experiment. The existing map, scoring and classification files are read-only.
'use strict';
const assert = require('node:assert/strict');
const {forMatrix} = require('../../../../scripts/map-layout');
const {project,verify} = require('./map');
const sum = a=>a.reduce((s,x)=>s+x,0);
const mean = a=>sum(a)/a.length;
const range = n=>Array.from({length:n},(_,i)=>i);
const dot = (a,b)=>sum(a.map((v,i)=>v*b[i]));

// Classical scaling. Double-center the squared dissimilarities, then use a
// symmetric Jacobi eigensolver. Orient the two leading eigenvectors reproducibly.
function classical(D) {
    const ids=range(D.length);
    const squared=D.map(row=>row.map(d=>d*d)),means=squared.map(mean),grand=mean(means);
    const a=ids.map(i=>ids.map(j=>(means[i]+means[j]-grand-squared[i][j])/2));
    const v=ids.map(i=>ids.map(j=>+(i===j)));
    for(let sweep=0;sweep<100;sweep++){
        let rotations=0;
        for(const p of ids)for(let q=p+1;q<ids.length;q++){
            if(Math.abs(a[p][q])<1e-13)continue;
            rotations++;
            const theta=Math.atan2(2*a[p][q],a[q][q]-a[p][p])/2;
            const c=Math.cos(theta),s=Math.sin(theta);
            for(const k of ids){
                const x=a[p][k],y=a[q][k];
                a[p][k]=c*x-s*y; a[q][k]=s*x+c*y;
            }
            for(const k of ids)for(const row of [a[k],v[k]]){
                const x=row[p],y=row[q];
                row[p]=c*x-s*y; row[q]=s*x+c*y;
            }
        }
        if(rotations===0)break;
        assert(sweep<99,'Jacobi did not converge');
    }
    const [p,q]=ids.sort((i,j)=>a[j][j]-a[i][i]);
    assert(a[q][q]>0);
    return v.flatMap(row=>[p,q].map(j=>row[j]*Math.sqrt(a[j][j])));
}

// Invert the weighted graph Laplacian on centered vectors. Adding the
// projector onto constants avoids a singular solve (connected positive weights).
function centeredInverse(w) {
    const n=w.length,ids=range(n);
    const m=w.map((row,i)=>ids.map(j=>1/n+(i===j?sum(row):-row[j])).concat(ids.map(j=>+(i===j))));
    for(const k of ids){
        const pivot=m[k][k];
        assert(pivot>0);
        for(let j=k;j<2*n;j++)m[k][j]/=pivot;
        for(const i of ids)if(i!==k){
            const f=m[i][k];
            for(let j=k;j<2*n;j++)m[i][j]-=f*m[k][j];
        }
    }
    return m.map(row=>row.slice(n).map(x=>x-1/n));
}

// Weighted raw stress, minimized by SMACOF. Exponents 0, 1, 2 give
// ordinary metric MDS, Sammon stress and squared relative error respectively.
function smacof(D,power) {
    const n=D.length;
    const w=D.map((row,i)=>row.map((d,j)=>i===j?0:d**(-power)));
    const inverse=centeredInverse(w);
    return function run(start){
        let xy=Float64Array.from(start),out=new Float64Array(2*n);
        const rhs=new Float64Array(2*n);
        let previous=Infinity;
        for(let iter=0;iter<10000;iter++){
            rhs.fill(0);
            let loss=0;
            for(let i=0;i<n;i++)for(let j=0;j<i;j++){
                const x=xy[2*i]-xy[2*j],y=xy[2*i+1]-xy[2*j+1],r=Math.sqrt(x*x+y*y);
                const f=r?w[i][j]*D[i][j]/r:0;
                rhs[2*i]+=f*x;rhs[2*i+1]+=f*y;rhs[2*j]-=f*x;rhs[2*j+1]-=f*y;
                loss+=w[i][j]*(r-D[i][j])**2;
            }
            assert(loss<=previous*(1+1e-11)+1e-12,'SMACOF must decrease stress');
            if(previous-loss<=1e-10*Math.max(loss,1e-12))return {xy:Array.from(xy),loss,iter};
            previous=loss;
            out.fill(0);
            for(let i=0;i<n;i++)for(let j=0;j<n;j++){
                out[2*i]+=inverse[i][j]*rhs[2*j];
                out[2*i+1]+=inverse[i][j]*rhs[2*j+1];
            }
            [xy,out]=[out,xy];
        }
        throw Error('SMACOF iteration cap');
    };
}
function randomStart(n,seed){
    return range(2*n).map(()=>{
        seed=(Math.imul(1664525,seed)+1013904223)>>>0;
        return (seed/2**32-.5)*12;
    });
}
const lengths=xy=>range(xy.length/2).flatMap(i=>range(i).map(j=>Math.hypot(xy[2*i]-xy[2*j],xy[2*i+1]-xy[2*j+1])));
function stability(runs){
    // Compare normalized pair lengths. Removes rotation, reflection, scale and translation.
    const vectors=runs.map(r=>{const v=lengths(r.xy),m=Math.sqrt(dot(v,v));return v.map(x=>x/m);});
    return Math.sqrt(mean(vectors.flatMap((v,i)=>vectors.slice(0,i).map(u=>Math.max(0,2-2*dot(v,u))))));
}
function benchmark(){
    verify();
    const {steps,max,systems,nearest,config,points}=project();
    const D=steps.map(row=>row.map(d=>16*d/max)), n=D.length;
    const candidates=forMatrix(D,config);
    const seeds=range(32).map(x=>x+1);
    const start=classical(D),sqrt=classical(D.map(row=>row.map(Math.sqrt)));
    function score(xy){
        const {misses,ties,total,top3,top5,stress,spacing}=candidates.measure(xy);
        const wrong=nearest.flatMap((ns,i)=>{
            const ds=systems.map((_,j)=>i===j?Infinity:Math.hypot(xy[2*i]-xy[2*j],xy[2*i+1]-xy[2*j+1]));
            const j=ds.indexOf(Math.min(...ds));
            return ns.includes(j)?[]:[[systems[i].name,systems[j].name]];
        });
        assert.equal(misses,wrong.length);
        return {first:n-misses,ties,total,top3,top5,stress:+stress,spacing:+spacing,wrong};
    }
    const fixed={preview:score(points.flat()),classical:score(start),sqrtClassical:score(sqrt)};
    const random={};
    for(const [power,name] of ['metric','sammon','relative'].entries()){
        const run=smacof(D,power);
        fixed[name]=score(run(start).xy);
        random[name]=seeds.map(seed=>({seed,...run(randomStart(n,seed))}));
        const best=random[name].reduce((a,b)=>a.loss<=b.loss?a:b);
        fixed[name+'Best']={...score(best.xy),seed:best.seed};
    }
    random.custom=seeds.map(seed=>({seed,xy:forMatrix(D,{seed,spread:config.spread}).candidates().local}));
    // The original 32-start comparison included A. B was selected separately.
    fixed.originalA=score(random.custom.find(run=>run.seed===30).xy);
    fixed.rawB=score(candidates.candidates().local);
    const stats={};
    for(const [key,runs] of Object.entries(random)){
        const scores=runs.map(({xy})=>score(xy));
        const statsFor=k=>{
            const x=scores.map(s=>s[k]).sort((a,b)=>a-b);
            const center=(x.length-1)/2;
            return [x[0],+((x[Math.floor(center)]+x[Math.ceil(center)])/2).toFixed(5),x.at(-1)];
        };
        stats[key]={first:statsFor('first'),ties:statsFor('ties'),top3:statsFor('top3'),top5:statsFor('top5'),
            stress:statsFor('stress'),spacing:statsFor('spacing'),perfect:scores.filter(s=>s.first===n).length,
            variation:+stability(runs).toFixed(4)};
    }
    return {fixed,stats};
}
module.exports={classical,smacof,stability,randomStart,benchmark};
if(require.main===module){
    const {fixed,stats}=benchmark();
    if(process.argv.includes('--json'))console.log(JSON.stringify({fixed,stats},null,2));
    else {
        console.table(Object.fromEntries(Object.entries(fixed).map(([k,{wrong,...v}])=>[k,v])));
        console.table(Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,Object.fromEntries(Object.entries(v).map(([f,x])=>[f,Array.isArray(x)?x.join(' / '):x]))])));
    }
}
