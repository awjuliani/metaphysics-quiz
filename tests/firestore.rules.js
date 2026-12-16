const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const {once} = require('node:events');
const {randomUUID, createHash} = require('node:crypto');
const {emulator} = require('../leaderboard/emulator');
const {firestore} = require('../leaderboard/firestore');
const {service, reviewedPolicy} = require('../leaderboard/service');
const {server, siteOrigins} = require('../leaderboard/http');
const {edition, units, enumerate} = require('../scripts/community');
let local;
before(async () => { local = await emulator(); });
after(async () => { await local?.stop(); });

test('legacy totals are public and immutable, other series are private', async () => {
    const root = `http://${local.address}/v1/projects/${local.project}/databases/(default)/documents`;
    const existing = 'system_stats/deism';
    const payload = (count, name = 'Deism') => JSON.stringify({fields: {
        name: {stringValue: name}, count: {integerValue: String(count)}
    }});
    async function request(method, resource, status, body, admin = false) {
        const headers = {'Content-Type':'application/json'};
        if (admin) headers.Authorization = 'Bearer owner'; // emulator fixture setup only
        const response = await fetch(`${root}/${resource}`, {method, headers, body});
        const text = await response.text();
        assert.equal(response.status, status, `${method} ${resource}: ${text}`);
        return text && JSON.parse(text);
    }

    await request('PATCH', existing, 200, payload(7), true);
    assert.equal((await request('GET', 'system_stats', 200)).documents.length, 1);
    await request('PATCH', 'system_stats/stoicism', 403, payload(1, 'Stoicism'));
    await request('PATCH', existing + '?updateMask.fieldPaths=count', 403, payload(8));
    await request('DELETE', existing, 403);
    await request('GET', 'joint_matches', 403);
    await request('PATCH', 'joint_matches/deism', 403, payload(1));
    assert.equal((await request('GET', existing, 200)).fields.count.integerValue, '7');
});

