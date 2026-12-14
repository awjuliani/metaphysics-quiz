'use strict';

const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const {setTimeout: delay} = require('node:timers/promises');

const repo = 'awjuliani/metaphysics-quiz';
const apiVersion = '2026-03-10';

// Use an existing login. Never put a token in command arguments or evidence.
async function api(endpoint, body) {
    const path = 'repos/' + repo + '/' + endpoint;
    const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
    if (!token) {
        const args = ['api', '--hostname', 'github.com', '-H', 'X-GitHub-Api-Version: ' + apiVersion, path];
        if (body) args.push('--method', 'POST', '--input', '-');
        const cli = spawnSync('gh', args, {input: JSON.stringify(body), encoding:'utf8', timeout:30000});
        if (cli.status === 0) return JSON.parse(cli.stdout);
        if (body && cli.error?.code === 'ENOENT') {
            throw new Error('No GitHub CLI or GH_TOKEN. Run npm run release -- ' +
                require('../../release.json').version + ' --prepare and follow the manual release guide.');
        }
        if (body) throw new Error('Dispatch not confirmed. Check GitHub Actions before retrying. Use gh, GH_TOKEN or manual dispatch.');
    }
    const headers = {'X-GitHub-Api-Version': apiVersion, 'Accept':'application/vnd.github+json'};
    if (token) headers.Authorization = 'Bearer ' + token;
    const response = await fetch('https://api.github.com/' + path, {
        headers, method: body ? 'POST' : 'GET', body:JSON.stringify(body),
        redirect:'error', signal:AbortSignal.timeout(20000), cache:'no-store',
    });
    if (!response.ok) throw new Error('GitHub returned ' + response.status + ' for ' + endpoint);
    return response.json();
}

function validateRun(run, revision, digest) {
    const file = digest ? 'release.yml' : 'test.yml';
    assert.equal(run.repository.full_name, repo);
    assert.equal(run.head_repository.full_name, repo);
    assert.equal(run.path, '.github/workflows/' + file);
    assert.equal(run.event, digest ? 'workflow_dispatch' : 'push');
    assert.equal(run.head_branch, 'master');
    assert.equal(run.head_sha, revision, 'Unexpected run revision');
    if (digest) assert.equal(run.display_title, 'Pages candidate ' + digest);
    assert.equal(run.status, 'completed', 'Run not complete');
    assert.equal(run.conclusion, 'success', 'Run failed: ' + run.html_url);
    return run;
}

async function master(revision) {
    const ref = await api('git/ref/heads/master');
    assert.equal(ref.object.sha, revision, 'Remote master has changed');
}

async function runs(file, event, revision) {
    const query = new URLSearchParams({branch:'master', head_sha:revision, event, per_page:'10'});
    return (await api('actions/workflows/' + file + '/runs?' + query)).workflow_runs;
}

async function waitForRun(revision, {id, digest, wait = true} = {}) {
    const deadline = Date.now() + 15 * 60_000;
    do {
        const run = id ? await api('actions/runs/' + id) : (await runs('test.yml', 'push', revision))[0];
        if (!wait || run?.status === 'completed') {
            assert.ok(run, 'No master push CI run found');
            return validateRun(run, revision, digest);
        }
        await delay(8000);
    } while (Date.now() < deadline);
    throw new Error('Timed out waiting for GitHub Actions. Check the run before retrying.');
}

module.exports = {repo, api, validateRun, master, runs, waitForRun};
