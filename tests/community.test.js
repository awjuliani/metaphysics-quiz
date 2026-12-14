const {test} = require('node:test');
const assert = require('node:assert/strict');
const {edition, ids, units, enumerate, allocation, tally, publicLeaderboard} = require('../scripts/community');
const {audit, project} = require('../scripts/audit-leaderboard');
const Catalogue = require('../js/catalogue');
const systems = require('../data/systems.json');
const archive = require('../data/first-matches-v1.json');
const groups = enumerate();
const completion = (...leaders) => ({series: edition.series, leaders});
const sum = values => values.reduce((a,b) => a+b, 0);

test('every reachable set splits one exact unit of credit independent of order', () => {
    assert.deepEqual(Catalogue.alphabetical(systems).map(s => Catalogue.id(s.name)), ids);
    const sizes = new Set();
    for (let k = 1; k <= 16; k++) assert.equal(units % k, 0);
    for (const {leaders} of groups.values()) {
        sizes.add(leaders.length);
        const reversed = Object.freeze([...leaders].reverse());
        const {first, share} = allocation(reversed, groups);
        assert.equal(first, leaders[0]);
        assert.equal(share * leaders.length, units);
        assert.ok(Number.isSafeInteger(share));
    }
    // No complete v1 profile yields exactly 15 joint leaders.
    assert.deepEqual([...sizes].sort((a,b) => a-b), [1,2,3,4,5,6,7,8,9,10,11,12,13,14,16]);
});

test('reject foreign series, noncanonical IDs, duplicates and impossible outcomes', () => {
    for (const leaders of [null, 'deism', [], ['deism','deism'], ['constructor'], ['unknown'],
        ["ash'arism-occasionalism"], [null], Array(2), ids.slice(0,17), ['classical-theism','deism']]) {
        assert.throws(() => allocation(leaders, groups));
    }
    assert.throws(() => tally([{series:'historical',leaders:['deism']}], groups), /series/);
});

test('share primary credit, distinguish sole and shared appearances and rank before rounding', () => {
    const empty = tally([], groups).board;
    assert.ok(empty.ranked.every(r => r.rank === null && r.fraction === null));
    const pair = completion('subjective-idealism', 'deism');
    const three = completion('deism', 'platonism', 'subjective-idealism');
    const {board, transfers} = tally([pair, three, completion('platonism')], groups);
    assert.equal(board.total, 3);
    assert.equal(board.tied, 2);
    assert.deepEqual(board.ranked.slice(0,4).map(r => r.rank), [1,2,2,4]);
    assert.deepEqual(board.ranked.slice(0,3).map(r => [r.id,r.creditUnits,r.sole,r.shared]), [
        ['platonism',units + units/3,1,1],
        ['deism',units/2 + units/3,0,2],
        ['subjective-idealism',units/2 + units/3,0,2],
    ]);
    assert.equal(board.ranked[0].fraction, 4/9);
    assert.equal(sum(Object.values(transfers.deism)), 2*units);
    assert.equal(transfers.deism.platonism, units/3);
    assert.equal(transfers.platonism.platonism, units);
    assert.deepEqual(Object.keys(board).sort(), ['ranked','series','tied','total']);
    const many = Array(3000).fill(completion('stoicism'));
    const rows = tally([...many, pair, three], groups).board.ranked;
    assert.equal((100*rows[1].fraction).toFixed(1), (100*rows[3].fraction).toFixed(1));
    assert.notEqual(rows[1].rank, rows[3].rank);
});

test('all 65,536 profiles reconcile with aggregate research rows and columns', () => {
    function* profiles() {
        for (const {leaders, frequencies} of groups.values()) {
            for (let i = sum([...frequencies.values()]); i > 0; i--) yield completion(...leaders);
        }
    }
    const {board, transfers, alphabetical} = tally(profiles(), groups);
    assert.equal(board.total, 65536);
    assert.equal(board.tied, 29926);
    assert.equal(sum(board.ranked.map(r => r.sole)), 35610);
    assert.equal(sum(board.ranked.map(r => r.creditUnits)), board.total * units);
    for (const row of board.ranked) {
        assert.equal(sum(Object.values(transfers[row.id])), alphabetical[row.id] * units);
        assert.equal(sum(ids.map(id => transfers[id][row.id] || 0)), row.creditUnits);
    }
});

