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
    fs.writeFileSync(path.join(dir, 'site.zip'), 'changed');
    assert.throws(() => readPackage(dir, revision, digest));
});

test('live checks verify the root, files and versioned requests before tagging', async () => {
    const files = {'index.html':hash('home'), 'data/ai-v1.json':hash('data'), 'js/theme.js':hash('script')};
    const manifest = {file_sha256:files};
    const urls = new Map([['index.html','home'],['','home'],['js/theme.js?v=' + version,'script'],
        ['data/ai-v1.json','data'],['data/ai-v1.json?v=' + version,'data']]);
    const check = () => verifyFiles(manifest, version, 1, async url =>
        new Response(urls.get(url.split('/metaphysics-quiz/')[1])));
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
