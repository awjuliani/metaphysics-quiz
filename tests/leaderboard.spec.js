const { test, expect, fixtures, finishQuiz, twoWay } = require('./browser');
const Catalogue = require('../js/catalogue');
const {counts} = require('../data/first-matches-v1.json');
const archive = '**/data/first-matches-v1.json';

test('verified first matches render all systems, competition ranks, ties and links locally',
    {tag:'@smoke'}, async ({page, baseURL}) => {
        const requests = [];
        page.on('request', request => requests.push([request.method(), request.url()]));
        await page.goto('/leaderboard.html');
        await expect(page.locator('#total-count')).toHaveText('980');
        await expect(page.locator('#archive-date')).toHaveText('2026-12-13');
        await expect(page.locator('.history-note')).toContainText('first system alphabetically');
        await expect(page.locator('.system-chip')).toHaveCount(40);
        const rows = await page.locator('.rank-group').evaluateAll(groups => groups.map(row => ({
            rank: Number(row.querySelector('.rank-number').textContent),
            count: Number(row.querySelector('.match-count').textContent),
            percent: row.querySelector('.match-percent').textContent,
            systems: [...row.querySelectorAll('.system-chip')].map(link => [link.textContent, link.getAttribute('href')]),
        })));
        const values = Object.values(counts);
        const expected = [...new Set(values)].sort((a,b) => b-a).map(count => ({
            rank: 1 + values.filter(value => value > count).length,
            count,
            percent: (100 * count / 980).toFixed(1) + '%',
            systems: Object.keys(counts).filter(id => counts[id] === count)
                .map(id => [Catalogue.resolve(id), 'explore.html#' + id])
                .sort(([a],[b]) => a.localeCompare(b, 'en')),
        }));
        expect(rows).toEqual(expected);
        for (const [method, url] of requests) {
            expect(method).toBe('GET');
            expect(new URL(url).origin).toBe(baseURL);
            expect(url).not.toMatch(/firebase|counting\.js|firestore/);
        }
        expect(requests.filter(([,url]) => url.endsWith('first-matches-v1.json'))).toHaveLength(1);
    });

for (const [problem, body] of Object.entries({
    missing: null,
    malformed: '{',
    empty: JSON.stringify({asOf:'2026-12-13', counts:{}}),
    'wrong cutoff': JSON.stringify({asOf:'2025-02-30', counts}),
    'unknown system': JSON.stringify({asOf:'2026-12-13', counts:{...counts, unknown:0}}),
    'fractional count': JSON.stringify({asOf:'2026-12-13', counts:{...counts, deism:0.5}}),
    'changed counts with the same total': JSON.stringify({asOf:'2026-12-13',
        counts:{...counts, deism:counts.deism + 1, stoicism:counts.stoicism - 1}}, null, 2) + '\n',
})) {
    test('the archive fails closed for ' + problem, async ({page}) => {
        await page.route(archive, route => body === null ? route.abort() :
            route.fulfill({contentType:'application/json', body}), {times:1});
        await page.goto('/leaderboard.html');
        await expect(page.locator('#loading')).toContainText('unavailable');
        await expect(page.locator('#rankings')).toBeEmpty();
        await expect(page.locator('#total-banner')).toBeHidden();
        if (body === null) {
            await page.getByRole('button', {name:'Retry'}).click();
            await expect(page.locator('#total-count')).toHaveText('980');
        }
    });
}

test('a stalled archive request cannot leave the reader waiting indefinitely', async ({page}) => {
    await page.clock.install();
    let resume;
    const stalled = new Promise(resolve => { resume = resolve; });
    await page.route(archive, async route => {
        await stalled;
        await route.continue();
    });
    const request = page.waitForRequest(archive);
    await page.goto('/leaderboard.html');
    await request;
    await page.clock.fastForward(6100);
    resume();
    await expect(page.locator('#loading')).toContainText('unavailable');
    await expect(page.locator('#total-banner')).toBeHidden();
    await expect(page.locator('#rankings')).toBeEmpty();
});

test('quiz, systems, comparison and map never request the archive or submit results', async ({page}) => {
    const requests = [];
    page.on('request', request => {
        if (request.method() !== 'GET' || /stats\.js|counting\.js|firebase|firestore|first-matches/.test(request.url())) requests.push(request.url());
    });
    await page.addInitScript(() => {
        window.countingPolicy = {submissionsEnabled:true};
        window.offerJointSubmission = () => { window.offered = true; };
    });
    await finishQuiz(page, twoWay, 'Classical Theism');
    await page.getByRole('button', {name:'Furthest'}).click();
    expect(await page.evaluate(() => window.offered)).toBeUndefined();
    expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('metaphysics_recorded_')))).toEqual([]);
    await expect(page.locator('#result-popularity')).toHaveCount(0);
    await page.goto('/explore.html#deism');
    await expect(page.locator('.system-card')).toHaveCount(40);
    await expect(page.locator('#sort-popular, .popularity-badge')).toHaveCount(0);
    await expect(page.locator('#deism h2')).toHaveText('Deism');
    await page.goto('/compare.html');
    await page.locator('#system1').selectOption({ label: 'Deism' });
    await page.locator('#system2').selectOption({ label: 'Classical Theism' });
    await expect(page.locator('.similarity-score')).toHaveText('94% Similar');
    await expect(page.locator('.popularity-badge')).toHaveCount(0);
    await page.goto('/map.html');
    await expect(page.locator('.system-node')).toHaveCount(40);
    await expect(page.locator('#view-toggle')).toHaveCount(0);
    expect(requests).toEqual([]);
});

test('a missing snapshot cannot block other pages, even with storage denied', async ({page}) => {
    await page.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', {get() { throw new Error('storage unavailable'); }});
    });
    await page.route(archive, route => route.abort());
    await page.goto('/leaderboard.html');
    await expect(page.locator('#loading')).toContainText('unavailable');
    await page.setViewportSize({width: 390, height: 844});
    await finishQuiz(page, fixtures[0]);
    await expect(page.locator('#result-score')).toHaveText('100% similarity');
    await page.goto('/explore.html');
    await expect(page.locator('.system-card')).toHaveCount(40);
    await page.goto('/map.html');
    await expect(page.locator('.system-node')).toHaveCount(40);
    await page.goto('/compare.html');
    await page.locator('#system1').selectOption({ label: 'Deism' });
    await page.locator('#system2').selectOption({ label: 'Classical Theism' });
    await expect(page.locator('.similarity-score')).toHaveText('94% Similar');
});
