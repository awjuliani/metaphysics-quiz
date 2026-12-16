// Offline experiment. Run with Node from any directory. No release data is written.
'use strict';
const assert = require('node:assert/strict');
const dimensions = require('../../../data/v2/dimensions.json');
const systems = require('../../../studies/v2/original/systems.json');
const v2 = require('../../../js/scoring-v2')(dimensions);
const v1 = require('../../../js/distance-calc');
const original = require('../../../data/dimensions.json')[0];
const oldNames = new Map(original.options.map(({value}) => [v1.code(original.id, value), value]));
const N = 4 ** dimensions.length;
const flags = systems.map((_, i) => 2 ** i);
assert.equal(systems.length, 44);
v2.validateCatalogue(systems);

// All v1.9 axes use the same bit-count rule. Translate through a single
// v1 axis so the original implementation can score any two T5 corners.
const rules = {
    // Keep the historical experiment independent of the active scoring rule.
    jaccard: (id, a, b) => {
        if (a === b) return 0;
        return (parseInt(v2.code(id, a), 2) & parseInt(v2.code(id, b), 2)) ? 1 : 2;
    },
    unstructured: (id, a, b) => a === b ? 0 : 2,
    hamming: (id, a, b) => v1.dimensionDistance(original.id,
        oldNames.get(v2.code(id, a)), oldNames.get(v2.code(id, b)))
};

function matrix(cost) {
    return systems.map(a => systems.map(b => dimensions.reduce((sum, {id}) =>
        sum + cost(id, a.profile[id], b.profile[id]), 0)));
}

function neighbors(steps) {
    const nearest = steps.map((row, i) => {
        const min = Math.min(...row.filter((_, k) => k !== i));
        return row.flatMap((n, k) => n === min ? [k] : []);
    });
    const directed = nearest.flat().length;
    const mutual = nearest.reduce((sum, ns, i) => sum + ns.filter(k => nearest[k].includes(i)).length, 0) / 2;
    return {directed, mutual, unique: nearest.filter(ns => ns.length === 1).length,
        matches: Object.fromEntries(nearest.map((ns, i) => [systems[i].id, ns.map(k => systems[k].id)]))};
}

// A Number encodes a 44-bit set exactly. Intersect its two words separately.
function disjoint(a, b) {
    return !(a & b) && !((a / 2 ** 32) & (b / 2 ** 32));
}
function agreement(a, b) {
    let identical = 0, none = 0;
    for (let i = 0; i < N; i++) {
        if (a[i] === b[i]) identical++;
        else if (disjoint(a[i], b[i])) none++;
    }
    return {identical, partial: N - identical - none, none};
}

function sensitivity(winners, sizes) {
    let pairs = 0, changed = 0, none = 0, soleStarts = 0, soleLost = 0;
    // Count each unordered pair once. For a unique initial result, count
    // each direction that starts with a single winner separately.
    for (let stride = 1; stride < N; stride *= 4) {
        for (let block = 0; block < N; block += stride * 4) {
            for (let a = 0; a < 3; a++) for (let b = a + 1; b < 4; b++) {
                for (let i = block + a * stride; i < block + (a + 1) * stride; i++) {
                    const k = i + (b - a) * stride;
                    pairs++;
                    const sole = Number(sizes[i] === 1) + Number(sizes[k] === 1);
                    soleStarts += sole;
                    if (winners[i] === winners[k]) continue;
                    changed++;
                    if (disjoint(winners[i], winners[k])) {
                        none++;
                        soleLost += sole;
                    }
                }
            }
        }
    }
    assert.equal(pairs, N * dimensions.length * 3 / 2);
    return {pairs, changed, none, soleStarts, soleLost};
}

function index(profile) {
    v2.validateProfile(profile);
    return dimensions.reduce((n, {id, options}) =>
        n * 4 + options.findIndex(o => o.value === profile[id]), 0);
}

function recovery(cases, winners, sizes) {
    let sole = 0, shared = 0, lost = 0, credit = 0, ties = 0, large = 0;
    const exceptions = [];
    for (const {profile, target, reviewer} of cases) {
        const k = index(profile);
        if (sizes[k] > 1) ties++;
        if (sizes[k] >= 5) large++;
        const found = !disjoint(winners[k], flags[target]);
        if (!found) lost++;
        else {
            credit += 1 / sizes[k];
            if (sizes[k] === 1) sole++;
            else shared++;
        }
        if (reviewer && (!found || sizes[k] > 1)) exceptions.push({
            reviewer, system: systems[target].id,
            matches: systems.filter((_, i) => !disjoint(winners[k], flags[i])).map(s => s.id)
        });
    }
    return {n: cases.length, sole, shared, lost, credit, ties, large, exceptions};
}

