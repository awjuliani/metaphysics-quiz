// Recovery exercise for temporary local databases only. No service credentials,
// real receipts, persistent backups or caller-supplied network destinations.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createHash, randomUUID} = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {once} = require('node:events');
const {emulator} = require('../leaderboard/emulator');
const {firestore} = require('../leaderboard/firestore');
const {service} = require('../leaderboard/service');
const {server, configuredService} = require('../leaderboard/http');
const {edition, enumerate, units} = require('../scripts/community');
const archive = require('../data/first-matches-v1.json');

const sha = value => createHash('sha256').update(value).digest('hex');
const attempt = (...leaders) => ({series:edition.series, receipt:randomUUID(), leaders});
const lookup = ({series, receipt}) => ({series, receipt});
const receiptKey = ({receipt}) => 'receipts/items/' + sha(edition.catalogue + '/' + receipt);
const rules = 'leaderboard/firestore.rules';

test('local recovery retains both projections, private totals and receipt decisions across a pause', async t => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'quiz-recovery-'));
    t.after(() => fs.rmSync(directory, {recursive:true,force:true}));
    const groups = enumerate();
    const first = await emulator({rules});
    const env = {FIRESTORE_EMULATOR_HOST:first.address};
    const original = firestore(env);
    const tie = attempt('deism','subjective-idealism');
    const single = attempt('huayan');
    const cancelled = attempt('deism');
    const other = attempt('stoicism');
    const keys = ['totals','snapshot','research/blocks/2026-12','research/blocks/2027-01',
        ...[tie,single,cancelled].map(receiptKey)];
    const values = store => Promise.all(keys.map(async key => (await store.read(key)).value));
    let seed, before, expected;
    try {
        const root = 'http://' + first.address + '/v1/projects/' + first.project + '/databases/(default)/documents/';
        for (const key of ['system_stats/deism',edition.series + '/totals']) {
            assert.equal((await fetch(root + key)).status,403);
            assert.equal((await fetch(root + key,{method:'PATCH',body:'{}'})).status,403);
        }
        assert.throws(() => firestore({...env,LEADERBOARD_DATABASE:'bad/path'}));
        const at = day => service({store:original,groups,enabled:true,now:() => new Date(day)});
        assert.equal(await at('2026-12-14').submit(tie),'accepted');
        assert.equal(await at('2027-01-01').submit(single),'accepted');
        assert.equal(await at('2027-01-01').submit(lookup(cancelled),true),'cancelled');

        // Swap to the default read-only configuration before taking a checkpoint.
        const paused = configuredService(env,groups);
        expected = await paused.leaderboard();
        assert.equal(expected.total,982);
        before = await values(original);
        assert.ok(before.every(value => value !== null));
        const origin = 'http://127.0.0.1:8767';
        const app = server(paused, origin).listen(0,'127.0.0.1');
        await once(app,'listening');
        try {
            const base = 'http://127.0.0.1:' + app.address().port + '/v1/';
            const response = await fetch(base + 'contributions', {method:'POST',
                headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(other)});
            assert.equal(response.status,503);
            assert.deepEqual(await response.json(),{status:'paused'});
            assert.deepEqual(await (await fetch(base + 'leaderboard')).json(),expected);
            assert.equal(await paused.submit(lookup(tie),true),'accepted');
            assert.equal(await paused.submit(lookup(other),true),'paused');
        } finally { app.close(); }
        assert.deepEqual(await values(original),before);
        assert.equal((await original.read(receiptKey(other))).value,null);
        seed = await first.backup(directory);
        assert.ok(fs.statSync(seed).size);
    } finally { await first.stop(); }

    const restored = await emulator({rules,seed});
    try {
        const target = {FIRESTORE_EMULATOR_HOST:restored.address};
        const store = firestore(target);
        assert.deepEqual(await values(store),before);
        const paused = configuredService(target,groups);
        assert.deepEqual(await paused.leaderboard(),expected);
        assert.equal(await paused.submit(lookup(tie),true),'accepted');
        assert.equal(await paused.submit(lookup(cancelled),true),'cancelled');

        // Use a deliberately synthetic historical distribution, never a live estimate.
        const file = path.join(directory,'fixture.json');
        const creditUnits = Object.fromEntries(Object.entries(archive.counts).map(([id,n]) => [id,n * units]));
        creditUnits.deism -= units;
        creditUnits['subjective-idealism'] += units;
        const fixture = JSON.stringify({id:'local-test-only',asOf:archive.asOf,creditUnits});
        fs.writeFileSync(file,fixture);
        const split = {...target,LEADERBOARD_ESTIMATE_FILE:file,LEADERBOARD_ESTIMATE_SHA256:sha(fixture)};
        assert.throws(() => configuredService({...split,LEADERBOARD_ESTIMATE_FILE:undefined},groups));
        assert.throws(() => configuredService({...split,LEADERBOARD_ESTIMATE_SHA256:undefined},groups));
        assert.throws(() => configuredService({...split,LEADERBOARD_ESTIMATE_SHA256:sha('different')},groups));
        const alternate = await configuredService(split,groups).leaderboard();
        assert.equal(alternate.mode,'split');
        assert.equal(alternate.total,982);
        assert.equal(alternate.ranked.find(row => row.id === 'deism').creditUnits,15.5 * units);
        assert.equal(alternate.ranked.find(row => row.id === 'subjective-idealism').creditUnits,4.5 * units);
        assert.deepEqual(await configuredService(target,groups).leaderboard(),expected);
        const enabled = {...target,LEADERBOARD_WRITES:'enabled'};
        const stale = configuredService(enabled,groups,() => new Date('2026-12-31'));
        assert.equal(await stale.submit(other),'paused');
        assert.equal((await store.read(receiptKey(other))).value,null);
        const resumed = configuredService(enabled,groups,() => new Date('2027-01-02'));
        assert.equal(await resumed.submit(tie),'accepted');
        assert.equal(await resumed.submit(cancelled),'cancelled');
        assert.deepEqual(await values(store),before);
        assert.equal(await resumed.submit(other),'accepted');
        assert.equal((await resumed.leaderboard()).total,983);
        assert.equal((await configuredService(split,groups).leaderboard()).total,983);
    } finally { await restored.stop(); }
});

