const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {archiveReport, archiveFiles} = require('../scripts/ai-archive');
const {review, prepare} = require('../scripts/ai-review');
const {publicReport, readBundles, hash} = require('../scripts/ai-publication');
const {simulation} = require('./ai-fixture');

const archive = archiveReport();
const latest = archive.series.at(-1);
const model = archive.models.find(m => m.version === latest.version);
const {version} = model;
const condition = 'randomized';
const quote = 'I chose this because <b>experience</b> matters.';
const first = version + '/randomized/1';
const second = version + '/randomized/2';

function fixture() {
    const template = simulation(model, latest).series[0];
    const runs = template.runs.slice(0, 4).map((r, i) => ({
        version, condition, replicate: i + 1, order: r.order, exampleSystem: r.order.direct[i],
        answers: i === 1 ? null : Object.fromEntries(Object.entries(r.answers).reverse()),
        direct: i >= 2 ? null : {system: r.direct.system, explanation: i ? 'WITHHELD' : quote},
        steps: [
            {task: 'direct', ended: '2026-12-11T22:00:00Z', status: ['valid','valid','invalid','refused'][i]},
            {task: 'quiz', ended: '2026-12-12T00:10:00Z', status: i === 1 ? 'invalid' : 'valid'},
        ],
    }));
    return {
        mode: 'live', base: condition, study: 'test-only', runs, models: [{version, revision: null, model: model.model}],
        questionnaire: 'v1', catalogue: 'v1-40', completed: 8, planned: 8, replicates: 4, experiments: {},
        conditions: {randomized: {protocol:'randomized-1'}}, policy: {
            routes: {[version]: {provider:'test', request: 0}}, maxTokens: 1024, maxAttempts: 3, budgetUsd: 5,
        }, planHash: 'PRIVATE',
    };
}

function approve(r) {
    const choices = structuredClone(r.decisions);
    choices.approved = true;
    choices.quotes[first].decision = 'include';
    choices.quotes[second].decision = 'withhold';
    return choices;
}

test('reviewed repeat preserves the archive, scores, dates and only approved quotations', () => {
    const r = review(fixture(), archive.models);
    const {bundle, files} = prepare(r, approve(r), []);
    const result = JSON.parse(files['data/ai-v1.json']);
    assert.deepEqual(result.series.slice(0, 8), archive.series);
    assert.deepEqual(result.archiveVerification, archive.archiveVerification);
    const s = result.series.at(-1);
    assert.equal(s.summary.validQuizzes, 3);
    assert.equal(s.summary.direct.valid, 2);
    assert.equal(s.summary.direct.missing, 1);
    assert.equal(s.summary.direct.invalid, 1);
    assert.equal(s.runs[0].evaluatedOn, '2026-12-12');
    assert.equal(s.runs[0].direct.explanation, quote);
    assert.equal(s.runs[1].direct.explanation, undefined);
    assert.equal(s.runs[1].answers, null);
    assert.ok(s.runs[2].answers);
    assert.deepEqual(s.runs[0].common, latest.runs[0].common);
    assert.equal(s.runs[0].exampleSystem, fixture().runs[0].exampleSystem);
    assert.doesNotMatch(JSON.stringify({bundle, files}), /PRIVATE|WITHHELD|budgetUsd|attempts|request_id/);
    assert.ok(!files['data/ai-v1.csv'].includes(quote));
    assert.equal(files['data/ai-v1.csv'].trim().split('\n').length, 165);
    assert.deepEqual(archiveFiles(publicReport([bundle])), files);
});

test('approval binds the exact study, every quote, its run and its system', () => {
    const r = review(fixture(), archive.models);
    for (const mutate of [
        d => d.approved = false, d => d.quotes[first].decision = 'pending',
        d => delete d.quotes[first], d => d.quotes[first].explanation = 'Edited',
        d => d.quotes[first].system = 'platonism', d => d.models[0].family = 'other',
    ]) {
        const d = approve(r);
        mutate(d);
        assert.throws(() => prepare(r, d, []));
    }
    const changed = fixture();
    changed.runs[1].direct.explanation = 'New wording';
    assert.throws(() => prepare(review(changed, archive.models), approve(r), []), /Stale/);
    for (const changes of [{mode:'simulation'}, {completed:7}, {experiments:{labels:{}}}]) {
        const blocked = review({...fixture(), ...changes}, archive.models);
        assert.throws(() => prepare(blocked, approve(blocked), []), /Private study/);
    }
});

