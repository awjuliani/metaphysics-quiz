// Same user journeys for the offline build and read-only live acceptance checks.
const assert = require('node:assert/strict');
const {forVersion} = require('../tests/roster');
const fs = require('node:fs');
const path = require('node:path');
const release = require('../release.json');
const liveSite = 'https://awjuliani.github.io/metaphysics-quiz/';
const dist = path.resolve('dist');
const { publicFiles } = require('./ai-publication');
const { tests } = require('../docs/review-2026/v1-baseline.json');
const fixture = tests.find((test) => test.case === 'two_way');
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

async function check(browser, width, live = false, version = release.version) {
    const roster = forVersion(version);
    const base = live ? liveSite : 'https://pages.invalid/metaphysics-quiz/';
    const page = await browser.newPage({
        viewport: { width, height: 850 },
        hasTouch: width < 600,
        colorScheme: width < 600 ? 'dark' : 'light',
        reducedMotion: 'reduce',
        serviceWorkers: 'block',
    });
    page.setDefaultTimeout(live ? 15000 : 5000);
    // Exercise the shipped cutoff with synthetic counters. CI never contacts Firestore.
    if (!live) await page.addInitScript(() => {
        if (!location.pathname.endsWith('/leaderboard.html')) return;
        window.firebase = {
            initializeApp() {},
            firestore: () => ({
                collection: name => ({
                    async get({ source }) {
                        if (name !== 'system_stats' || source !== 'server') throw new Error('Unexpected read');
                        return [{ id: 'deism', data: () => ({ name: 'Deism', count: 7 }) }];
                    },
                }),
            }),
        };
    });
    const failures = [];
    let comparisonUrl, correctionUrl;
    const links = new Set();
    const ids = new Map();
    page.on('pageerror', (error) => failures.push(error.message));
    await page.route('**/*', (route) => {
        const url = route.request().url();
        if (live && page.url() === base + 'leaderboard.html') {
            const {origin, pathname} = new URL(url);
            const sdk = origin === 'https://www.gstatic.com' && pathname.startsWith('/firebasejs/') &&
                route.request().method() === 'GET';
            const read = origin === 'https://firestore.googleapis.com' && pathname.endsWith('/Listen/channel');
            if (sdk || read) return route.continue();
        }
        const name = url.slice(base.length).split('?')[0] || 'index.html';
        if ((/\.(js|css)$/.test(name) || name === 'data/ai-v1.json') && new URL(url).search !== '?v=' + version) {
            failures.push('Unversioned release asset: ' + url);
        }
        const file = path.resolve(dist, name);
        if (
            !url.startsWith(base) ||
            route.request().method() !== 'GET' ||
            !file.startsWith(dist + path.sep) ||
            (!live && !fs.existsSync(file))
        ) {
            failures.push('Unexpected request: ' + url);
            return route.abort();
        }
        return live ? route.continue() : route.fulfill({ path: file });
    });
    for (const [name, selector] of Object.entries(pages)) {
        await page.goto(name === 'index.html' ? base : base + name);
        await page.waitForSelector(selector, { state: 'attached' });
        await page.waitForSelector('header .brand');
        if (name === 'index.html') {
            const shortcuts = await page.locator('main nav a').evaluateAll(nodes =>
                nodes.map(node => [node.textContent.trim(), node.href])
            );
            assert.deepEqual(shortcuts, [
                ['Browse systems', base + 'explore.html'],
                ['Explore the map', base + 'map.html'],
                ['How it works', base + 'improve.html'],
            ]);
            await page.click('#menu');
            const menu = await page.locator('#menu-links a').evaluateAll(nodes =>
                nodes.filter(node => node.origin === location.origin).map(node => node.href)
            );
            const expected = Object.keys(pages).filter(file => file !== name).map(file => base + file);
            expected.push(base + 'improve.html#scoring');
            assert.deepEqual(menu.sort(), expected.sort());
            await page.keyboard.press('Escape');
        }
        if (name === 'quiz.html') {
            await page.click('#skip-commitment-btn');
            for (const answer of Object.values(fixture.answers)) {
                await page.click('[data-value="' + answer + '"]');
                await page.click('#next-btn');
            }
            assert.equal(await page.textContent('#result-score'), '94% similarity');
            assert.equal(await page.locator('#result-choices button').count(), 2);
            comparisonUrl = await page.locator('#result-compare').evaluate(link => link.href);
            correctionUrl = await page.locator('#result-breakdown a[href*="dimension=ontology"]').evaluate(link => link.href);
            const share = new URL(await page.getAttribute('#share-twitter', 'href'));
            assert.equal(share.searchParams.get('url'), base);
        }
        if (name === 'compare.html') {
            await page.selectOption('#system1', { label: 'Deism' });
            await page.selectOption('#system2', { label: 'Classical Theism' });
            assert.match(await page.textContent('#comparison-distance'), /15 of 16/);
        }
        if (name === 'map.html') {
            await page.fill('#locate', 'Deism');
            await page.press('#locate', 'Enter');
            assert.equal(await page.locator('#map-detail li').count(), 3);
        }
        if (name === 'leaderboard.html') {
            assert.equal(await page.textContent('#total-count'), live ? '980' : '7');
            assert.equal(await page.textContent('#archive-date'), '2026-12-13');
            assert.equal(await page.locator('.system-chip').count(), 40);
            assert.deepEqual(await page.evaluate(() => window.countingPolicy), {
                historicalAsOf: '2026-12-13',
                submissionsEnabled: false,
            });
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
    const revised = await page.locator('#ai-method a[download]').evaluateAll(nodes => nodes.map(node => node.href));
    assert.deepEqual(revised, [base + 'data/ai-v1-revised.csv', base + 'data/ai-v1-revised.json']);
    for (const family of ['gpt', 'claude-opus']) {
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
    assert.deepEqual(downloads, [base + 'data/ai-v1-original.csv', base + 'data/ai-v1-original.json']);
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
    assert.deepEqual(failures, []);
    await page.close();
    console.log(`${width}px: ${ids.size} pages, ${links.size} unique local destinations, ${live ? "live read-only" : "offline"}`);
}

async function main() {
    const {chromium} = require('@playwright/test');
    // Check the deployed bytes, including every reviewed study and no private data.
    for (const [file, expected] of Object.entries(publicFiles())) {
        const actual = fs.readFileSync(path.join(dist, file), 'utf8');
        assert(actual === expected, 'Unexpected archive export: ' + file);
    }
    const browser = await chromium.launch({ channel: process.platform === 'darwin' ? 'chrome' : undefined });
    try {
        for (const width of [1280, 390]) await check(browser, width);
        if (process.argv.includes('--rehearse')) {
            require('node:child_process').execFileSync(process.execPath,
                ['scripts/run-python.js', 'scripts/restore-release.py'], {stdio: 'inherit'});
            const {rehearse} = require('./release/cache');
            await rehearse(browser);
            if (process.argv.includes('--webkit')) {
                const webkit = await require('@playwright/test').webkit.launch();
                try { await rehearse(webkit); } finally { await webkit.close(); }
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