test('one growing public total can switch and roll back without rewriting any observations', () => {
    const before = structuredClone(archive);
    const empty = publicLeaderboard(tally([], groups));
    assert.equal(empty.total, 980);
    assert.equal(empty.mode, 'alphabetical');
    for (const row of empty.ranked) assert.equal(row.creditUnits, archive.counts[row.id] * units);
    const pair = completion('subjective-idealism', 'deism');
    const data = tally([pair], groups);
    const credit = (view, id) => view.ranked.find(r => r.id === id).creditUnits / units;
    const live = publicLeaderboard(data);
    assert.equal(live.total, 981);
    assert.equal(credit(live, 'deism'), 17);
    assert.equal(credit(live, 'subjective-idealism'), 3);
    assert.equal(live.estimateId, null);
    assert.equal(live.transfers, undefined);
    assert.deepEqual(Object.keys(live.ranked[0]).sort(), ['creditUnits','fraction','id','rank']);

    // Synthetic history for this test only. Move two old credits between systems.
    const creditUnits = Object.fromEntries(ids.map(id => [id, archive.counts[id] * units]));
    creditUnits.deism -= 2 * units;
    creditUnits['subjective-idealism'] += 2 * units;
    const policy = {mode:'split', estimate:{id:'fixture', asOf:archive.asOf, creditUnits}};
    const switched = publicLeaderboard(data, policy);
    assert.equal(switched.total, live.total);
    assert.equal(switched.estimateId, 'fixture');
    assert.equal(credit(switched, 'deism'), 14.5);
    assert.equal(credit(switched, 'subjective-idealism'), 5.5);
    const next = tally([pair, completion('deism')], groups);
    assert.equal(credit(publicLeaderboard(next, policy), 'deism'), 15.5);
    assert.equal(credit(publicLeaderboard(next), 'deism'), 18);
    assert.deepEqual(publicLeaderboard(data), live);
    assert.deepEqual(archive, before);
});

test('a switch requires a complete versioned baseline with the original total and cutoff', () => {
    const data = tally([completion('deism')], groups);
    const creditUnits = Object.fromEntries(ids.map(id => [id, archive.counts[id] * units]));
    const sample = {id:'fixture', asOf:archive.asOf, creditUnits};
    for (const estimate of [undefined, {}, {...sample,id:''}, {...sample,asOf:'2025-12-01'},
        {...sample,creditUnits:{...creditUnits,deism:0}}, {...sample,creditUnits:{...creditUnits,extra:0}},
        {...sample,creditUnits:{...creditUnits,deism:-1,huayan:31 * units + 1}}]) {
        assert.throws(() => publicLeaderboard(data,{mode:'split',estimate}));
    }
    assert.throws(() => publicLeaderboard(data,{mode:'other'}));
    assert.throws(() => publicLeaderboard({...data, board:{...data.board, series:'community-v2'}}));
    assert.throws(() => publicLeaderboard({...data, alphabetical:{...data.alphabetical, deism:0}}));
});

test('experimental projection reports unsupported observations and conserves the archive total', () => {
    const {transfers} = tally([completion('deism','subjective-idealism')], groups);
    const {credit, unsupported} = project(transfers, archive.counts);
    assert.equal(unsupported, 980 - archive.counts.deism);
    assert.equal(credit.deism, 8);
    assert.equal(credit['subjective-idealism'], 11);
    assert.equal(sum(Object.values(credit)), 980);
    const result = audit(groups);
    assert.deepEqual(result.geometry, {
        profiles:65536, tied:29926, sets:3921, unique:1726, twoWay:15021, connected:3760,
    });
    assert.equal(result.runs, require('./roster').revised.runs);
    for (const row of result.scenarios) {
        assert.ok(Math.abs(sum(Object.values(row.credit)) - 980) < 1e-8);
        assert.ok(row.error >= 0 && row.error <= 1);
    }
    assert.deepEqual(result.scenarios.map(row => row.credit['absolute-idealism'].toFixed(1)),
        ['82.0','28.7','52.4']);
});
