// Routing a request in Playwright disables its HTTP cache. Use a real loopback
// server for upgrade/rollback tests, restricted to the two static payloads.
const assert = require('node:assert/strict');
const {forVersion} = require('../../tests/roster');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {once} = require('node:events');
const {version, previous} = require('../../release.json');

async function returningVisitor(page, base, expected) {
    await page.goto(base + 'llm_results.html?view=families');
    await page.waitForSelector('.ai-across td a');
    assert.equal(await page.locator('.ai-across td a').count(), forVersion(expected).families ** 2);
    const report = await page.evaluate(() => performance.getEntriesByType('resource')
        .find(item => item.name.includes('/data/ai-v1.json'))?.name);
    assert.equal(report, base + 'data/ai-v1.json?v=' + expected);
    await page.goto(base + 'contribute.html?system=deism&dimension=ontology');
    await page.waitForSelector('#review-issue[href]');
    assert.ok((await page.textContent('#current-position')).endsWith(' · v' + expected));
}

async function rehearse(browser) {
    const prefix = '/metaphysics-quiz/';
    const types = {'.css':'text/css', '.js':'text/javascript', '.html':'text/html', '.json':'application/json', '.svg':'image/svg+xml'};
    const errors = [];
    let root;
    const server = http.createServer((req, res) => {
        const url = req.url.split('?')[0];
        const file = path.resolve(root, url.slice(prefix.length));
        const ext = path.extname(file);
        if (!url.startsWith(prefix) || !file.startsWith(root + path.sep) || !types[ext] ||
            !fs.statSync(file, {throwIfNoEntry:false})?.isFile()) return res.writeHead(404).end();
        res.setHeader('Content-Type', types[ext] + '; charset=utf-8');
        res.setHeader('Cache-Control', ext === '.html' ? 'no-store' : 'public, max-age=3600');
        res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:");
        res.end(fs.readFileSync(file));
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port + prefix;
    try {
        for (const width of [390, 1280]) {
            const page = await browser.newPage({viewport:{width, height:850}, hasTouch:width < 600});
            page.setDefaultTimeout(8000);
            page.on('pageerror', e => errors.push(e.message));
            try {
                for (const old of [true, false, true, false]) {
                    root = path.resolve(old ? 'release-artifacts/previous/site' : 'dist');
                    await returningVisitor(page, base, old ? previous.version : version);
                }
                assert.deepEqual(errors, []);
                console.log(browser.browserType().name(), width, 'cached upgrade, recovery and upgrade passed');
            } finally { await page.close(); }
        }
    } finally { server.close(); }
}

module.exports = {rehearse, returningVisitor};