test('two catalogue series share a public board and daily allowance across backup and restore', async t => {
    const {current} = require('../scripts/community');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quiz-editions-'));
    t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
    const groups = enumerate();
    const legacy = attempt('deism', 'subjective-idealism');
    // The same UUID in a new catalogue is a separate decision. Resolve each in its own scope.
    const latest = {...legacy, series:current.series, leaders:['zoroastrianism','deism']};
    const setup = db => configuredService({FIRESTORE_EMULATOR_HOST:db.address,
        LEADERBOARD_WRITES:'enabled', LEADERBOARD_DAILY_LIMIT:'2'},groups,()=>new Date('2026-12-14'));
    const db = await emulator({rules});
    let seed, board;
    try {
        const api = setup(db);
        assert.equal(await api.submit({...legacy, series:current.series}), 'invalid');
        assert.equal(await api.submit({...legacy, series:current.series, leaders:['classical-theism','deism']}), 'accepted');
        assert.equal(await api.submit({...legacy, receipt:randomUUID(), leaders:['classical-theism','deism']}), 'invalid');
        assert.equal(await api.submit(legacy), 'accepted');
        assert.equal(await api.submit({...latest,receipt:randomUUID()}), 'limited');
        assert.equal(await api.submit(attempt('deism')), 'limited');
        board = await api.leaderboard();
        assert.equal(board.total,982);
        assert.deepEqual(board.catalogueTotals, {'v1-40':1, 'v1.9-40':1});
        const value = id => board.ranked.find(r => r.id === id).creditUnits / units;
        assert.equal(value('deism'),archive.counts.deism + 1);
        assert.equal(value('classical-theism'),archive.counts['classical-theism'] + 1);
        const store = firestore({FIRESTORE_EMULATOR_HOST:db.address});
        assert.equal((await store.read('research/blocks/2026-12', current.series)).value['classical-theism'].deism,units/2);
        assert.equal((await store.read('research/blocks/2026-12')).value.deism['subjective-idealism'],units/2);
        assert.equal((await store.read('totals')).value.total,1);
        assert.equal((await store.read('totals',current.series)).value.total,1);
        seed = await db.backup(dir);
    } finally { await db.stop(); }
    const copy = await emulator({rules,seed});
    try {
        const api = setup(copy);
        for (const receipt of [legacy,latest]) assert.equal(await api.submit(lookup(receipt),true),'accepted');
        assert.deepEqual(await api.leaderboard(),board);
    } finally {await copy.stop();}
});

