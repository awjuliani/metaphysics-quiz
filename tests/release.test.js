const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {createHash} = require('node:crypto');
const {version, previous} = require('../release.json');
const {repo, validateRun} = require('../scripts/release/github');
const {validateTarget} = require('../scripts/release/gate');
const {verifyFiles} = require('../scripts/release/live');
const {options, checkTags, readPackage, chooseRun, finish} = require('../scripts/release/run');

const revision = 'a'.repeat(40);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = hash('candidate');
const ci = {
    head_sha:revision, head_branch:'master', repository:{full_name:repo}, head_repository:{full_name:repo},
    path:'.github/workflows/test.yml', event:'push', status:'completed', conclusion:'success',
};
const deployment = {
    ...ci, id:123, path:'.github/workflows/release.yml', event:'workflow_dispatch',
    display_title:'Pages candidate ' + digest,
};

test('release requires the configured version and an explicit mode or a plain version', () => {
    assert.equal(options([version]).prepare, false);
    assert.equal(options([version, '--prepare']).prepare, true);
    assert.equal(options([version, '--resume', '123']).id, '123');
    for (const args of [[], [previous.version], [version, '--resume'], [version, '--resume','-1'],
        [version, '--prepare', '123'], [version, '--dryrun']]) assert.throws(() => options(args));
});

test('only successful push checks from the project on the exact master revision qualify', () => {
    assert.equal(validateRun(ci, revision), ci);
    for (const change of [
        {head_sha:previous.revision}, {head_branch:'other'}, {status:'queued'}, {conclusion:'failure'},
        {conclusion:'skipped'}, {event:'pull_request'}, {event:'workflow_dispatch'}, {path:'another.yml'},
        {repository:{full_name:'someone/else'}}, {head_repository:{full_name:'someone/else'}},
    ]) assert.throws(() => validateRun({...ci, ...change}, revision));
    assert.equal(validateRun(deployment, revision, digest), deployment);
    assert.throws(() => validateRun(deployment, revision, previous.sha256));
    assert.throws(() => validateRun(ci, revision, digest));
});

test('the recovery input selects only the pinned digest and never a caller-provided revision', () => {
    validateTarget('previous', previous.sha256);
    validateTarget('candidate', digest);
    assert.throws(() => validateTarget('previous', digest));
    assert.throws(() => validateTarget('candidate', revision));
    assert.throws(() => validateTarget('fallback', previous.sha256));
});

test('retry uses the existing deployment and never silently publishes over a rollback', () => {
    assert.equal(chooseRun(undefined, digest), undefined);
    assert.equal(chooseRun(deployment, digest, '123'), '123');
    assert.throws(() => chooseRun(deployment, digest, '122'));
    assert.equal(chooseRun(deployment, digest), deployment.id);
    assert.equal(chooseRun({...deployment, status:'queued'}, digest), deployment.id);
    assert.throws(() => chooseRun({...deployment, conclusion:'failure'}, digest));
    assert.throws(() => chooseRun({...deployment, display_title:'Pages previous ' + previous.sha256}, digest));
});

test('absent or conflicting recovery tags and existing conflicting public releases stop publication', () => {
    const old = previous.revision + '\trefs/tags/v' + previous.version + '^{}';
    const next = '\n' + 'e'.repeat(40) + '\trefs/tags/v' + version;
    assert.equal(checkTags(old, revision), false);
    assert.throws(() => checkTags('', revision));
    assert.throws(() => checkTags(old + next, revision));
    assert.throws(() => checkTags(old + next + '\n' + previous.revision + '\trefs/tags/v' + version + '^{}', revision));
    assert.equal(checkTags(old + next + '\n' + revision + '\trefs/tags/v' + version + '^{}', revision), true);
});

test('a missing or changed package fails before publishing', t => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'release-test-'));
    t.after(() => fs.rmSync(dir, {recursive:true}));
    fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({revision, archive_sha256:digest}));
    assert.throws(() => readPackage(dir, revision, digest));
    fs.writeFileSync(path.join(dir, 'site.zip'), 'candidate');
    assert.equal(readPackage(dir, revision, digest).revision, revision);
    fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({revision, archive_sha256:digest, rehearsal:true}));
    assert.throws(() => readPackage(dir, revision, digest), /Rehearsal/);
    fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({revision, archive_sha256:digest}));
    fs.writeFileSync(path.join(dir, 'site.zip'), 'changed');
    assert.throws(() => readPackage(dir, revision, digest));
});

