// Offline projection checks shared by the archived T5 map and the current v2 catalogue.
'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {crossings,angularResolution,clearance,visibleLinks} = require('../docs/review-2026/taxonomy-2.0/classification-t5/map-geometry');
const {forMatrix} = require('./map-layout');

function projectMatrix(systems, steps, max, reference) {
    const nearest = steps.map((row,i)=>{
        const best = Math.min(...row.filter((_,j)=>i!==j));
        return row.flatMap((d,j)=>d===best ? [j] : []);
    });
    const links = nearest.flatMap((ns,i)=>ns.flatMap(j=>{
        const mutual=nearest[j].includes(i);
        return mutual&&i>j ? [] : [{from:i,to:j,mutual}];
    }));
    const config = {seed:reference.seed,spread:reference.spread};
    // The saved layout includes a final spacing pass. Refitting the seed alone loses those edits.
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
    return {systems,steps,max,nearest,links,config,metrics,points,display};
}

function project({equal = false} = {}) {
    const catalogue = require('../data/v2/systems.json');
    const scoring = require('../js/scoring-v2')(require('../data/v2/dimensions.json'));
    scoring.validateCatalogue(catalogue);
    const systems = catalogue.map(({id, name}) => ({id, name}));
    if (equal) {
        const steps = catalogue.map(a => catalogue.map(b => scoring.compare(a.profile, b.profile).distance));
        return projectMatrix(systems, steps, scoring.maximum, require('../docs/review-2026/taxonomy-2.0/map-equal.json'));
    }
    const quiz = scoring.forQuiz(catalogue, require('../data/v2/cornerstones.json'));
    const steps = systems.map(a => systems.map(b => quiz.compareSystems(a.id, b.id).distance));
    return projectMatrix(systems, steps, 2 * quiz.maximum, require('../data/v2/map.json'));
}

module.exports = {project, projectMatrix, visibleLinks};
if (require.main === module) {
    const map = project();
    if (process.argv.includes('--json')) console.log(JSON.stringify(map));
    else {
        const {metrics, display, links, systems, nearest} = map;
        console.log(metrics, {links: links.length, overview: visibleLinks(map).length,
            angles: display.overviewAngles, clearance: display.minimumClearance});
        nearest.forEach((row, i) => console.log(systems[i].name, '→', row.map(j => systems[j].name).join(', ')));
    }
}