test('v2 launch, lost responses, snapshot recovery and rollback keep each edition isolated', async t => {
    const second = require('../leaderboard/second');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quiz-v2-'));
    t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
    const groups = enumerate();
    const open = (db, writes) => configuredService({FIRESTORE_EMULATOR_HOST:db.address,
        LEADERBOARD_WRITES:writes},groups,()=>new Date('2026-12-15'));
    const old = {...attempt('deism','zoroastrianism'),series:require('../scripts/community').current.series};
    const submission = {series:second.series,receipt:old.receipt,commitment:'deism',answers:require('../data/v2/systems.json')[0].profile};
    const abandoned = {...submission,receipt:randomUUID()};
    const first = await emulator({rules});
    let seed, v1, v2;
    try {
        const legacy = open(first,'enabled');
        assert.equal(await legacy.submit(old),'accepted');
        assert.equal(await legacy.v2.submit(submission),'paused');
        v1 = await legacy.leaderboard();
        const next = open(first,'v2');
        assert.equal(await next.submit({...old,receipt:randomUUID()}),'paused');
        assert.equal(await next.submit(attempt('deism')),'paused');
        assert.equal(await next.submit(lookup(old),true),'accepted');
        assert.equal(await next.v2.submit(old),'invalid');
        assert.equal(await next.submit(submission),'invalid');
        assert.equal((await next.v2.leaderboard()).total,0);
        const origin = 'http://127.0.0.1:8767';
        const app = server(next,origin).listen(0,'127.0.0.1');
        await once(app,'listening');
        try {
            const base = 'http://127.0.0.1:' + app.address().port + '/v2/';
            const post = async body => fetch(base+'contributions',{method:'POST',
                headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
            assert.equal((await post({...submission,commitment:'invalid'})).status,400);
            const concurrent = await Promise.all([post(submission),post(submission)]);
            for (const res of concurrent) assert.deepEqual(await res.json(),{status:'accepted'});
            assert.equal(await next.v2.submit(lookup(abandoned),true),'cancelled');
            v2 = await (await fetch(base+'leaderboard')).json();
            assert.equal(v2.total,1);
            assert.equal(v2.rows.length,44);
            assert.equal(v2.identificationTotal,1);
            assert.equal(v2.rows.find(r=>r.id==='deism').identifications,1);
            assert.doesNotMatch(JSON.stringify(v2),/receipt|frequencies|answers|creditUnits|sole|commitments|ownBits|closest/);
        } finally { app.close(); }
        const root = 'http://' + first.address + '/v1/projects/' + first.project + '/databases/(default)/documents/';
        for (const key of ['totals','snapshot']) assert.equal((await fetch(root+second.series+'/'+key)).status,403);
        assert.deepEqual(await next.leaderboard(),v1);
        seed = await first.backup(dir);
    } finally { await first.stop(); }
    const restored = await emulator({rules,seed});
    try {
        const paused = open(restored,'paused');
        assert.deepEqual(await paused.leaderboard(),v1);
        assert.deepEqual(await paused.v2.leaderboard(),v2);
        assert.equal(await paused.v2.submit(lookup(submission),true),'accepted');
        assert.equal(await paused.v2.submit(lookup(abandoned),true),'cancelled');
        const rollback = open(restored,'enabled');
        assert.equal(await rollback.v2.submit({...submission,receipt:randomUUID()}),'paused');
        assert.equal(await rollback.submit(old),'accepted');
        assert.deepEqual(await rollback.leaderboard(),v1);
        const resumed = open(restored,'v2');
        assert.equal(await resumed.v2.submit(abandoned),'cancelled');
        assert.equal(await resumed.v2.submit(submission),'accepted');
        assert.deepEqual(await resumed.v2.leaderboard(),v2);
        assert.equal(await resumed.v2.submit({...submission,receipt:randomUUID()}),'accepted');
        assert.equal((await resumed.v2.leaderboard()).total,2);
        assert.equal((await resumed.v2.leaderboard()).identificationTotal,2);
        assert.deepEqual(await resumed.leaderboard(),v1);
    } finally {await restored.stop();}
});