test('isolated HTTP service counts once, persists both methods and keeps research private', async t => {
    const store = firestore({FIRESTORE_EMULATOR_HOST:local.address});
    const groups = enumerate();
    const origin = 'http://127.0.0.1:8765';
    const api = service({store, groups, enabled:true, now:() => new Date('2026-12-14T12:00:00Z')});
    const app = server(api, origin).listen(0, '127.0.0.1');
    await once(app,'listening');
    t.after(() => new Promise(done => app.close(done)));
    const base = 'http://127.0.0.1:' + app.address().port + '/v1/';
    const post = async (body, code = 200, site = origin) => {
        const res = await fetch(base+'contributions', {method:'POST', headers:{origin:site,'Content-Type':'application/json'},
            body:JSON.stringify(body)});
        assert.equal(res.status, code, await res.text());
    };
    const read = async () => (await fetch(base+'leaderboard')).json();
    assert.equal((await read()).total, 980);
    const pair = {receipt:randomUUID(), series:edition.series, leaders:['subjective-idealism','deism']};
    await post(pair,403,'https://example.org');
    await post({...pair, answers:{}},400);
    await post({...pair, receipt:'bad'},400);
    await post({...pair, series:'old'},400);
    await post({...pair, leaders:['classical-theism','deism']},400);
    await post({...pair, leaders:['deism','deism']},400);
    await post({...pair, extra:'a'.repeat(2048)},413);
    assert.equal((await store.read('totals')).value, null);
    await Promise.all([post(pair),post(pair),post({...pair,receipt:randomUUID()})]);
    await post({...pair,leaders:['huayan']});
    const accepted = await read();
    assert.equal(accepted.total,982);
    assert.equal(accepted.ranked.find(r => r.id==='deism').creditUnits, 18*units);
    assert.doesNotMatch(JSON.stringify(accepted),/receipt|transfers|alphabetical":|shared|sole/);
    const original = await store.read('totals');
    assert.equal(original.value.tied,2);
    assert.equal(original.value.rows.deism.creditUnits,units);
    assert.equal(original.value.rows['subjective-idealism'].creditUnits,units);
    const research = await store.read('research/blocks/2026-12');
    assert.equal(research.value.deism['subjective-idealism'],units);
    const restarted = service({store,groups});
    assert.deepEqual(await restarted.leaderboard(), accepted);
    assert.equal(await restarted.submit({series:edition.series,receipt:pair.receipt},true),'accepted');
    assert.equal(await restarted.submit({...pair,receipt:randomUUID()}),'paused');
    const estimate = JSON.stringify({asOf:'2026-12-13',id:'test-only',creditUnits:
        Object.fromEntries(Object.entries(require('../data/first-matches-v1.json').counts)
            .map(([id,count]) => [id,count * units]))});
    assert.throws(() => reviewedPolicy(estimate,'invalid'), /checksum/);
    const policy = reviewedPolicy(estimate,createHash('sha256').update(estimate).digest('hex'));
    const split = await service({store,groups,policy}).leaderboard();
    assert.equal(split.total,982);
    assert.equal(split.mode,'split');
    assert.equal(split.ranked.find(r => r.id==='deism').creditUnits, 17*units);
    assert.deepEqual(await restarted.leaderboard(),accepted);

    // Force a failed precondition on the last document of a real commit.
    const bad = {...research,version:undefined};
    assert.equal(await store.commit([{...original,value:{}},bad]),false);
    assert.deepEqual(await store.read('totals'),original);
    const root = `http://${local.address}/v1/projects/${local.project}/databases/(default)/documents/`;
    const receiptId = createHash('sha256').update(edition.catalogue + '/' + pair.receipt).digest('hex');
    const key = 'receipts/items/' + receiptId;
    assert.equal((await store.read(key)).value,'accepted');
    for (const path of ['totals','snapshot','research/blocks/2026-12',key]) {
        const url = root + edition.series + '/' + path;
        assert.equal((await fetch(url)).status,403);
        assert.equal((await fetch(url,{method:'DELETE'})).status,403);
    }
    const another = {...pair, receipt:randomUUID()};
    const receipt = {series:edition.series,receipt:another.receipt};
    assert.equal(await api.submit(receipt,true),'cancelled');
    assert.equal(await api.submit(another),'cancelled');
    assert.deepEqual(await read(),accepted);
    const cap = service({store,groups,enabled:true,dailyLimit:3,now:() => new Date('2026-12-14')});
    assert.equal(await cap.submit({...pair,receipt:randomUUID()}),'limited');
    assert.equal(await cap.submit(pair),'accepted');
    const race = {...pair,receipt:randomUUID()};
    const outcomes = await Promise.all([api.submit(race),api.submit({series:race.series,receipt:race.receipt},true)]);
    assert.equal(outcomes[0],outcomes[1]);
    assert.equal((await read()).total,982 + Number(outcomes[0] === 'accepted'));

    const overdue = service({store, groups, enabled:true, now:() => new Date('2027-01-01')});
    await overdue.submit({...pair,receipt:randomUUID()});
    const published = await read();
    const january = await store.read('research/blocks/2027-01');
    assert.equal(january.value.deism.deism, units/2);
    // Damage a private record only in this disposable emulator.
    january.value.deism.deism++;
    assert.ok(await store.commit([january]));
    await assert.rejects(overdue.submit({...pair,receipt:randomUUID()}), /Incomplete transfer/);
    assert.deepEqual(await read(), published);
});

test('both exact quiz origins can read, submit and resolve, with no wildcard or unrelated subdomains', async t => {
    const api = {leaderboard:async () => ({}), submit:async () => 'accepted'};
    const app = server({...api, v2:api}, siteOrigins).listen(0, '127.0.0.1');
    await once(app,'listening');
    t.after(() => app.close());
    const root = 'http://127.0.0.1:' + app.address().port + '/v2/';
    for (const origin of ['https://metaphysicsquiz.com', 'https://awjuliani.github.io']) {
        for (const [path,method] of [['leaderboard','GET'],['contributions','OPTIONS'],['contributions','POST'],['resolve','POST']]) {
            const res = await fetch(root + path,{method,headers:{origin,'Content-Type':'application/json'},
                body:method === 'POST' ? '{}' : undefined});
            assert.equal(res.status,method === 'OPTIONS' ? 204 : 200);
            assert.equal(res.headers.get('access-control-allow-origin'),origin);
            assert.equal(res.headers.get('vary'),'Origin');
        }
    }
    for (const origin of ['http://metaphysicsquiz.com','https://metaphysicsquiz.com.example.org','https://example.github.io','null']) {
        const res = await fetch(root+'contributions',{method:'OPTIONS',headers:{origin}});
        assert.equal(res.status,403);
        assert.equal(res.headers.get('access-control-allow-origin'),null);
    }
});
