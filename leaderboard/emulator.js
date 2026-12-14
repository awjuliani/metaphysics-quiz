// Run only against a fresh local emulator, with no Firebase account or real project.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { createServer } = require('node:net');
const { setTimeout: sleep } = require('node:timers/promises');
const path = require('node:path');

async function emulator() {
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
    async function stop() {
        if (child.exitCode === null) child.kill();
        await exited;
    }
    await once(child, 'spawn');
    const address = host + ":" + port;
    for (let i = 0; i < 150; i++) {
        assert.equal(child.exitCode, null, log);
        if (log.includes('Dev App Server is now running') || log.includes('API endpoint:')) break;
        if (i === 149) { await stop(); assert.fail(log); }
        await sleep(100);
    }

    return {address, project, stop};
}

// A separate preview origin keeps development receipts out of the ordinary site.
async function preview() {
    const {firestore} = require('./firestore');
    const {service} = require('./service');
    const {server} = require('./http');
    const {enumerate} = require('../scripts/community');
    const local = await emulator();
    process.once('exit', local.stop);
    for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => process.exit());
    const store = firestore({FIRESTORE_EMULATOR_HOST:local.address});
    const api = service({store, groups:enumerate(), enabled:true});
    const app = server(api, 'http://127.0.0.1:8767').listen(8787,'127.0.0.1');
    await once(app, 'listening');
    console.log('Community preview · disposable local database · writes enabled');
}

module.exports = {emulator, preview};
