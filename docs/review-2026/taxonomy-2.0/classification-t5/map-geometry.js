'use strict';

// Measure the straight centerlines. A mutual connection is one segment.
const delta = ([x,y],[u,v]) => [u-x,v-y];
const dot = ([x,y],[u,v]) => x*u+y*v;
const cross = ([x,y],[u,v]) => x*v-y*u;

function crossings(points,links) {
    function straddles({from,to},a,b) {
        const origin=points[from], ray=delta(origin,points[to]);
        return cross(ray,delta(origin,points[a]))*cross(ray,delta(origin,points[b]))<0;
    }
    const pairs=[];
    for(const [i,x] of links.entries())for(let j=0;j<i;j++){
        const y=links[j];
        if(straddles(x,y.from,y.to)&&straddles(y,x.from,x.to))pairs.push([j,i]);
    }
    return pairs;
}

function angularResolution(points,links) {
    const rays=points.map(()=>[]);
    for(const {from,to} of links){
        rays[from].push(delta(points[from],points[to]));
        rays[to].push(delta(points[to],points[from]));
    }
    const angles=[];
    for(const group of rays)for(const [i,v] of group.entries())for(let j=0;j<i;j++){
        const u=group[j];
        angles.push(Math.atan2(Math.abs(cross(u,v)),dot(u,v))*180/Math.PI);
    }
    return {
        minimumDegrees:angles.length ? Math.min(...angles) : null,
        below30:angles.filter(a=>a<30).length,
        below45:angles.filter(a=>a<45).length
    };
}

// A link can pass close to a third star even when it crosses no other link.
function clearance(points,links) {
    let minimum=Infinity;
    for(const {from,to} of links){
        const ray=delta(points[from],points[to]);
        for(const [i,p] of points.entries()){
            if(i===from||i===to)continue;
            const v=delta(points[from],p);
            const t=Math.max(0,Math.min(1,dot(v,ray)/dot(ray,ray)));
            minimum=Math.min(minimum,Math.hypot(v[0]-t*ray[0],v[1]-t*ray[1]));
        }
    }
    return minimum;
}

// Leave the exact graph intact. While inspecting a system, all its outgoing
// matches take precedence over any intersecting background connections.
function visibleLinks({links,display},focus=null) {
    const active=({from,to,mutual})=>from===focus||(mutual&&to===focus);
    const hidden=new Set(display.focusOnly);
    for(const [i,j] of display.crossings){
        if(active(links[i]))hidden.add(j);
        if(active(links[j]))hidden.add(i);
    }
    return links.filter((link,i)=>active(link)||!hidden.has(i));
}

module.exports={crossings,angularResolution,clearance,visibleLinks};
