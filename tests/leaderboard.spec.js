const { test, expect, fixtures, finishQuiz, twoWay } = require('./browser');

async function mockPolicy(page, historicalAsOf, submissionsEnabled = false) {
    await page.route(url => url.pathname === '/js/counting.js', route => route.fulfill({
        contentType: 'application/javascript',
        body: `window.countingPolicy = ${JSON.stringify({ historicalAsOf, submissionsEnabled })};`
    }));
}

async function mockStats(page, mode, rows = [], date = '2025-10-15') {
    await mockPolicy(page, date);
    await page.addInitScript(({mode, rows}) => {
        window.firebaseConfig = { apiKey: 'test-only' };
        window.reads = [];
        const snapshot = { forEach: fn => rows.forEach(([id, name, count]) =>
            fn({ id, data: () => ({ name, count }) })) };
        const db = {
            collection: collection => ({
                get: async ({source}) => {
                    window.reads.push({collection, source});
                    if (mode === 'failed') throw new Error('offline');
                    if (mode === 'waiting') await new Promise(resolve => { window.releaseStats = resolve; });
                    return snapshot;
                }
            })
        };
        window.firebase = { initializeApp() {}, firestore: () => db };
    }, {mode, rows});
}

for (const enabled of [false, true]) {
    test(`submission switch ${enabled} is independent of the read-only archive`, async ({page}) => {
        if (enabled) await mockPolicy(page, null, true);
        await page.addInitScript(() => {
            window.offers = [];
            window.offerJointSubmission = ids => window.offers.push(ids);
        });
        await finishQuiz(page, twoWay, 'Classical Theism');
        await page.getByRole('button', {name:'Furthest'}).click();
        expect(await page.evaluate(() => window.offers)).toEqual(enabled ? [['deism','subjective-idealism']] : []);
        expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('metaphysics_recorded_')))).toEqual([]);
    });
}

for (const date of [null, '2025-02-30']) {
    test(`no archive read with unverified cutoff ${date}`, async ({page}) => {
        await mockStats(page, 'ok', [['deism','Deism',4]], date);
        await page.goto('/leaderboard.html');
        await expect(page.locator('#loading')).toContainText('unavailable');
        expect(await page.evaluate(() => window.reads)).toEqual([]);
        await expect(page.locator('#total-banner')).toBeHidden();
    });
}

test('only known names, unique matching IDs and integer counts enter rankings', {tag:'@smoke'}, async ({page}) => {
    await mockStats(page, 'ok', [
        ['deism','Deism',4], ['deism','Deism',99], ['bogus','Deism',100],
        ['stoicism','<strong>unexpected</strong>',42], ['animism','Animism',-3],
        ['platonism','Platonism','12'], ['taoism','Taoism',0.5], ['gnosticism','Stoicism',21]
    ]);
    await page.goto('/leaderboard.html');
    await expect(page.locator('#total-count')).toHaveText('4');
    await expect(page.locator('#archive-date')).toHaveText('2025-10-15');
    await expect(page.locator('.history-note')).toContainText('first system alphabetically');
    expect(await page.evaluate(() => window.reads)).toEqual([{collection:'system_stats', source:'server'}]);
    await expect(page.locator('.system-chip')).toHaveCount(40);
    await expect(page.locator('.system-chip').first()).toHaveAttribute('href', 'explore.html#deism');
    await expect(page.locator('#rankings')).not.toContainText('unexpected');
});

test('a genuine empty snapshot shows all systems with zero matches', async ({page}) => {
    await mockStats(page, 'ok');
    await page.goto('/leaderboard.html');
    await expect(page.locator('#rankings')).toContainText('No first matches');
    await expect(page.locator('.match-percent')).toHaveText('0.0%');
    await expect(page.locator('.system-chip')).toHaveCount(40);
    await expect(page.locator('#total-count')).toHaveText('0');
});

for (const mode of ['failed', 'missing', 'malformed']) {
    test(`leaderboard distinguishes ${mode} from empty`, async ({page}) => {
        if (mode !== 'missing') await mockStats(page, mode, [['unknown','Unknown',12]]);
        await page.goto('/leaderboard.html');
        await expect(page.locator('#loading')).toContainText('unavailable');
        await expect(page.locator('#rankings')).toBeEmpty();
        await expect(page.locator('#total-banner')).toBeHidden();
    });
}

test('only the leaderboard loads the historical counter client', async ({page}) => {
    const requests = [];
    page.on('request', request => {
        if (/stats\.js|firebase|firestore/.test(request.url())) requests.push(request.url());
    });
    await finishQuiz(page, twoWay);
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

test('blocked Firebase SDK cannot block the core flows, even with storage denied', async ({page}) => {
    await page.addInitScript(() => {
        window.firebaseConfig = {apiKey: 'test-only'};
        Object.defineProperty(window, 'localStorage', {get() { throw new Error('storage unavailable'); }});
    });
    await mockPolicy(page, '2025-10-15');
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

test('late or never-settling stats cannot replace the unavailable state', async ({page}) => {
    await mockStats(page, 'waiting');
    await page.clock.install();
    await page.goto('/leaderboard.html');
    await page.waitForFunction(() => !!window.releaseStats);
    await page.clock.fastForward(6100);
    await expect(page.locator('#loading')).toContainText('unavailable');
    await page.evaluate(() => window.releaseStats());
    await expect(page.locator('#total-banner')).toBeHidden();
    await expect(page.locator('#rankings')).toBeEmpty();
});
