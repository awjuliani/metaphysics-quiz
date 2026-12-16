// Offline only. Run with --json for the complete pair of selectable maps.
'use strict';
const assert = require('node:assert/strict');
const {project, projectMatrix, visibleLinks} = require('../../../scripts/map-v2');
const systems = require('../../../data/v2/systems.json');
const scoring = require('../../../js/scoring-v2')(require('../../../data/v2/dimensions.json'));
const matcher = scoring.forQuiz(systems, require('../../../data/v2/cornerstones.json'));

function compareMaps() {
    const equal = project({equal:true});
    // Each directed score is in thirds of a step. Their sum represents
    // their mean in sixths of a step, with no rounding before finding ties.
    const fit = systems.map(a => systems.map(b => matcher.match(a.profile, b.id).distance));
    const matrix = fit.map((row,i) => row.map((d,j) => d + fit[j][i]));
    const weighted = projectMatrix(equal.systems, matrix, matcher.maximum * 2, require('../../../data/v2/map.json'));
    const changed = [];
    for (const [i, row] of weighted.nearest.entries()) {
        assert(row.every(j => equal.nearest[i].includes(j)));
        if (row.length < equal.nearest[i].length) changed.push(i);
    }
    assert.equal(weighted.metrics.misses, 0);
    assert.equal(weighted.metrics.ties, weighted.metrics.total);
    assert.equal(weighted.display.focusOnly.length, 0);
    assert.equal(weighted.display.crossings.length, 0);
    let triples = 0, violations = 0, maxExcess = 0;
    for (let i = 0; i < systems.length; i++) for (let j = 0; j < i; j++) for (let k = 0; k < j; k++) {
        const a = matrix[i][j], b = matrix[j][k], c = matrix[i][k];
        const excess = 2 * Math.max(a,b,c) - (a+b+c);
        triples++;
        if (excess > 0) violations++;
        maxExcess = Math.max(maxExcess, excess);
    }
    return {equal, weighted, changed, triples, violations, maxExcessSteps:maxExcess / 6};
}

function summarize(map) {
    const {systems, links, nearest, metrics, display} = map;
    // Count connected groups of the full graph, ignoring arrow direction.
    const groups = systems.map(s => [s.name]);
    for (const {from,to} of links) {
        const a = groups.find(g => g.includes(systems[from].name));
        const b = groups.find(g => g.includes(systems[to].name));
        if (a === b) continue;
        a.push(...b);
        groups.splice(groups.indexOf(b),1);
    }
    return {directed:metrics.total, mutual:links.filter(l => l.mutual).length,
        tiedSystems:nearest.filter(n => n.length > 1).length, overview:visibleLinks(map).length,
        full:links.length, crossings:display.crossings.length, angles:display.overviewAngles,
        metrics, groups:groups.sort((a,b) => b.length-a.length)};
}

if (require.main === module) {
    const result = compareMaps();
    if (process.argv.includes('--json')) console.log(JSON.stringify(result));
    else {
        const {equal, weighted, changed, ...triangles} = result;
        console.log(JSON.stringify({equal:summarize(equal), weighted:summarize(weighted), ...triangles}, null, 2));
        const names = indices => indices.map(i => systems[i].name).join(', ');
        for (const i of changed) console.log(systems[i].name, '·', names(equal.nearest[i]), '→', names(weighted.nearest[i]));
    }
}
module.exports = {compareMaps};
