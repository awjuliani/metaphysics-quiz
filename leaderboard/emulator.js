// Run only against a fresh local emulator, with no Firebase account or real project.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { createServer } = require('node:net');
const { setTimeout: sleep } = require('node:timers/promises');
const path = require('node:path');

async function emulator({seed, rules = 'firestore.rules'} = {}) {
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
        '--rules', path.resolve(rules), '--single_project_mode', '--single_project_mode_error',
        ...(seed ? ['--seed_from_export', seed] : []),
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

    // Same local export route as firebase-tools. Always use the freshly
    // spawned emulator, never a project or host from the environment.
    async function backup(directory) {
        const response = await fetch('http://' + address + '/emulator/v1/projects/' + project + ':export', {
            method:'POST', headers:{'Content-Type':'application/json'}, redirect:'error',
            body:JSON.stringify({database:'projects/' + project + '/databases/(default)',
                export_directory:directory, export_name:'backup'}),
            signal:AbortSignal.timeout(15000),
        });
        assert.ok(response.ok, 'Local Firestore export failed: ' + response.status);
        return path.join(directory, 'backup', 'backup.overall_export_metadata');
    }
    return {address, project, stop, backup};
}

// A separate preview origin keeps development receipts out of the ordinary site.
async function preview() {
    const {server, configuredService} = require('./http');
    const local = await emulator();
    process.once('exit', local.stop);
    for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => process.exit());
    const api = configuredService({FIRESTORE_EMULATOR_HOST:local.address, LEADERBOARD_WRITES:'enabled'});
    const app = server(api, 'http://127.0.0.1:8767').listen(8787,'127.0.0.1');
    await once(app, 'listening');
    console.log('Community preview · disposable local database · writes enabled');
}

module.exports = {emulator, preview};