test('live checks verify the root, files and versioned requests before tagging', async () => {
    const files = {'index.html':hash('home'), 'data/ai-v1.json':hash('data'), 'js/theme.js':hash('script')};
    const manifest = {file_sha256:files};
    const urls = new Map([['index.html','home'],['','home'],['js/theme.js?v=' + version,'script'],
        ['data/ai-v1.json','data'],['data/ai-v1.json?v=' + version,'data']]);
    const check = () => verifyFiles(manifest, version, 1, async url =>
        new Response(urls.get(url.replace(/^https:\/\/metaphysicsquiz\.com\//, ''))));
    const record = {};
    let tags = 0;
    const tag = () => { tags++; };
    await finish(record, check, tag);
    assert.equal(record.live.requests, 5);
    assert.equal(tags, 1);
    for (const key of urls.keys()) {
        const original = urls.get(key);
        urls.set(key, 'stale');
        await assert.rejects(finish({}, check, tag), /checksum mismatch/);
        urls.set(key, original);
    }
    assert.equal(tags, 1);
});

test('only a reviewed public first-edition snapshot can be bundled', () => {
    const {snapshot, pinnedSnapshot} = require('../scripts/archive-v1');
    const fixture = require('../scripts/release/board').rehearsalBoard();
    const normalized = Buffer.from(snapshot(JSON.stringify(fixture)));
    assert.equal(pinnedSnapshot(normalized, hash(normalized)), normalized.toString());
    for (const pin of [null, hash('different')]) {
        assert.throws(() => pinnedSnapshot(normalized, pin), /checksum/);
    }
    const extra = Buffer.from(JSON.stringify({...fixture, private: 'do not publish'}));
    assert.throws(() => pinnedSnapshot(extra, hash(extra)), /normalized/);
    const invalid = Buffer.from(JSON.stringify({...fixture, total:0}));
    assert.throws(() => pinnedSnapshot(invalid, hash(invalid)), /Invalid/);
});

test('the public renderer separates local controls and resolves the archive from the project root', () => {
    const site = require('../scripts/preview-v2');
    for (const path of ['data/example-board.json','js/preview-board.js']) {
        assert.ok(site.preview.files.includes(path));
        assert.throws(() => site.contents(path));
    }
    const config = require('../release.json');
    for (const path of site.files.filter(file => file.endsWith('.html'))) {
        const html = site.contents(path);
        assert.doesNotMatch(html, /Local preview|\.\.\/v1\/|example-board|simulation-note|preview-board|__SITE_VERSION__/);
        assert.ok(html.includes('css/v2.css?v=' + version));
        assert.equal(html.includes(config.communityApi), ['quiz.html','leaderboard.html'].includes(path));
    }
    assert.match(site.contents('leaderboard.html'), /href="v1\/leaderboard.html"/);
    assert.match(site.preview.contents('leaderboard.html'), /href="\.\.\/v1\/leaderboard.html"/);
    assert.match(site.preview.contents('leaderboard.html'), /example-board/);
});

test('live checks verify each edition’s actual asset URLs and the frozen board', async () => {
    const {archive} = require('../release.json');
    const files = ['index.html','js/theme.js','data/v2/map.json','data/ai-v2.json','data/ai-v2.csv',
        'v1/index.html','v1/js/theme.js','v1/data/ai-v1.9.json','v1/data/final-board.json'];
    const manifest = {file_sha256:Object.fromEntries(files.map(file=>[file,hash(file)]))};
    const seen = [];
    await verifyFiles(manifest, version, 1, async url => {
        const key = url.replace(/^https:\/\/metaphysicsquiz\.com\//, '');
        seen.push(key);
        const name = key.split('?')[0];
        return new Response(!name || name.endsWith('/') ? name + 'index.html' : name);
    });
    assert.deepEqual(seen.sort(), [
        '', 'index.html', 'js/theme.js?v=' + version, 'data/v2/map.json', 'data/v2/map.json?v=' + version,
        'data/ai-v2.json','data/ai-v2.json?v=' + version, 'data/ai-v2.csv','data/ai-v2.csv?v=' + version,
        'v1/', 'v1/index.html', 'v1/js/theme.js?v=' + archive.version, 'v1/data/ai-v1.9.json',
        'v1/data/ai-v1.9.json?v=' + archive.version, 'v1/data/final-board.json'
    ].sort());
});

test('cutover checks the pinned v1 rows and a fresh weighted board using public reads only', async () => {
    const {checkCutover, rehearsalBoard} = require('../scripts/release/board');
    const {snapshot} = require('../scripts/archive-v1');
    const second = require('../leaderboard/second');
    const {communityApi, archive} = require('../release.json');
    const old = rehearsalBoard();
    const frozen = Buffer.from(snapshot(JSON.stringify(old)));
    const fresh = second.project(second.empty());
    const urls = [];
    const read = (legacy, next) => async (url, options) => {
        assert.equal(options.method, 'GET');
        assert.equal(options.redirect, 'error');
        assert.equal(options.cache, 'no-store');
        urls.push(url);
        return Response.json(url === archive.communityApi + '/leaderboard' ? legacy : next);
    };
    const verify = (legacy, next) => checkCutover(frozen, hash(frozen), read(legacy, next));
    await assert.rejects(checkCutover(frozen, null, read(old, fresh)), /checksum/);
    assert.deepEqual(urls, []);
    assert.deepEqual(await verify(old, fresh), {archived:981, current:0});
    assert.deepEqual(urls, [archive.communityApi + '/leaderboard', communityApi + '/leaderboard']);
    const changed = structuredClone(old);
    const {units} = require('../scripts/community');
    changed.ranked.find(row => row.id === 'deism').creditUnits -= units;
    changed.ranked.find(row => row.id === 'stoicism').creditUnits += units;
    await assert.rejects(verify(changed, fresh), /changed after capture/);
    await assert.rejects(verify(old, {...fresh,series:'community-v2'}), /Invalid/);
    const started = second.empty();
    second.add(started, require('../data/v2/systems.json')[0].profile, '2026-12-16');
    await assert.rejects(verify(old, second.project(started)), /already has results/);
    await assert.rejects(checkCutover(frozen, hash(frozen), async () => new Response('',{status:503})), /Cannot verify/);
});
