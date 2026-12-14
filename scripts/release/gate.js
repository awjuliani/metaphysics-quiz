// Runs on the read-only packaging runner. All deployment inputs are untrusted.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {master, repo, waitForRun} = require('./github');
const {previous} = require('../../release.json');

function validateTarget(target, digest) {
    assert.ok(['candidate', 'previous'].includes(target), 'Unknown release target');
    assert.match(digest, /^[0-9a-f]{64}$/, 'Expected a SHA-256 digest');
    if (target === 'previous') assert.equal(digest, previous.sha256, 'Recovery digest mismatch');
}

async function gate() {
    const {GITHUB_REPOSITORY, GITHUB_SHA, GITHUB_REF, TARGET, EXPECTED_SHA} = process.env;
    assert.equal(GITHUB_REPOSITORY, repo);
    assert.equal(GITHUB_REF, 'refs/heads/master');
    assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], {encoding:'utf8'}).trim(), GITHUB_SHA);
    validateTarget(TARGET, EXPECTED_SHA);
    await master(GITHUB_SHA);
    const ci = await waitForRun(GITHUB_SHA, {wait:false});
    console.log('Verified', ci.html_url);
    delete process.env.GH_TOKEN;
    // Both paths reproduce the reviewed recovery package. Neither executes
    // a revision or filename supplied by the person dispatching the workflow.
    const run = (...args) => execFileSync(process.execPath, args, {stdio:'inherit'});
    run('scripts/run-python.js', 'scripts/restore-release.py');
    if (TARGET === 'candidate') {
        run('scripts/build.js');
        run('scripts/run-python.js', 'scripts/package-release.py', '--expected-sha256', EXPECTED_SHA);
    }
}

module.exports = {validateTarget};
if (require.main === module) gate().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
