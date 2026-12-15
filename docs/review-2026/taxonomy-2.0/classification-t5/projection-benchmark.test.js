'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {classical,smacof,stability,randomStart}=require('./projection-benchmark');
const {project}=require('./map');
const {forMatrix}=require('../../../../scripts/map-layout');

test('classical scaling and all weighted solvers preserve an exact planar solution',()=>{
    const points=[[0,0],[1,2],[-2,3],[4,2],[-1,-1]];
    const D=points.map(([x,y])=>points.map(([u,v])=>Math.hypot(x-u,y-v)));
    const xy=classical(D);
    for(const [i,row] of D.entries())for(const [j,d] of row.entries())
        assert(Math.abs(d-Math.hypot(xy[2*i]-xy[2*j],xy[2*i+1]-xy[2*j+1]))<1e-9);
    for(const power of [0,1,2])assert(smacof(D,power)(xy).loss<1e-15);
});
test('stability ignores translation, rotation, reflection and uniform scale',()=>{
    assert(stability([{xy:[1,2,3,4,4,0]},{xy:[9,3,13,7,5,9]}])<1e-7);
});
test('T5 numerical cross-checks against independent metric MDS and the current projection',()=>{
    const {steps,max,config,points}=project(),D=steps.map(row=>row.map(x=>16*x/max));
    const fit=forMatrix(D,config);
    const xy=classical(D);
    const r=smacof(D,0)(xy);
    assert(Math.abs(r.loss-2159.57620035)<1e-4);
    assert.equal(fit.measure(r.xy).misses,23);
    assert.equal(fit.measure(points.flat()).misses,0);
    for(const p of [0,1,2]){
        const start=randomStart(D.length,1);
        const {xy:v,loss}=smacof(D,p)(start);
        let objective=0;
        for(let i=0;i<D.length;i++)for(let j=0;j<i;j++){
            const d=D[i][j];
            objective+=(Math.hypot(v[i*2]-v[j*2],v[i*2+1]-v[j*2+1])-d)**2/d**p;
        }
        assert(Math.abs(loss-objective)<1e-8);
    }
});
