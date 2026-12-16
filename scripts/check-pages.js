// Same user journeys for the offline build and read-only live acceptance checks.
const assert = require('node:assert/strict');
const {forVersion} = require('../tests/roster');
const {checkBoard, checkSecondBoard, rehearsalBoard, checkCutover} = require('./release/board');
const fs = require('node:fs');
const path = require('node:path');
const release = require('../release.json');
const liveSite = 'https://awjuliani.github.io/metaphysics-quiz/';
const rehearsal = process.argv.includes('--rehearse');
const dist = path.resolve(rehearsal ? 'release-artifacts/rehearsal/site' : 'dist');
const { publicFiles } = require('./ai-publication');
const pages = {
    'index.html': '#start-btn',
    'quiz.html': '#skip-commitment-btn',
    'explore.html': '#deism',
    'dimensions.html': '#ontology',
    'compare.html': '#system1 option:nth-child(41)',
    'map.html': '.system-node',
    'improve.html': '#guide-ontology',
    'contribute.html': 'main a.primary-btn',
    'llm_results.html': '.ai-index-row',
    'leaderboard.html': '#rankings .system-chip',
};

async function check(browser, width, live = false, version = release.version, hosted = false) {
    const root = live || hosted ? liveSite : 'https://pages.invalid/metaphysics-quiz/';
    if (version.startsWith('2.')) {
        await checkEdition(browser, width, live, hosted, root, release.archive.version, true);
    }
    await checkEdition(browser, width, live, hosted, root, version, false);
}

