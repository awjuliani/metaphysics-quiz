// Routing a request in Playwright disables its HTTP cache. Use a real loopback
// server for the two static payloads and one local read-only fixture.
const assert = require('node:assert/strict');
const {forVersion} = require('../../tests/roster');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {once} = require('node:events');
const {version, previous, communityApi} = require('../../release.json');
const {checkBoard, checkSecondBoard, rehearsalBoard} = require('./board');

async function returningVisitor(page, base, expected) {
    await page.goto(base + 'llm_results.html?view=families');
    await page.waitForSelector('.ai-across td a');
    assert.equal(await page.locator('.ai-across td a').count(), forVersion(expected).families ** 2);
    const report = await page.evaluate(() => performance.getEntriesByType('resource')
        .find(item => item.name.includes('/data/ai-v'))?.name);
    assert.equal(report, base + (expected.startsWith('2.') ? 'data/ai-v2.json' : 'data/ai-v1.9.json') + '?v=' + expected);
    await page.goto(base + 'contribute.html?system=deism&dimension=ontology');
    await page.waitForSelector('#review-issue[href]');
    assert.ok((await page.textContent('#current-position')).includes(' · v' + expected));
}

async function rehearse(browser, dist) {
    const prefix = '/metaphysics-quiz/';
    const types = {'.css':'text/css', '.js':'text/javascript', '.html':'text/html', '.json':'application/json', '.svg':'image/svg+xml'};
    const errors = [];
    const board = rehearsalBoard();
    const second = require('../../leaderboard/second');
    const empty = second.project(second.empty());
    let root;
    const server = http.createServer((req, res) => {
        const url = req.url.split('?')[0];
        if (req.method !== 'GET') {
            errors.push('Unexpected ' + req.method + ' ' + url);
            return res.writeHead(405).end();
        }
        if (url === '/v1/leaderboard' || url === '/v2/leaderboard') {
            return res.writeHead(200, {'Content-Type':'application/json','Cache-Control':'no-store'})
                .end(JSON.stringify(url === '/v1/leaderboard' ? board : empty));
        }
        const file = path.resolve(root, url.slice(prefix.length));
        const ext = path.extname(file);
        if (!url.startsWith(prefix) || !file.startsWith(root + path.sep) || !types[ext] ||
            !fs.statSync(file, {throwIfNoEntry:false})?.isFile()) return res.writeHead(404).end();
        res.setHeader('Content-Type', types[ext] + '; charset=utf-8');
        res.setHeader('Cache-Control', ext === '.html' ? 'no-store' : 'public, max-age=3600');
        res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:");
        if (ext === '.html') {
            return res.end(fs.readFileSync(file,'utf8').replace('content="' + communityApi + '"', 'content="/v2"')
                .replace('content="' + previous.communityApi + '"', 'content="/v1"'));
        }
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
                for (const [step,old] of [true, false, true, false].entries()) {
                    root = path.resolve(old ? 'release-artifacts/previous/site' : dist);
                    const expected = old ? previous.version : version;
                    await returningVisitor(page, base, expected);
                    await page.goto(base + 'leaderboard.html');
                    if (old) await checkBoard(page, board);
                    else await checkSecondBoard(page, empty);
                    await page.goto(base + 'quiz.html');
                    await page.waitForSelector('#skip-commitment-btn');
                    const toggle = page.locator('#participation input');
                    await toggle.waitFor();
                    if (step === 0) {
                        assert.ok(await toggle.isChecked());
                        await toggle.uncheck();
                    } else {
                        assert.equal(await toggle.isChecked(), false, 'Opt-out lost across rollback');
                    }
                    await page.goto(base + 'compare.html?a=deism&b=classical-theism');
                    await page.waitForSelector('#comparison-distance');
                    assert.match(await page.textContent('#comparison-distance'), old ? /14 of 16/ : /3⅓ of 24/);
                }
                assert.deepEqual(errors, []);
                console.log(browser.browserType().name(), width, 'cached upgrade, recovery and upgrade passed');
            } finally { await page.close(); }
        }
    } finally { server.close(); }
}

module.exports = {rehearse, returningVisitor};
