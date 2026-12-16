'use strict';
const community = require('../js/community-v2');
const systems = require('../data/v2/systems.json');
const dimensions = require('../data/v2/dimensions.json');
const scoring = require('../js/scoring-v2')(dimensions);
const {series, catalogue, maximum, maxTie} = community;
const units = 2520; // lcm(1, …, 9) for this series only.
const quiz = scoring.forQuiz(systems, require('../data/v2/cornerstones.json'));
if (quiz.maximum !== maximum) throw Error('Unexpected scoring scale');

const byId = new Map(systems.map(system => [system.id, system]));
const validCommitment = id => byId.has(id);
const count = n => Number.isSafeInteger(n) && n >= 0;

function emptyFrequencies() {
    return Object.fromEntries(dimensions.map(({id,options}) =>
        [id, Object.fromEntries(options.map(o => [o.code, 0]))]));
}

function empty() {
    return {series, catalogue, total:0, tied:0, writes:0, updatedThrough:null,
        rows:Object.fromEntries(systems.map(({id}) => [id, {matches:0, sole:0, creditUnits:0, matchedBits:0}])),
        frequencies:emptyFrequencies(), commitments:{}};
}

function published({series, catalogue, total, identificationTotal, updatedThrough, rows}) {
    return community.validate({series, catalogue, total, identificationTotal, updatedThrough,
        rows:rows.map(({id,matches,matchedBits,overallBits,identifications}) =>
            ({id,matches,matchedBits,overallBits,identifications}))}, systems);
}

function checkFrequencies(frequencies, total) {
    if (Object.keys(frequencies).length !== dimensions.length) throw Error('Invalid dimensions');
    for (const {id,options} of dimensions) {
        const counts = options.map(o => frequencies[id][o.code]);
        if (Object.keys(frequencies[id]).length !== 4 || !counts.every(count) ||
            counts.reduce((a,b) => a+b) !== total) throw Error('Invalid answer totals');
    }
}

// Marginal answer counts suffice to recover the exact sum of similarities.
function agreementSum(id, frequencies) {
    const {profile} = byId.get(id);
    let bits = 0;
    for (const dim of dimensions) for (const option of dim.options) {
        const distance = scoring.dimensionDistance(dim.id, profile[dim.id], option.value);
        bits += (2 - distance) * quiz.weight(id, dim.id) * frequencies[dim.id][option.code];
    }
    return bits;
}

function checkCommitments(commitments) {
    let identified = 0;
    for (const [id, group] of Object.entries(commitments)) {
        const {total, ownMatches, ownBits, closest, frequencies} = group;
        if (!validCommitment(id) || !count(total) || !total) throw Error('Invalid commitment');
        checkFrequencies(frequencies, total);
        let matches = 0;
        for (const [other, n] of Object.entries(closest)) {
            if (!validCommitment(other) || !count(n) || n > total) throw Error('Invalid closest match');
            matches += n;
        }
        if (matches < total || matches > maxTie * total || ownMatches !== (closest[id] ?? 0) ||
            ownBits !== agreementSum(id, frequencies)) throw Error('Invalid commitment totals');
        identified += total;
    }
    return identified;
}

function project(state) {
    const {total, tied, frequencies, updatedThrough, commitments} = state;
    if (state.series !== series || state.catalogue !== catalogue || !count(state.writes) ||
        !count(tied) || tied > total || !count(total * units) ||
        Object.keys(state.rows).length !== systems.length) throw Error('Invalid v2 counters');
    checkFrequencies(frequencies, total);
    const identificationTotal = checkCommitments(commitments);
    let soleTotal = 0, credits = 0, matchesTotal = 0;
    const rows = systems.map(({id}) => {
        const {matches, sole, creditUnits, matchedBits} = state.rows[id];
        const shared = matches - sole;
        if (!count(sole) || !count(creditUnits) || shared < 0 || shared > tied ||
            creditUnits < sole * units + shared * (units / maxTie) ||
            creditUnits > sole * units + shared * (units / 2)) throw Error('Invalid split totals');
        soleTotal += sole;
        credits += creditUnits;
        matchesTotal += matches;
        const overallBits = agreementSum(id, frequencies);
        return {id, matches, matchedBits, overallBits, identifications:commitments[id]?.total ?? 0};
    });
    if (soleTotal + tied !== total || credits !== total * units ||
        matchesTotal < total + tied || matchesTotal > total + (maxTie - 1) * tied) throw Error('Unbalanced v2 totals');
    return community.validate({series,catalogue,total,identificationTotal,updatedThrough,rows}, systems);
}

function add(state, answers, day, commitment) {
    if (commitment !== undefined && !validCommitment(commitment)) throw Error('Unknown commitment');
    if (state.series !== series || state.catalogue !== catalogue) throw Error('Invalid v2 counters');
    const {matches, distance} = quiz.rank(answers)[0];
    if (matches.length > maxTie || units % matches.length) throw Error('Unsupported tie size');
    // Never infer an identification from the quiz score. Only explicit choices enter a group.
    let group;
    if (commitment !== undefined) {
        group = state.commitments[commitment] ??= {
            total:0, ownMatches:0, ownBits:0, closest:{}, frequencies:emptyFrequencies(),
        };
        group.total++;
        group.ownBits += maximum - quiz.match(answers, commitment).distance;
    }
    for (const {id} of dimensions) {
        const code = scoring.code(id, answers[id]);
        state.frequencies[id][code]++;
        if (group) group.frequencies[id][code]++;
    }
    for (const {system} of matches) {
        const row = state.rows[system.id];
        if (group) {
            group.closest[system.id] = (group.closest[system.id] ?? 0) + 1;
            if (system.id === commitment) group.ownMatches++;
        }
        row.matches++;
        row.sole += Number(matches.length === 1);
        row.creditUnits += units / matches.length;
        row.matchedBits += maximum - distance;
    }
    state.total++;
    state.tied += Number(matches.length > 1);
    state.updatedThrough = day;
}

module.exports = {series, catalogue, units, empty, add, project, published, validCommitment, validateProfile:scoring.validateProfile};
