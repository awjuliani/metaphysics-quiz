'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {project,verify,visibleLinks}=require('./map');
const {angularResolution,crossings,clearance}=require('./map-geometry');
const map=project();
const {systems,points,links,nearest,metrics,display}=map;
const overview=visibleLinks(map);

function outgoing(edges,i) {
    return edges.flatMap(({from,to,mutual})=>from===i?[to]:mutual&&to===i?[from]:[]).sort((a,b)=>a-b);
}

test('layout B preserves the T5 distances and a visible closest match for each system',()=>{
    verify();
    assert.deepEqual(map.config,{seed:686,spread:2.3});
    assert.equal(links.length,55);
    assert.equal(metrics.total,70);
    assert.equal(metrics.misses,0);
    assert.equal(metrics.ties,58);
    assert.equal(metrics.stress,'0.2508');
    for(const [i,[x,y]] of points.entries()){
        const distances=points.map(([u,v],j)=>i===j?Infinity:Math.hypot(u-x,v-y));
        const closest=distances.indexOf(Math.min(...distances));
        assert(nearest[i].includes(closest));
        assert(outgoing(overview,i).includes(closest),systems[i].name);
    }
});

test('overview keeps every mutual link and meets the spacing and angle checks',()=>{
    assert.equal(overview.length,51);
    assert.deepEqual(overview.filter(l=>l.mutual),links.filter(l=>l.mutual));
    assert.equal(display.crossings.length,4);
    assert.deepEqual(crossings(points,overview),[]);
    assert(display.minimumClearance>=.03-1e-7); // Coordinates rounded to eight decimal places.
    const angles=display.overviewAngles;
    assert.equal(angles.minimumDegrees.toFixed(2),'22.96');
    assert.equal(angles.below30,1);
    assert.equal(angles.below45,7);
});

test('every focus restores all its own ties without introducing crossings or changing the graph',()=>{
    for(const [i,{name}] of systems.entries()){
        const visible=visibleLinks(map,i);
        assert.deepEqual(outgoing(visible,i),nearest[i],name);
        assert.deepEqual(crossings(points,visible),[],name);
        assert(visible.every(edge=>links.includes(edge)));
    }
    assert.deepEqual(visibleLinks(map),overview);
});

test('geometry distinguishes a shared endpoint, a crossing and a passing star',()=>{
    const p=[[0,0],[2,0],[1,-1],[1,1],[0,1],[1,.1]];
    const horizontal={from:0,to:1},vertical={from:2,to:3},incoming={from:4,to:0};
    assert.deepEqual(crossings(p,[horizontal,vertical,incoming]),[[0,1]]);
    assert.equal(angularResolution(p,[horizontal,incoming]).minimumDegrees,90);
    assert.equal(clearance(p,[horizontal]),.1);
});
