// Run only against a fresh local emulator, with no Firebase account or real project.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { createServer } = require('node:net');
const { setTimeout: sleep } = require('node:timers/promises');
const path = require('node:path');

test('legacy totals are public and immutable, other series are private', { timeout: 45000 }, async t => {
    const jar = process.env.FIRESTORE_EMULATOR_JAR;
    assert.ok(jar, 'Set FIRESTORE_EMULATOR_JAR to the emulator jar path');
    const host = '127.0.0.1';
    const project = 'demo-metaphysics-quiz';
    const socket = createServer().listen(0, host);
    await once(socket, 'listening');
    const { port } = socket.address();
    await new Promise(resolve => socket.close(resolve));

    const child = spawn(process.env.JAVA || 'java', [
        '-jar', jar, '--host', host, '--port', String(port), '--project_id', project,
        '--rules', path.resolve('firestore.rules'), '--single_project_mode', '--single_project_mode_error'
    ]);
    let log = '';
    child.stdout.on('data', chunk => { log += chunk; });
    child.stderr.on('data', chunk => { log += chunk; });
    const exited = once(child, 'exit');
    t.after(async () => {
        if (child.exitCode === null) child.kill();
        await exited;
    });
    await once(child, 'spawn');
    const root = `http://${host}:${port}/v1/projects/${project}/databases/(default)/documents`;
    for (let i = 0; i < 150; i++) {
        assert.equal(child.exitCode, null, log);
        if (log.includes('Dev App Server is now running') || log.includes('API endpoint:')) break;
        if (i === 149) assert.fail(log);
        await sleep(100);
    }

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
