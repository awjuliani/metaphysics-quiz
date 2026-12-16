const {test} = require('node:test');
const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const second = require('../leaderboard/second');
const {memoryStore} = require('../leaderboard/preview');
const {service} = require('../leaderboard/service');
const {ranked, validate} = require('../js/community-v2');
const systems = require('../data/v2/systems.json');
const dimensions = require('../data/v2/dimensions.json');
const scorer = require('../js/scoring-v2')(dimensions).forQuiz(systems, require('../data/v2/cornerstones.json'));
const day = '2026-12-15';
const maxTie = {ontology:'Mind', unity:'Many', structure:'Things', manifestation:'Both', dynamics:'Becoming',
    modality:'Necessity', purpose:'Intrinsic nature', divinity:'Both', character:'Both', goodness:'Foundation', harmony:'Neither'};

test('every tied leader earns one match, every completion exactly one unit of private split credit', () => {
    const state = second.empty();
    for (let i=1; i<=9; i++) assert.equal(second.units % i,0);
    second.add(state,maxTie,day);
    const board = second.project(state);
    assert.equal(board.total,1);
    const leaders = board.rows.filter(r=>r.matches);
    assert.equal(leaders.length,9);
    for (const {id, matches, matchedBits} of leaders) {
        assert.equal(matches,1);
        assert.equal(matchedBits,50);
        assert.equal(state.rows[id].creditUnits,second.units / 9);
        assert.equal(state.rows[id].sole,0);
    }
    assert.deepEqual(ranked(board,'rate').map(r=>r.rank),Array(9).fill(1).concat(Array(35).fill(10)));
    for (const asc of [true,false]) assert.equal(ranked(board,'matched',asc).at(-1).rank,null);
    assert.equal(state.tied,1);
    assert.throws(()=>second.project({...state,total:2}));
    assert.throws(()=>validate({...board,rows:board.rows.map(()=>board.rows[0])},systems));
    assert.throws(()=>validate({...board,series:'community-v1'},systems));
    assert.throws(()=>validate({...board,total:0},systems));
});

test('all three aggregate statistics equal direct scoring across 44 systems and mixed ties', () => {
    const state = second.empty();
    const profiles = [...systems.map(s=>s.profile),maxTie,maxTie,
        {...systems[0].profile, ontology:'Matter'}, {...systems[1].profile, harmony:'Neither'}];
    for (const profile of profiles) second.add(state,profile,day);
    const board = second.project(state);
    const runs = profiles.map(p=>scorer.rank(p));
    for (const s of systems) {
        const row = board.rows.find(r=>r.id===s.id);
        const top = runs.map(g=>g[0]).filter(g=>g.matches.some(m=>m.system===s));
        assert.equal(row.matches,top.length);
        assert.equal(row.matchedBits,top.reduce((sum,g)=>sum+72-g.distance,0));
        assert.equal(row.overallBits,profiles.reduce((sum,p)=>sum+72-scorer.match(p,s.id).distance,0));
        assert.equal(state.rows[s.id].sole,top.filter(g=>g.matches.length===1).length);
    }
    for (const d of dimensions) for (const o of d.options) {
        assert.equal(state.frequencies[d.id][o.code],profiles.filter(p=>p[d.id]===o.value).length);
    }
    assert.doesNotMatch(JSON.stringify(board),/frequencies|sole|creditUnits|receipt|commitment/);
    assert.doesNotMatch(JSON.stringify(state),/answers|receipt/);
    assert.deepEqual(state.commitments,{});
    assert.equal(board.identificationTotal,0);
    assert.ok(ranked(board,'identification').every(row=>row.rank===null));
});

test('identifications use only volunteered choices and the private group includes every closest match', () => {
    const state = second.empty();
    const tied = scorer.rank(maxTie)[0].matches.map(m=>m.system);
    const chosen = tied[0];
    const other = systems.find(s=>!tied.includes(s));
    second.add(state,maxTie,day,chosen.id);
    second.add(state,other.profile,day,chosen.id);
    second.add(state,chosen.profile,day);
    second.add(state,other.profile,day,other.id);
    const group = state.commitments[chosen.id];
    assert.equal(group.total,2);
    assert.equal(group.ownMatches,1);
    assert.equal(group.ownBits,50+72-scorer.match(other.profile,chosen.id).distance);
    assert.deepEqual(group.closest,Object.fromEntries([...tied,other].map(s=>[s.id,1])));
    for (const dim of dimensions) for (const option of dim.options) {
        assert.equal(group.frequencies[dim.id][option.code],
            [maxTie,other.profile].filter(profile=>profile[dim.id]===option.value).length);
    }
    const board = second.project(state);
    assert.equal(board.total,4);
    assert.equal(board.identificationTotal,3);
    const rows = ranked(board,'identification');
    assert.equal(rows[0].id,chosen.id);
    assert.equal(rows[1].id,other.id);
    assert.deepEqual(rows.slice(0,4).map(r=>[r.rank,r.n,r.d]),[[1,2,3],[2,1,3],[3,0,3],[3,0,3]]);
    assert.equal(ranked(board,'identification',true).at(-1).id,chosen.id);
    assert.doesNotMatch(JSON.stringify(board),/commitment|closest|ownBits|ownMatches|frequencies/);
    assert.deepEqual(second.published({...board,commitments:state.commitments,
        rows:board.rows.map(r=>({...r,private:group}))}),board);
    assert.throws(()=>validate({...board,identificationTotal:2},systems));
    assert.throws(()=>validate({...board,identificationTotal:5},systems));
    assert.throws(()=>second.add(state,maxTie,day,'missing'));
    group.ownBits++;
    assert.throws(()=>second.project(state));
});