test('only pinned studies load, and a second identical study or hidden fields fail closed', t => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-public-'));
    t.after(() => fs.rmSync(folder, {recursive:true, force:true}));
    const r = review(fixture(), archive.models);
    const {bundle} = prepare(r, approve(r), []);
    const bytes = JSON.stringify(bundle);
    const file = path.join(folder, bundle.study + '.json');
    const manifest = path.join(folder, 'manifest.json');
    fs.writeFileSync(file, bytes);
    fs.writeFileSync(manifest, '[]');
    assert.deepEqual(readBundles(folder), []);
    fs.writeFileSync(manifest, JSON.stringify([{study:bundle.study, sha256:hash(bytes)}]));
    assert.deepEqual(readBundles(folder), [bundle]);
    fs.appendFileSync(file, ' ');
    assert.throws(() => readBundles(folder), /digest/);
    assert.throws(() => publicReport([bundle, bundle]), /Duplicate/);
    assert.throws(() => publicReport([{...bundle, mode:'simulation'}]), /simulation/);
    bundle.series[0].runs[0].direct.raw = 'PRIVATE';
    assert.throws(() => publicReport([bundle]), /fields/);
});

test('local preparation preserves decisions and reproduces both downloads from the selected file', t => {
    const {writeReview} = require('../scripts/ai-review');
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-editorial-'));
    t.after(() => fs.rmSync(folder, {recursive:true, force:true}));
    const snapshot = fixture();
    const r = review(snapshot, archive.models);
    writeReview({snapshot}, folder);
    const decisionFile = path.join(folder, '.ai-studies/reviews/live', snapshot.study, r.reviewHash, 'decisions.json');
    const decisions = approve(r);
    fs.writeFileSync(decisionFile, JSON.stringify(decisions));
    writeReview({snapshot}, folder);
    assert.deepEqual(JSON.parse(fs.readFileSync(decisionFile)), decisions);
    writeReview({snapshot, decisions}, folder);
    const parent = path.join(folder, 'release-artifacts/ai-candidates');
    const out = path.join(parent, fs.readdirSync(parent)[0]);
    const bytes = fs.readFileSync(path.join(out, snapshot.study + '.json'));
    fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify([{study:snapshot.study, sha256:hash(bytes)}]));
    const files = archiveFiles(publicReport([...readBundles(), ...readBundles(out)]));
    for (const [file, text] of Object.entries(files)) assert.equal(fs.readFileSync(path.join(out, file), 'utf8'), text);
    assert.doesNotMatch(bytes.toString(), /WITHHELD|PRIVATE|budgetUsd|policyHash/);
});

test('protocol downloads partition the combined report and preserve original bytes', () => {
    const {publicFiles} = require('../scripts/ai-publication');
    const files = publicFiles();
    const original = archiveFiles(archive);
    for (const format of ['csv','json']) {
        assert.equal(files['data/ai-v1-original.' + format], original['data/ai-v1.' + format]);
    }
    const combined = JSON.parse(files['data/ai-v1.json']);
    const revised = JSON.parse(files['data/ai-v1-revised.json']);
    assert.equal(revised.archiveVerification, undefined);
    assert.equal(revised.sources, undefined);
    assert.deepEqual(revised.series, combined.series.filter(s => s.protocol === 'revised-1'));
    assert.deepEqual(revised.models.map(m => m.version).sort(), revised.series.map(s => s.version).sort());
    const rows = files['data/ai-v1-revised.csv'].trimEnd().split('\n').slice(1);
    assert.equal(rows.length, require('./roster').revised.runs);
    assert.ok(rows.every(row => row.includes('"revised-1"') && !row.includes('archive-')));
});

test('v1.9 rescores all 540 runs while retaining the v1.8 and as-administered results', () => {
    const {currentReport} = require('../scripts/ai-publication');
    const {catalogue} = require('../scripts/catalogue-v1.9');
    const {rank} = require('../js/distance-calc');
    const {id} = require('../js/catalogue');
    const systems = catalogue();
    const previous = publicReport();
    const saved = structuredClone(previous);
    const next = currentReport(previous);
    assert.deepEqual(previous, saved);
    assert.equal(next.commonCatalogue,'v1.9-40');
    let runs = 0;
    const changed = {revised:0,historical:0};
    for (const [i,s] of next.series.entries()) {
        const old = previous.series[i];
        assert.deepEqual(s.summary.original,old.summary.original || old.summary.common);
        assert.deepEqual(s.summary.previous || s.summary.original,old.summary.common);
        assert.deepEqual(s.summary.direct,old.summary.direct);
        for (const [j,r] of s.runs.entries()) {
            const before = old.runs[j];
            assert.deepEqual(r.previous || r.original,before.common);
            assert.deepEqual(r.original,before.original || before.common);
            assert.deepEqual(r.direct,before.direct);
            assert.deepEqual(r.answers,before.answers);
            const ranked = rank(r.answers,systems);
            assert.deepEqual(r.common.leaders,ranked[0].matches.map(m=>id(m.system.name)));
            for (const g of ranked) for (const m of g.matches) assert.equal(r.common.distances[id(m.system.name)],g.distance);
            if (r.common.leaders.join() !== before.common.leaders.join()) changed[s.condition]++;
            runs++;
        }
    }
    assert.equal(runs,540);
    assert.deepEqual(changed,{revised:54,historical:30});
});