async function checkEdition(browser, width, live, hosted, root, version, archived) {
    const second = version.startsWith('2.');
    const base = archived ? root + 'v1/' : root;
    const folder = archived ? path.join(dist, 'v1') : dist;
    const fixture = require('../tests/catalogue-v1.9-fixtures').twoWay;
    const exportBase = second ? 'data/ai-v2' : 'data/ai-v1.9';
    const roster = forVersion(version);
    const page = await browser.newPage({
        viewport: { width, height: 850 },
        hasTouch: width < 600,
        colorScheme: width < 600 ? 'dark' : 'light',
        reducedMotion: 'reduce',
        serviceWorkers: 'block',
    });
    page.setDefaultTimeout(live || hosted ? 15000 : 5000);
    const failures = [];
    const api = archived ? null : (second ? release : release.previous).communityApi;
    const boardURL = archived ? base + 'data/final-board.json' : api + '/leaderboard';
    let boardResponse;
    page.on('response', response => {
        if (response.url() === boardURL) boardResponse = response;
    });
    let comparisonUrl, correctionUrl;
    const links = new Set();
    const ids = new Map();
    page.on('pageerror', (error) => failures.push(error.message));
    await page.route('**/*', (route) => {
        const url = route.request().url();
        // No submission, retry or other API request is permitted from a release check.
        if (!archived && url === boardURL && page.url() === base + 'leaderboard.html' && route.request().method() === 'GET') {
            return live || hosted ? route.continue() : route.fulfill({
                json:second ? require('../leaderboard/preview').example() : rehearsalBoard(), headers:{'Access-Control-Allow-Origin':new URL(base).origin},
            });
        }
        const name = url.slice(base.length).split('?')[0] || 'index.html';
        if ((/\.(js|css)$/.test(name) || name.startsWith('data/v2/') || name === exportBase + '.json') && new URL(url).search !== '?v=' + version) {
            failures.push('Unversioned release asset: ' + url);
        }
        const file = path.resolve(folder, name);
        if (
            !url.startsWith(base) ||
            route.request().method() !== 'GET' ||
            !file.startsWith(folder + path.sep) ||
            (!live && !fs.existsSync(file))
        ) {
            failures.push('Unexpected request: ' + url);
            return route.abort();
        }
        return live ? route.continue() : route.fulfill({ path: file });
    });
    for (const [name, selector] of Object.entries(pages)) {
        await page.goto(name === 'index.html' ? base : base + name);
        const ready = second && name === 'leaderboard.html' ? '#community-results:not([hidden]), #empty-board:not([hidden])' : selector;
        await page.waitForSelector(ready, {state:'attached'});
        await page.waitForSelector('header .brand');
        const endpoint = page.locator('meta[name="community-api"]');
        const configured = api && (!second || ['quiz.html', 'leaderboard.html'].includes(name));
        assert.equal(await endpoint.count(), configured ? 1 : 0);
        if (configured) assert.equal(await endpoint.getAttribute('content'), api);
        if (archived) {
            assert.equal(await page.locator('.edition-notice a').evaluate(a => a.href), root + 'quiz.html');
            assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'noindex');
        }
        if (second) {
            assert.equal(await page.locator('footer a[href="v1/"]').count(), 1);
            assert.doesNotMatch(await page.innerText('body'), /local preview|simulated results|Second edition preview/i);
        }
        if (name === 'index.html') {
            const shortcuts = await page.locator('main nav a').evaluateAll(nodes =>
                nodes.map(node => [node.textContent.trim(), node.href])
            );
            assert.deepEqual(shortcuts, [
                [second ? 'Browse catalog' : 'Browse systems', base + 'explore.html'],
                ['Explore the map', base + 'map.html'],
                ['How it works', base + 'improve.html'],
            ]);
            await page.click('#menu');
            const menu = await page.locator('#menu-links a').evaluateAll(nodes =>
                nodes.filter(node => node.origin === location.origin).map(node => node.href)
            );
            const expected = Object.keys(pages).filter(file => file !== name).map(file => base + file);
            if (!second) expected.push(base + 'improve.html#scoring');
            assert.deepEqual(menu.sort(), expected.sort());
            await page.keyboard.press('Escape');
        }
        if (name === 'quiz.html') {
            if (api) {
                const participation = page.locator('#participation input');
                assert.ok(await participation.isChecked());
                await participation.uncheck();
            }
            if (archived) assert.equal(await page.isVisible('#participation'), false);
            await page.click('#skip-commitment-btn');
            const answers = second ? require('../data/v2/systems.json').find(s => s.id === 'spinozism').profile : fixture.answers;
            const questions = second ? require('../data/v2/dimensions.json') : require('../data/dimensions.json');
            for (const {id} of questions) {
                const answer = answers[id];
                await page.click('[data-value="' + answer + '"]');
                await page.click('#next-btn');
            }
            await page.waitForSelector('#result-score');
            assert.equal(await page.textContent('#result-score'), second ? '100% similarity' : '94% similarity');
            if (api) assert.match(await page.textContent('#contribution-status'), /stays on this device/);
            if (second) {
                assert.equal(await page.textContent('#result-name'), 'Spinozism');
                assert.equal(await page.locator('#result-breakdown .reason').count(), 11);
            } else {
                assert.equal(await page.locator('#result-choices button').count(), 2);
                comparisonUrl = await page.locator('#result-compare').evaluate(link => link.href);
                correctionUrl = await page.locator('#result-breakdown a[href*="dimension=ontology"]').evaluate(link => link.href);
            }
            const share = new URL(await page.getAttribute('#share-twitter', 'href'));
            assert.equal(share.searchParams.get('url'), base);
        }
        if (name === 'compare.html') {
            await page.selectOption('#system1', { label: 'Deism' });
            await page.selectOption('#system2', { label: second ? 'Thomism' : 'Classical Theism' });
            assert.match(await page.textContent('#comparison-distance'), second ? /3⅓ of 24/ : /14 of 16/);
        }
        if (name === 'map.html') {
            await page.fill('#locate', 'Deism');
            await page.press('#locate', 'Enter');
            if (second) {
                await page.waitForSelector('#map-summary');
                assert.equal(await page.locator('.system-node').count(), 44);
            } else assert.equal(await page.locator('#map-detail li').count(), 4);
        }
        if (name === 'leaderboard.html') {
            assert.ok(boardResponse?.ok(), 'Community data unavailable');
            const board = await boardResponse.json();
            if (second) {
                await checkSecondBoard(page, board);
            } else {
                assert.ok(Number.isSafeInteger(board.catalogueTotals?.['v1.9-40']));
                if (archived) {
                    const frozen = JSON.parse(fs.readFileSync(path.join(folder, 'data/final-board.json')));
                    assert.deepEqual(board, frozen);
                }
                await checkBoard(page, board);
            }
        }
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, name);
        ids.set(name, new Set(await page.locator('[id]').evaluateAll((nodes) => nodes.map((node) => node.id))));
        const urls = await page.locator('a[href]:not([download])').evaluateAll((nodes) => nodes.map((node) => node.href));
        for (const url of urls) {
            if (new URL(url).origin === new URL(base).origin) links.add(url);
        }
    }
    for (const href of links) {
        const { pathname, hash } = new URL(href);
        const name = pathname.slice(new URL(base).pathname.length) || 'index.html';
        if (archived && href === root + 'quiz.html') continue;
        if (second && ['v1/', 'v1/leaderboard.html', 'v1/llm_results.html'].includes(name)) continue;
        assert(href.startsWith(base) && ids.has(name), 'Missing page: ' + href);
        if (hash) assert(ids.get(name).has(decodeURIComponent(hash.slice(1))), 'Missing anchor: ' + href);
    }
    const archive = base + 'llm_results.html';
    await page.goto(archive);
    await page.waitForSelector('.ai-index-row');
    assert.equal(await page.locator('.ai-index-row').count(), roster.models);
    await page.click('[data-view=families]');
    await page.waitForSelector('.ai-across td a');
    assert.equal(await page.locator('.ai-across td a').count(), roster.families ** 2);
    await page.click('[data-view=method]');
    await page.waitForSelector('#ai-method');
    if (second) {
        const downloads = await page.locator('#ai-method a[download]').evaluateAll(nodes => nodes.map(node => node.href));
        assert.deepEqual(downloads, ['csv','json'].map(ext => base + exportBase + '.' + ext + '?v=' + version));
        await page.goto(archive + '?view=history&family=claude-opus');
        await page.waitForSelector('.ai-heatmap td a');
        assert.equal(await page.locator('.ai-heatmap td a').count(), 49);
        await page.goto(base + 'explore.html#zero-ontology');
        await page.waitForSelector('#archive-notice a');
        assert.equal(await page.locator('#archive-notice a').evaluate(a => a.href), base + 'v1/explore.html#zero-ontology');
        await page.goto(base + 'contribute.html?system=deism&dimension=ontology');
        await page.waitForSelector('#review-issue[href]');
        assert.ok((await page.textContent('#current-position')).includes(' · v' + version));
    } else {
        const revised = await page.locator('#ai-method a[download]').evaluateAll(nodes => nodes.map(node => node.href));
        assert.deepEqual(revised, [base + exportBase + '-revised.csv', base + exportBase + '-revised.json']);
        for (const family of Object.keys(roster.histories)) {
            await page.goto(archive + '?view=history&family=' + family);
            await page.waitForSelector('.ai-heatmap td a');
            assert.equal(await page.locator('.ai-heatmap td a').count(), roster.histories[family].length ** 2);
        }
        await page.goto(archive + '?model=claude-opus-4.6');
        await page.waitForSelector('.ai-quote blockquote');
        assert.equal(await page.locator('.ai-tile').count(), 8);
        await page.click('[data-view=compare]');
        await page.waitForSelector('.ai-selectors');
        assert.equal(await page.locator('.ai-comparison-axis').count(), 8);
        await page.click('[data-view=history]');
        await page.waitForSelector('.ai-history');
        await page.click('[data-view=method]');
        await page.waitForSelector('#ai-method');
        const downloads = await page.locator('#ai-method a[download]').evaluateAll(nodes => nodes.map(node => node.href));
        assert.deepEqual(downloads, [base + exportBase + '-original.csv', base + exportBase + '-original.json']);
        await page.goto(comparisonUrl);
        await page.waitForSelector('.comparison-row[open]');
        assert.equal(await page.locator('.comparison-row[open]').count(), 2);
        assert.equal(await page.isChecked('#differences-only'), true);
        assert.equal(await page.innerText('.similarity-score'), '88% Similar');
        await page.goto(correctionUrl);
        await page.waitForSelector('#review-issue[href]');
        assert.equal(await page.textContent('#current-position'), 'Deism · Ontology · Dualism · v' + version);
        await page.goto(base + 'explore.html#ash%27arism-occasionalism');
        await page.waitForURL(base + 'explore.html#asharism-occasionalism');
    }
    assert.deepEqual(failures, []);
    await page.close();
    const mode = live ? 'live read-only' : hosted ? 'local build with hosted leaderboard read' : 'offline';
    console.log(`${version} ${width}px: ${ids.size} pages, ${links.size} unique local destinations, ${mode}`);
}

