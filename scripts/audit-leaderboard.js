// Run locally with npm run leaderboard:audit. No writes or external services.
'use strict';
const {edition, ids, units, enumerate, tally} = require('./community');
const {readBundles} = require('./ai-publication');
const Catalogue = require('../js/catalogue');
const Scoring = require('../js/distance-calc');
const systems = require('../data/systems.json');
const archive = require('../data/first-matches-v1.json');

const sum = values => values.reduce((a, b) => a + b, 0);
const zeros = () => Object.fromEntries(ids.map(id => [id, 0]));

// A row describes how the first alphabetical winner's credit would split.
// This is a sensitivity analysis, never a replacement for historical counts.
function scenario(groups, decay) {
    const matrix = Object.fromEntries(ids.map(id => [id, zeros()]));
    for (const {leaders, frequencies} of groups.values()) {
        const row = matrix[leaders[0]];
        for (const [distance, count] of frequencies) {
            const part = count * decay ** distance / leaders.length;
            for (const id of leaders) row[id] += part;
        }
    }
    return matrix;
}

// Same operation for hypothetical weights or a separate training cohort's
// aggregate credit units. Leave unsupported rows unchanged and report coverage.
function project(matrix, counts) {
    const credit = zeros();
    let unsupported = 0;
    for (const source of ids) {
        const row = matrix[source];
        const weight = sum(Object.values(row));
        if (!weight) {
            unsupported += counts[source];
            credit[source] += counts[source];
            continue;
        }
        for (const [id, value] of Object.entries(row)) credit[id] += counts[source] * value / weight;
    }
    return {credit, unsupported};
}

function geometry(groups) {
    let profiles = 0, tied = 0, unique = 0, twoWay = 0, connected = 0;
    const neighbors = new Set();
    for (const system of systems) {
        const nearest = Scoring.rank(system.profile, systems.filter(s => s !== system))[0];
        for (const match of nearest.matches) {
            neighbors.add([Catalogue.id(system.name), Catalogue.id(match.system.name)].sort().join(','));
        }
    }
    for (const [key, {leaders, frequencies}] of groups) {
        const count = sum([...frequencies.values()]);
        profiles += count;
        if (count === 1) unique++;
        if (leaders.length > 1) tied += count;
        if (leaders.length === 2) {
            twoWay += count;
            if (neighbors.has(key)) connected += count;
        }
    }
    return {profiles, tied, sets: groups.size, unique, twoWay, connected};
}

function audit(groups) {
    // Known-answer check: discard everything but old winners before prediction.
    // These responses are not observations of human quiz behavior.
    const completions = readBundles().filter(b => b.condition === 'revised')
        .flatMap(b => b.series).flatMap(s => s.runs).filter(r => r.answers).map(r => ({
            series: edition.series,
            leaders: Scoring.rank(r.answers, systems)[0].matches.map(m => Catalogue.id(m.system.name)),
        }));
    const {board, alphabetical:old} = tally(completions, groups);
    const error = counts => sum(board.ranked.map(row =>
        Math.abs(counts[row.id] - row.creditUnits / units))) / (2 * board.total);
    const scenarios = [{name:'As recorded', credit:archive.counts, error:error(old)}];
    for (const [name, decay] of [['Uniform', 1], ['Nearer ×4', 0.25]]) {
        const matrix = scenario(groups, decay);
        scenarios.push({name, credit:project(matrix, archive.counts).credit,
            error:error(project(matrix, old).credit)});
    }
    return {geometry:geometry(groups), runs:board.total, tied:board.tied, scenarios};
}

if (require.main === module) {
    const {geometry:g, runs, tied, scenarios} = audit(enumerate());
    console.log(`v1 · ${g.tied} of ${g.profiles} possible profiles have ties.`);
    console.log(`${g.unique} of ${g.sets} leader sets identify one exact profile.`);
    console.log(`${g.connected} of ${g.twoWay} two-way ties join map neighbors.`);
    console.log(`Revised AI replay · ${tied} ties in ${runs} quizzes · distribution error`);
    for (const row of scenarios) console.log(row.name, (100 * row.error).toFixed(2) + '%');
    console.log('Historical sensitivity only · hypothetical allocations, no corrected scores');
    console.table(ids.map(id => Object.fromEntries([['System', Catalogue.resolve(id)],
        ...scenarios.map(row => [row.name, Number(row.credit[id].toFixed(1))])])));
}

module.exports = {audit, project};
