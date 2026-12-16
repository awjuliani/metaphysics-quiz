'use strict';

const fs = require('node:fs');
const {createHash} = require('node:crypto');
const {setTimeout: delay} = require('node:timers/promises');
const {check, liveSite} = require('../check-pages');
const {returningVisitor} = require('./cache');

async function verifyFiles(manifest, version, attempts = 8, get = fetch) {
    const files = manifest.file_sha256;
    const archive = require('../../release.json').archive.version;
    const requests = [['', files['index.html']]];
    if (files['v1/index.html']) requests.push(['v1/', files['v1/index.html']]);
    const reports = new Set(['data/ai-v2.json', 'data/ai-v2.csv', 'v1/data/ai-v1.9.json',
        files['data/ai-v1.9.json'] ? 'data/ai-v1.9.json' : 'data/ai-v1.json']);
    for (const [name, hash] of Object.entries(files)) {
        const suffix = '?v=' + (name.startsWith('v1/') ? archive : version);
        const asset = /\.(css|js)$/.test(name);
        if (!asset) requests.push([name, hash]);
        if (asset || reports.has(name) || name.startsWith('data/v2/')) requests.push([name + suffix, hash]);
    }
    let pending = [...requests];
    for (let attempt = 1; attempt <= attempts; attempt++) {
        const failures = [];
        async function worker() {
            while (pending.length) {
                const [name, expected] = pending.shift();
                try {
                    const res = await get(liveSite + name, {
                        redirect:'error', headers:{'Cache-Control':'no-cache'}, signal:AbortSignal.timeout(12000),
                    });
                    if (!res.ok) throw new Error('HTTP ' + res.status);
                    const actual = createHash('sha256').update(new Uint8Array(await res.arrayBuffer())).digest('hex');
                    if (actual !== expected) throw new Error('checksum mismatch');
                } catch (error) {
                    failures.push([name, expected, error.message]);
                }
            }
        }
        await Promise.all(Array.from({length:4}, worker));
        if (!failures.length) return {requests:requests.length, attempts:attempt};
        const detail = failures.map(([name,,reason]) => (name || '/') + ' ' + reason).join(', ');
        if (attempt === attempts) throw new Error('Live verification failed: ' + detail);
        console.log('Waiting for Pages propagation:', detail);
        pending = failures;
        await delay(5000);
    }
}

// Keep cache-enabled tabs open across dispatch. The separate fresh sessions
// allow site GETs and the configured public leaderboard read only.
async function openSessions() {
    const {chromium} = require('@playwright/test');
    const browser = await chromium.launch({channel: process.platform === 'darwin' ? 'chrome' : undefined});
    const widths = [390, 1280];
    const tabs = [];
    try {
        for (const width of widths) {
            const page = await browser.newPage({viewport:{width, height:850}, hasTouch:width < 600, serviceWorkers:'block'});
            page.setDefaultTimeout(15000);
            await page.goto(liveSite + 'llm_results.html');
            await page.waitForSelector('.ai-index-row');
            tabs.push(page);
        }
        return {
            close: () => browser.close(),
            async verify(manifest, version) {
                const files = await verifyFiles(manifest, version);
                await Promise.all(tabs.map(page => returningVisitor(page, liveSite, version)));
                await Promise.all(widths.map(width => check(browser, width, true, version)));
                return {files, fresh:widths, returning:widths};
            },
        };
    } catch (error) {
        await browser.close();
        throw error;
    }
}

module.exports = {verifyFiles, openSessions};

// Read-only verification is also useful after manual recovery.
if (require.main === module) {
    (async () => {
        const config = require('../../release.json');
        const target = process.argv[2];
        const old = target === 'previous';
        if (!old && target !== 'candidate') throw new Error('Select previous or candidate');
        const revision = old ? config.previous.revision :
            require('node:child_process').execFileSync('git', ['rev-parse', 'HEAD'], {encoding:'utf8'}).trim();
        const dir = 'release-artifacts/' + (old ? 'previous' : revision.slice(0, 12));
        const manifest = JSON.parse(fs.readFileSync(dir + '/manifest.json'));
        if (manifest.revision !== revision) throw new Error('Incorrect manifest revision');
        const sessions = await openSessions();
        try {
            console.log(await sessions.verify(manifest, old ? config.previous.version : config.version));
        } finally { await sessions.close(); }
    })().catch(error => {
        console.error(error.message);
        process.exitCode = 1;
    });
}
