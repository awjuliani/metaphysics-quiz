// Some macOS checkouts have a Python for another CPU architecture first on PATH.
const { spawnSync } = require('node:child_process');
let python = process.env.PYTHON || 'python3';
if (!process.env.PYTHON && process.platform === 'darwin' && spawnSync(python, ['--version']).error) {
    python = '/usr/bin/python3';
}
const result = spawnSync(python, ['-m', 'unittest', 'discover', '-s', 'tests'], {stdio: 'inherit'});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
