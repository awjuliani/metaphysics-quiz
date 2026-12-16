'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const {api, repo, master, runs, waitForRun} = require('./github');
const {openSessions} = require('./live');
const {version, previous} = require('../../release.json');

const git = (...args) => execFileSync('git', args, {encoding:'utf8', timeout:60000}).trim();
const node = (...args) => execFileSync(process.execPath, args, {stdio:'inherit'});
const now = () => new Date().toISOString();
const tag = 'v' + version;
const tagRef = 'refs/tags/' + tag;
const remote = 'https://github.com/' + repo + '.git';

function options(args) {
    const [requested, flag, id] = args;
    assert.ok(requested === version && args.length <= 3 &&
        ((!flag && args.length === 1) || (flag === '--prepare' && !id) ||
         (flag === '--resume' && /^[1-9]\d*$/.test(id))),
        'Usage: npm run release -- ' + version + ' [--prepare | --resume RUN_ID]');
    return {prepare:flag === '--prepare', id};
}

function readPackage(path, revision, digest) {
    const manifest = JSON.parse(fs.readFileSync(path + '/manifest.json'));
    assert.equal(manifest.revision, revision);
    assert.ok(!manifest.rehearsal, 'Rehearsal packages cannot be published');
    const sha = createHash('sha256').update(fs.readFileSync(path + '/site.zip')).digest('hex');
    assert.equal(sha, manifest.archive_sha256);
    if (digest) assert.equal(sha, digest, 'Recovery checksum mismatch');
    return manifest;
}

function localHead() {
    assert.equal(git('status', '--porcelain'), '', 'Commit or set aside changes before releasing');
    return git('rev-parse', 'HEAD');
}

function checkTags(refs, revision) {
    const tags = new Map(refs.trim().split('\n').map(line => line.split(/\s+/).reverse()));
    assert.equal(tags.get('refs/tags/v' + previous.version + '^{}'), previous.revision, 'Recovery tag mismatch');
    if (!tags.has(tagRef)) return false;
    assert.equal(tags.get(tagRef + '^{}'), revision, 'Conflicting public tag. Never move it.');
    return true;
}

async function preflight(revision) {
    assert.equal(localHead(), revision);
    assert.equal(git('branch', '--show-current'), 'master', 'Release only from master');
    const url = git('remote', 'get-url', '--push', '--all', 'origin');
    assert.equal(git('remote', 'get-url', 'origin') === url, true, 'Check GitHub fetch and push destinations');
    assert.ok([remote, remote.replace('https://', 'https://awjuliani@'), 'git@github.com:' + repo + '.git'].includes(url),
        'Expected the project GitHub origin');
    await master(revision);
    const local = git('tag', '--list', tag);
    if (local) {
        assert.equal(git('rev-parse', tagRef + '^{}'), revision, 'Conflicting local tag');
        assert.equal(git('cat-file', '-t', tagRef), 'tag', 'Existing tag must be annotated');
    }
    const published = checkTags(git('ls-remote', '--tags', 'origin', tagRef + '*', 'refs/tags/v' + previous.version + '*'), revision);
    return {local, published};
}

function chooseRun(latest, digest, id) {
    if (id) {
        assert.equal(String(latest?.id), id, 'Resume only the latest deployment of this revision');
        return id;
    }
    if (!latest) return;
    assert.equal(latest.display_title, 'Pages candidate ' + digest, 'Review the latest deployment before proceeding');
    if (latest.status !== 'completed' || latest.conclusion === 'success') return latest.id;
    throw new Error('Previous release run failed. Inspect it and retry in Actions, then use --resume RUN_ID.');
}

async function finish(record, verify, publish) {
    record.live = await verify();
    record.verifiedAt = now();
    await publish();
    record.tag = tag;
}

async function main(args) {
    const {prepare, id} = options(args);
    const startedAt = now();
    const revision = localHead();
    const dir = 'release-artifacts/' + revision.slice(0, 12);
    node('scripts/build.js');
    node('scripts/run-python.js', 'scripts/package-release.py');
    node('scripts/run-python.js', 'scripts/restore-release.py');
    const manifest = readPackage(dir, revision);
    readPackage('release-artifacts/previous', previous.revision, previous.sha256);
    const digest = manifest.archive_sha256;
    if (prepare) {
        console.log('Manual Pages release: master, candidate, ' + digest);
        return;
    }
    const record = {startedAt, packagedAt:now(), version, previous, revision, digest, files:manifest.file_sha256};
    const evidence = dir + '/release-' + Date.now() + '.json';
    function save() { fs.writeFileSync(evidence, JSON.stringify(record, null, 2) + '\n'); }
    let sessions;
    try {
        const {published} = await preflight(revision);
        if (published) {
            record.tag = tag;
            return console.log(tag, 'already published at', revision);
        }
        console.log('Checking master CI for', revision);
        const ci = await waitForRun(revision);
        record.ci = {url:ci.html_url, conclusion:ci.conclusion, started:ci.run_started_at, completed:ci.updated_at};
        record.ciVerifiedAt = now();
        const [latest] = await runs('release.yml', 'workflow_dispatch', revision);
        let runId = chooseRun(latest, digest, id);
        sessions = await openSessions();
        if (!runId) {
            assert.ok(!(await preflight(revision)).published);
            console.log('Dispatching candidate', digest);
            const result = await api('actions/workflows/release.yml/dispatches', {
                ref:'master', inputs:{target:'candidate', sha256:digest},
            });
            runId = result.workflow_run_id;
            assert.ok(Number.isSafeInteger(runId), 'Check Actions and resume by run ID');
        }
        record.runId = runId;
        save();
        console.log('Watching https://github.com/' + repo + '/actions/runs/' + runId);
        const run = await waitForRun(revision, {id:runId, digest});
        record.deployment = {url:run.html_url, conclusion:run.conclusion, started:run.run_started_at, operator:run.actor.login, completed:run.updated_at};
        await finish(record, () => sessions.verify(manifest, version), async () => {
            const state = await preflight(revision);
            if (state.published) return;
            if (!state.local) {
                const message = ['What’s Your Metaphysics? ' + tag, '', 'Master CI ' + record.ci.url,
                    'Verified all public files and desktop and mobile journeys, including returning visitors.',
                    'Pages release by ' + run.actor.login + ' completed ' + run.updated_at,
                    run.html_url, 'ZIP SHA-256 ' + digest, 'Recovery v' + previous.version].join('\n');
                git('tag', '-a', tag, revision, '-m', message);
            }
            const annotation = git('tag', '--list', '--format=%(contents)', tag);
            assert.ok(annotation.includes(digest) && annotation.includes(run.html_url), 'Review the existing local tag');
            git('push', '--no-follow-tags', 'origin', tagRef + ':' + tagRef);
            assert.ok((await preflight(revision)).published, 'Remote tag verification failed');
        });
        console.log('Release verified', tag);
    } catch (error) {
        record.error = error.message;
        throw error;
    } finally {
        record.finishedAt = now();
        save();
        console.log('Release evidence:', evidence);
        await sessions?.close();
    }
}

module.exports = {options, checkTags, chooseRun, readPackage, finish};
if (require.main === module) main(process.argv.slice(2)).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