function edits(count, adjacentOnly = false) {
    const cases = [];
    function vary(target, profile, start, left) {
        if (!left) return cases.push({target, profile});
        for (let i = start; i <= dimensions.length - left; i++) {
            const {id, options} = dimensions[i];
            for (const {value} of options) {
                if (profile[id] === value) continue;
                if (adjacentOnly && rules.hamming(id, profile[id], value) !== 1) continue;
                vary(target, {...profile, [id]: value}, i + 1, left - 1);
            }
        }
    }
    systems.forEach(({profile}, i) => vary(i, profile, 0, count));
    return cases;
}

// Optional because the three source reports are private and excluded from Git.
function ballots() {
    const {reviewers, keyed} = require('./classification/classify');
    const {load} = require('./classification-t5/classify');
    const {rows} = require('./classification-t5/compare').compare(keyed(reviewers, load));
    const samples = systems.flatMap(({id}, target) => reviewers.flatMap(reviewer => {
        const votes = rows.filter(r => r.id === id).map(r => [r.axis, r.votes[reviewer].pick]);
        if (votes.some(([, pick]) => !pick)) return [];
        return [{target, reviewer, profile: Object.fromEntries(votes)}];
    }));
    // Compare disagreements with a permutation baseline. Within each axis and
    // reviewer pair, preserve the two answer distributions and skip abstentions.
    const observed = [0, 0, 0], shuffled = [0, 0, 0];
    for (const {id} of dimensions) for (const [i, a] of reviewers.entries()) {
        for (const b of reviewers.slice(i + 1)) {
            const pairs = rows.filter(r => r.axis === id)
                .map(r => [r.votes[a].pick, r.votes[b].pick]).filter(([x,y]) => x && y);
            for (const [x,y] of pairs) {
                observed[rules.hamming(id, x, y)]++;
                for (const [,z] of pairs) shuffled[rules.hamming(id, x, z)] += 1 / pairs.length;
            }
        }
    }
    return {samples, observed, shuffled};
}

function audit(cost, cases) {
    const winners = new Float64Array(N), sizes = new Uint8Array(N);
    const histogram = Array(systems.length + 1).fill(0);
    const shares = systems.map(() => 0);
    const costs = dimensions.map(({id, options}) => options.map(({value}) =>
        systems.map(s => cost(id, value, s.profile[id]))));
    const sums = Array.from({length: dimensions.length + 1}, () => new Uint8Array(systems.length));
    let k = 0;
    function scan(depth) {
        const row = sums[depth];
        if (depth < costs.length) {
            const next = sums[depth + 1];
            for (const option of costs[depth]) {
                for (let i = 0; i < row.length; i++) next[i] = row[i] + option[i];
                scan(depth + 1);
            }
            return;
        }
        let best = Infinity, mask = 0, size = 0;
        for (let i = 0; i < row.length; i++) {
            if (row[i] < best) {
                best = row[i];
                mask = size = 0;
            }
            if (row[i] === best) {
                mask += flags[i];
                size++;
            }
        }
        for (let i = 0; i < row.length; i++) if (row[i] === best) shares[i] += 1 / size;
        winners[k] = mask;
        sizes[k++] = size;
        histogram[size]++;
    }
    scan(0);
    assert.equal(k, N);
    assert(Math.abs(shares.reduce((a,b) => a+b) - N) < 0.001);
    systems.forEach(({profile}, i) => assert.equal(winners[index(profile)], flags[i]));
    const changes = sensitivity(winners, sizes);
    assert.equal(changes.soleStarts, histogram[1] * dimensions.length * 3);
    const results = {
        histogram: histogram.slice(0, histogram.findLastIndex(Boolean) + 1),
        changes,
        recovery: Object.fromEntries(Object.entries(cases).map(([label, samples]) =>
            [label, recovery(samples, winners, sizes)])),
        share: Object.fromEntries(shares.map((n, i) => [systems[i].id, n / N])),
        neighbors: neighbors(matrix(cost))
    };
    return {winners, results};
}

if (require.main === module) {
    const cases = {one: edits(1), two: edits(2), twoAdjacent: edits(2, true)};
    const sets = {}, output = {profiles: N, agreement: {}};
    if (process.argv.includes('--ballots')) {
        const {samples, observed, shuffled} = ballots();
        cases.ballots = samples;
        output.reviewerPairs = {observed, shuffled};
    }
    for (const [name, cost] of Object.entries(rules)) {
        const {winners, results} = audit(cost, cases);
        for (const [other, previous] of Object.entries(sets)) {
            output.agreement[other + ' vs ' + name] = agreement(previous, winners);
        }
        sets[name] = winners;
        output[name] = results;
    }
    console.log(JSON.stringify(output, null, 2));
}
module.exports = {rules, matrix, neighbors};
