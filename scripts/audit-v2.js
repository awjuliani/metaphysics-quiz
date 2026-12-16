'use strict';

const {createHash} = require('node:crypto');
const dimensions = require('../data/v2/dimensions.json');
const systems = require('../data/v2/systems.json');
const scoring = require('../js/scoring-v2')(dimensions);
const matcher = scoring.forQuiz(systems, require('../data/v2/cornerstones.json'));

// A double can represent a 44-bit subset exactly. JS bitwise operators cannot.
const flags = systems.map((_, i) => 2 ** i);
if (flags.length > 53) throw new Error('Use a larger winning-set representation');

function tally() {
    const hash = createHash('sha256'), winners = new Set();
    const sole = systems.map(() => 0), firsts = systems.map(() => 0);
    const sizes = Array(systems.length + 1).fill(0);
    let largestTie = 0, example;
    function record(row, answers) {
        hash.update(row);
        let best = Infinity, count = 0, mask = 0, first;
        for (let i = 0; i < row.length; i++) {
            if (row[i] < best) {
                best = row[i];
                count = 0;
                mask = 0;
                first = i;
            }
            if (row[i] === best) {
                mask += flags[i];
                count++;
            }
        }
        for (let i = 0; i < row.length; i++) if (row[i] === best) firsts[i]++;
        winners.add(mask);
        sizes[count]++;
        if (count === 1) sole[first]++;
        if (count > largestTie) {
            largestTie = count;
            example = Object.fromEntries(dimensions.map((d,i) => [d.id, d.options[answers[i]].value]));
        }
        return mask;
    }
    function finish() {
        const total = sizes.reduce((a,b) => a+b, 0);
        return {
            total, tied:total - sizes[1], largestTie, winningSets:winners.size,
            smallestSoleCount:Math.min(...sole), distanceHash:hash.digest('hex'),
            example, rows:systems.map(({id},i) => ({id, sole:sole[i], firsts:firsts[i]}))
        };
    }
    return {record, finish};
}

// Reuse each partial sum for all its descendants. Each digest covers one byte
// per distance in quiz order (last question varies fastest), then catalogue order.
function compareRules() {
    const costs = dimensions.map(({id, options}) => options.map(({value}) => {
        const base = systems.map(s => scoring.dimensionDistance(id, value, s.profile[id]));
        return {base, weighted:base.map((n,i) => n * matcher.weight(systems[i].id, id))};
    }));
    const buffers = () => Array.from({length:costs.length + 1}, () => new Uint8Array(systems.length));
    const sums = buffers(), weighted = buffers(), answers = [];
    const before = tally(), after = tally();
    const changes = counts();

    function visit(depth) {
        const row = sums[depth], weightedRow = weighted[depth];
        if (depth < costs.length) {
            const a = sums[depth + 1], b = weighted[depth + 1];
            for (const [index, option] of costs[depth].entries()) {
                answers[depth] = index;
                for (let i = 0; i < row.length; i++) {
                    a[i] = row[i] + option.base[i];
                    b[i] = weightedRow[i] + option.weighted[i];
                }
                visit(depth + 1);
            }
            return;
        }
        const a = before.record(row, answers), b = after.record(weightedRow, answers);
        changes[transition(a, b)]++;
    }
    visit(0);
    return {equal:before.finish(), weighted:after.finish(), changes};
}

function counts() {
    return {same:0, narrowed:0, expanded:0, partial:0, disjoint:0};
}

function transition(a, b) {
    if (a === b) return 'same';
    // Intersect the high and low words separately, including systems 33–44.
    const high = Math.floor(a / 2**32) & Math.floor(b / 2**32);
    const common = high * 2**32 + ((a & b) >>> 0);
    if (!common) return 'disjoint';
    if (common === b) return 'narrowed';
    if (common === a) return 'expanded';
    return 'partial';
}

// Pair the same runs on the current catalogue. Direct questions retain the
// actual menu presented to each model, including the retired Zero Ontology.
function compareRuns() {
    const {published, analyze} = require('./ai-v2');
    const {models, series, commonCatalogue} = published(undefined, undefined, 'equal');
    const mask = ids => systems.reduce((n, s, i) => ids.includes(s.id) ? n + flags[i] : n, 0);
    const changes = counts(), replacements = [];
    const rows = new Map(systems.map(({id}) => [id, {id, equal:0, weighted:0, equalSole:0, weightedSole:0}]));
    let valid = 0, equalTies = 0, weightedTies = 0;
    const versions = series.map(({version, runs, catalogue, summary}) => {
        const result = analyze(runs, catalogue, commonCatalogue, 'cornerstones');
        const a = summary.common, b = result.common;
        equalTies += a.tiedRuns;
        weightedTies += b.tiedRuns;
        let changed = 0;
        for (const [i, {common, replicate}] of runs.entries()) {
            if (!common) continue;
            valid++;
            const next = result.scores[i].common;
            for (const id of common.leaders) rows.get(id).equal++;
            for (const id of next.leaders) rows.get(id).weighted++;
            if (common.leaders.length === 1) rows.get(common.leaders[0]).equalSole++;
            if (next.leaders.length === 1) rows.get(next.leaders[0]).weightedSole++;
            const kind = transition(mask(common.leaders), mask(next.leaders));
            changes[kind]++;
            if (kind !== 'same') changed++;
            if (kind === 'disjoint') replacements.push({version, replicate, from:common.leaders, to:next.leaders});
        }
        return {model:models.find(m => m.version === version).label, changed,
            equal:a.meanLeaders, weighted:b.meanLeaders, percent:b.systems[0].mean};
    });
    return {valid, equalTies, weightedTies, changes, replacements, versions, firsts:[...rows.values()]};
}

if (require.main === module) console.log(JSON.stringify({...compareRules(), ai:compareRuns()}, null, 2));
module.exports = {compareRules, compareRuns};
