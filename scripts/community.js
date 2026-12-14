// Shared v1 calculations for accepted, already deduplicated completions.
// No browser dependencies, storage or network access.
'use strict';
const Catalogue = require('../js/catalogue');
const Scoring = require('../js/distance-calc');
const dimensions = require('../data/dimensions.json');
const systems = require('../data/systems.json');
const archive = require('../data/first-matches-v1.json');

const edition = Object.freeze({
    series: 'community-v1', catalogue: 'v1-40', questionnaire: 'v1', scoring: 'v1',
    counting: 'equal-share-v1', participation: 'first-included-per-browser-v1',
});
const current = Catalogue.current;
const ids = Object.freeze(systems.map(s => Catalogue.id(s.name)).sort());
const units = 720720; // lcm(1, …, 16). One complete quiz always contributes this many.
const historicalTotal = 980;

// Keep only possible outcomes and their frequencies by distance. A rare outcome
// can reveal the original profile, so never build this index from user events.
function enumerate(catalogue = systems) {
    Scoring.validateCatalogue(dimensions, catalogue);
    const groups = new Map();
    // Cold starts index two editions. Reuse the scorer's option costs and
    // collect only the closest set rather than sorting 40 full breakdowns.
    const costs = catalogue.map(s => dimensions.map(d =>
        d.options.map(o => Scoring.dimensionDistance(d.id,o.value,s.profile[d.id]))));
    const keys = catalogue.map(s => Catalogue.id(s.name));
    for (let i = 0; i < 4 ** dimensions.length; i++) {
        let distance = Infinity;
        const leaders = [];
        for (let j = 0; j < costs.length; j++) {
            let score = 0;
            for (let k = 0; k < dimensions.length; k++) score += costs[j][k][(i >> (2*k)) & 3];
            if (score < distance) {
                distance = score;
                leaders.length = 0;
            }
            if (score === distance) leaders.push(keys[j]);
        }
        const key = leaders.sort().join(',');
        if (!groups.has(key)) groups.set(key, {leaders, frequencies: new Map()});
        const {frequencies} = groups.get(key);
        frequencies.set(distance, (frequencies.get(distance) || 0) + 1);
    }
    return groups;
}

function allocation(leaders, groups) {
    if (!Array.isArray(leaders) || !leaders.length || leaders.length > 16 ||
        ![...leaders].every(id => ids.includes(id)) || new Set(leaders).size !== leaders.length) {
        throw new Error('Expected distinct canonical system IDs');
    }
    const group = groups.get([...leaders].sort().join(','));
    if (!group) throw new Error('Impossible closest-match set');
    return {first: group.leaders[0], share: units / leaders.length};
}

function emptyTotals(series = edition.series) {
    return {
        series, total: 0, tied: 0,
        rows: Object.fromEntries(ids.map(id => [id, {id, creditUnits: 0, sole: 0, shared: 0}])),
        alphabetical: Object.fromEntries(ids.map(id => [id, 0])),
    };
}

function emptyTransfers() {
    return Object.fromEntries(ids.map(id => [id, {}]));
}

// Mutate only a transaction's working copy. Sorted IDs reproduce the frozen
// English name order for v1. Never use name order to determine split credit.
function addCompletion(totals, transfers, completion, groups) {
    if (![edition.series, current.series].includes(totals.series) || completion.series !== totals.series) {
        throw new Error('Different leaderboard series');
    }
    const {leaders} = completion;
    const {first, share} = allocation(leaders, groups);
    if (!Number.isSafeInteger((totals.total + 1) * units)) throw new Error('Credit overflow');
    totals.total++;
    totals.alphabetical[first]++;
    if (leaders.length > 1) totals.tied++;
    for (const id of leaders) {
        const row = totals.rows[id];
        row.creditUnits += share;
        if (leaders.length === 1) row.sole++;
        else row.shared++;
        transfers[first][id] = (transfers[first][id] || 0) + share;
    }
}

function summarize({series, total, tied, rows, alphabetical}) {
    const ranked = rank(Object.values(rows).map(row => ({...row})), total);
    return {board: {series, total, tied, ranked}, alphabetical};
}

function tally(completions, groups) {
    const totals = emptyTotals(), transfers = emptyTransfers();
    for (const completion of completions) addCompletion(totals, transfers, completion, groups);
    return {...summarize(totals), transfers};
}

function rank(rows, total) {
    const ranked = rows.sort((a, b) => b.creditUnits - a.creditUnits || a.id.localeCompare(b.id, 'en'));
    let rank;
    for (const [i, row] of ranked.entries()) {
        if (!i || row.creditUnits !== ranked[i-1].creditUnits) rank = i + 1;
        row.rank = total ? rank : null;
        row.fraction = total ? row.creditUnits / (total * units) : null;
    }
    return ranked;
}

function checkCredits(credits, expected) {
    if (!credits || Object.keys(credits).length !== ids.length ||
        !Number.isSafeInteger(expected) || !Number.isSafeInteger(expected * units) || expected < 0 ||
        !ids.every(id => Number.isSafeInteger(credits[id]) && credits[id] >= 0) ||
        ids.reduce((total,id) => total + credits[id], 0) !== expected * units) {
        throw new Error('Invalid credit totals');
    }
}

// Validate each series before combining. Only the projection sees the original 980.
function creditsFor({board, alphabetical}, expected, mode) {
    if (board.series !== expected || board.ranked.length !== ids.length) {
        throw new Error('Invalid community series');
    }
    const split = Object.fromEntries(board.ranked.map(r => [r.id, r.creditUnits]));
    checkCredits(split, board.total);
    if (mode === 'split') return split;
    if (mode !== 'alphabetical' || !alphabetical || Object.keys(alphabetical).length !== ids.length ||
        !ids.every(id => Number.isSafeInteger(alphabetical[id]))) throw new Error('Invalid alphabetical counts');
    const credits = Object.fromEntries(ids.map(id => [id, alphabetical[id] * units]));
    checkCredits(credits, board.total);
    return credits;
}

function publicLeaderboard(legacy, policy = {mode:'alphabetical'}, latest = null) {
    const first = creditsFor(legacy, edition.series, policy.mode);
    const second = latest && creditsFor(latest, current.series, policy.mode);
    let historical, estimateId = null;
    if (policy.mode === 'alphabetical') {
        historical = Object.fromEntries(ids.map(id => [id, archive.counts[id] * units]));
    } else if (policy.mode === 'split' && policy.estimate?.asOf === archive.asOf &&
        typeof policy.estimate.id === 'string' && policy.estimate.id.trim()) {
        historical = policy.estimate.creditUnits;
        estimateId = policy.estimate.id;
    } else throw new Error('Invalid historical selection');
    checkCredits(historical, historicalTotal);
    const communityTotal = legacy.board.total + (latest?.board.total ?? 0);
    const total = historicalTotal + communityTotal;
    if (!Number.isSafeInteger(total * units)) throw new Error('Credit overflow');
    const rows = ids.map(id => ({id, creditUnits: historical[id] + first[id] + (second?.[id] ?? 0)}));
    return {
        mode:policy.mode, historicalAsOf:archive.asOf, historicalTotal, estimateId,
        series:edition.series, communityTotal, total, ranked:rank(rows, total),
        catalogueTotals: {[edition.catalogue]:legacy.board.total, [current.catalogue]:latest?.board.total ?? 0},
    };
}

module.exports = {edition, current, ids, units, enumerate, allocation, tally, publicLeaderboard, creditsFor,
    emptyTotals, emptyTransfers, addCompletion, summarize};