test('sort before rounding and preserve rank on reversal, with missing values last', () => {
    const board = {total:20000, rows:[
        {id:'a', matches:5000,matchedBits:90000}, {id:'b', matches:10000,matchedBits:180000},
        {id:'c', matches:10000,matchedBits:179999}, {id:'d',matches:0,matchedBits:0}
    ]};
    const order = asc => ranked(board,'matched',asc).map(r=>[r.id,r.rank]);
    assert.deepEqual(order(false),[['a',1],['b',1],['c',3],['d',null]]);
    assert.deepEqual(order(true),[['c',3],['a',1],['b',1],['d',null]]);
});

test('validate every v2 input, deduplicate competing requests and resolve receipts without saving answers', async () => {
    const store = memoryStore();
    const api = service({store,v2Enabled:true,dailyLimit:2}).v2;
    const data = {series:second.series,receipt:randomUUID(),answers:maxTie};
    for (const bad of [{answers:null},{answers:{}},{answers:{...maxTie,goodness:'bad'}},
        {answers:{...maxTie,extra:'Mind'}},{series:'community-v1'},{series:'community-v2'},{receipt:'bad'},
        {leaders:['deism']},{commitment:'deism',extra:true},{commitment:undefined},
        {commitment:'Deism'},{commitment:'__proto__'},{commitment:''},{commitment:null},{commitment:['deism']}]) {
        assert.equal(await api.submit({...data,...bad}),'invalid');
    }
    assert.equal((await api.leaderboard()).total,0);
    const cancel = {series:second.series,receipt:randomUUID()};
    assert.equal(await api.submit({...cancel,commitment:'deism'},true),'invalid');
    assert.equal(await api.submit(cancel,true),'cancelled');
    assert.equal(await api.submit({...cancel,answers:maxTie}),'cancelled');
    const identified = {...data,commitment:'deism'};
    assert.deepEqual(await Promise.all([api.submit(identified),api.submit(identified)]),['accepted','accepted']);
    assert.equal(await api.submit({...identified,commitment:'spinozism'}),'accepted');
    const board = await api.leaderboard();
    assert.equal(board.identificationTotal,1);
    assert.equal(board.rows.find(r=>r.id==='deism').identifications,1);
    assert.deepEqual(Object.keys((await store.read('totals',second.series)).value.commitments),['deism']);
    assert.equal(await api.submit({...data,receipt:randomUUID()}),'limited');
    assert.equal((await api.leaderboard()).total,1);
    assert.equal(await api.submit({series:second.series,receipt:data.receipt},true),'accepted');
    assert.equal((await store.read('totals','community-v1')).value,null);
    assert.throws(()=>service({store,enabled:true,v2Enabled:true}));
});

test('archive accepts the final public v1 board only and strips unneeded fields', () => {
    const {page,snapshot} = require('../scripts/archive-v1');
    const fixture = require('../scripts/release/board').rehearsalBoard();
    const saved = JSON.parse(snapshot(JSON.stringify({...fixture,private:'discard'})));
    assert.equal(saved.total,981);
    assert.equal(saved.ranked.length,40);
    assert.equal(saved.private,undefined);
    assert.throws(()=>snapshot(JSON.stringify({...fixture,total:980})));
    assert.throws(()=>snapshot(JSON.stringify({...fixture,ranked:fixture.ranked.slice(1)})));
    assert.throws(()=>snapshot(JSON.stringify({...fixture,series:'community-v2'})));
    assert.throws(()=>page('<meta name="community-api" content="something">'));
    const template = require('node:fs').readFileSync(require.resolve('../leaderboard.html'),'utf8');
    const html = page(template,'../',true);
    assert.match(html,/data\/final-board.json/);
    assert.match(html,/href="\.\.\/quiz.html"/);
});