async function main() {
    const hosted = process.argv.includes('--hosted-leaderboard');
    const cutover = process.argv.includes('--cutover');
    if (rehearsal && (hosted || cutover)) throw Error('Rehearsal must remain offline');
    if (cutover && !hosted) throw Error('Cutover requires explicit --hosted-leaderboard');
    const {chromium} = require('@playwright/test');
    // Check the deployed bytes, including every reviewed study and no private data.
    for (const [file, expected] of Object.entries(publicFiles())) {
        const actual = fs.readFileSync(path.join(dist, 'v1', file), 'utf8');
        assert(actual === expected, 'Unexpected archive export: ' + file);
    }
    const browser = await chromium.launch({ channel: process.platform === 'darwin' ? 'chrome' : undefined });
    try {
        for (const width of [1280, 390]) await check(browser, width, false, release.version, hosted);
        if (cutover) {
            const frozen = fs.readFileSync(path.join(dist, 'v1/data/final-board.json'));
            console.log('Verified cutover totals', await checkCutover(frozen, release.archive.snapshotSha256));
        }
        if (process.argv.includes('--rehearse')) {
            require('node:child_process').execFileSync(process.execPath,
                ['scripts/run-python.js', 'scripts/restore-release.py'], {stdio: 'inherit'});
            const {rehearse} = require('./release/cache');
            await rehearse(browser, dist);
            if (process.argv.includes('--webkit')) {
                const webkit = await require('@playwright/test').webkit.launch();
                try { await rehearse(webkit, dist); } finally { await webkit.close(); }
            }
        }
    } finally {
        await browser.close();
    }
}

module.exports = {check, liveSite};
if (require.main === module) main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
