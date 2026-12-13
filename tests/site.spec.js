const { test, expect } = require('@playwright/test');
const { tests: fixtures } = require('../docs/review-2026/v1-baseline.json');
const dimensions = require('../data/dimensions.json');

test.beforeEach(async ({ page, baseURL }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === baseURL) return route.continue();
        if (url.href === 'https://d3js.org/d3.v7.min.js') {
            return route.fulfill({ path: 'node_modules/d3/dist/d3.min.js', contentType: 'text/javascript' });
        }
        return route.abort();
    });
    page.on('close', () => expect(errors).toEqual([]));
});

async function mockStats(page, mode, rows = []) {
    await page.addInitScript(({mode, rows}) => {
        window.firebaseConfig = { apiKey: 'test-only' };
        window.writes = [];
        const snapshot = { forEach: fn => rows.forEach(([id, name, count]) =>
            fn({ id, data: () => ({ name, count }) })) };
        const db = {
            collection: () => ({
                get: async () => {
                    if (mode === 'failed') throw new Error('offline');
                    if (mode === 'waiting') await new Promise(resolve => { window.releaseStats = resolve; });
                    return snapshot;
                },
                doc: id => id
            }),
            runTransaction: async fn => {
                if (mode === 'failed') throw new Error('write failed');
                await fn({ get: async () => ({exists: false}), set: id => window.writes.push(id) });
            }
        };
        window.firebase = { initializeApp() {}, firestore: () => db };
    }, {mode, rows});
}

async function finishQuiz(page, fixture) {
    await page.goto('/quiz.html');
    await page.locator('#skip-commitment-btn').click();
    for (const dim of dimensions) {
        await page.locator(`[data-value="${fixture.answers[dim.id]}"]`).click();
        await page.locator('#next-btn').click();
    }
}

test('results appear before stats, and late stats follow the selected view', async ({page}) => {
    await mockStats(page, 'waiting', [['deism','Deism',3], ['subjective-idealism','Subjective Idealism',7]]);
    await finishQuiz(page, fixtures.find(f => f.case === 'two_way'));
    await expect(page.locator('#result-score')).toHaveText('Match: 94%');
    const first = await page.locator('#result-name').innerText();
    await page.locator('#show-runner-up-btn').click();
    const second = await page.locator('#result-name').innerText();
    expect([first, second].sort()).toEqual(['Deism', 'Subjective Idealism']);
    await page.evaluate(() => window.releaseStats());
    await expect(page.locator('#result-name')).toHaveText(second);
    await expect(page.locator('#result-popularity')).toContainText(second === 'Deism' ? '30.0%' : '70.0%');
    expect(await page.evaluate(() => window.writes.length)).toBe(1);
});

test('failed writes leave no success flag or false zero', async ({page}) => {
    await mockStats(page, 'failed');
    await finishQuiz(page, fixtures[0]);
    await expect(page.locator('#result-score')).toHaveText('Match: 100%');
    await expect(page.locator('#result-popularity')).toBeEmpty();
    expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('metaphysics_recorded_')))).toEqual([]);
});

test('only known names, unique matching IDs and integer counts enter rankings', async ({page}) => {
    await mockStats(page, 'ok', [
        ['deism','Deism',4], ['deism','Deism',99], ['bogus','Deism',100],
        ['stoicism','<strong>unexpected</strong>',42], ['animism','Animism',-3],
        ['platonism','Platonism','12'], ['taoism','Taoism',0.5], ['gnosticism','Stoicism',21]
    ]);
    await page.goto('/leaderboard.html');
    await expect(page.locator('#total-count')).toHaveText('4');
    await expect(page.locator('.system-chip')).toHaveCount(40);
    await expect(page.locator('.system-chip').first()).toHaveAttribute('href', 'explore.html#deism');
    await expect(page.locator('#rankings')).not.toContainText('unexpected');
});

test('a genuine empty snapshot shows all systems with zero matches', async ({page}) => {
    await mockStats(page, 'ok');
    await page.goto('/leaderboard.html');
    await expect(page.locator('#rankings')).toContainText('No quiz results yet');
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

test('slow stats do not block browsing, comparing or the map', async ({page}) => {
    await mockStats(page, 'waiting', [['deism','Deism',3]]);
    await page.goto('/explore.html');
    await expect(page.locator('.system-card')).toHaveCount(40);
    await expect(page.locator('#sort-popular')).toBeDisabled();
    await page.evaluate(() => window.releaseStats());
    await expect(page.locator('#sort-popular')).toBeEnabled();
    await page.goto('/compare.html');
    await page.locator('#system1').selectOption({ label: 'Deism' });
    await page.locator('#system2').selectOption({ label: 'Classical Theism' });
    await expect(page.locator('.similarity-score')).toHaveText('94% Similar');
    await page.evaluate(() => window.releaseStats());
    await expect(page.locator('#detail-card-1 .popularity-badge')).toBeVisible();
    await page.goto('/map.html');
    await expect(page.locator('.system-node')).toHaveCount(40);
    await expect(page.locator('#view-toggle')).toBeDisabled();
    await page.evaluate(() => window.releaseStats());
    await expect(page.locator('#view-toggle')).toBeEnabled();
});

test('retry recovers from invalid catalogue data', async ({page}) => {
    await page.route('**/data/systems.json', route => route.fulfill({json: []}), {times: 1});
    await page.goto('/quiz.html');
    await page.getByRole('button', {name:'Retry'}).click();
    await expect(page.locator('#skip-commitment-btn')).toBeVisible();
});

test('model text is literal, with destinations limited to catalogued systems', async ({page}) => {
    const raw = '<b>model text</b>';
    const data = structuredClone(require('../data/batch_results.json'));
    data[0].run_details.find(r => r.stated_commitment === data[0].stated_commitment).stated_explanation = raw;
    data[0].per_system_runs[raw] = Array(20).fill(100);
    data[1].model = raw;
    data[1].stated_commitment = raw;
    await page.route('**/batch_results.json', route => route.fulfill({json:data}));
    await page.goto('/llm_results.html');
    await expect(page.locator('.llm-card')).toHaveCount(8);
    await expect(page.locator('#llm-container b')).toHaveCount(0);
    await expect(page.locator('.sc-explanation').filter({hasText:raw})).toHaveCount(1);
    await expect(page.locator('.model-link')).toHaveCount(7);
    await expect(page.locator('.system-link').filter({ hasText:raw })).toHaveCount(0);
});

test('static entry points load with no Firebase configuration', async ({page}) => {
    for (const path of ['index', 'improve', 'dimensions']) {
        await page.goto('/' + path + '.html');
        if (path === 'dimensions') await expect(page.locator('.position-card')).toHaveCount(32);
        else await expect(page.locator('.dimension-count').first()).toHaveText('8');
    }
});

test('blocked Firebase SDK cannot block the core flows, even with storage denied', async ({page}) => {
    await page.addInitScript(() => {
        window.firebaseConfig = {apiKey: 'test-only'};
        Object.defineProperty(window, 'localStorage', {get() { throw new Error('storage unavailable'); }});
    });
    await page.setViewportSize({width: 390, height: 844});
    await finishQuiz(page, fixtures[0]);
    await expect(page.locator('#result-score')).toHaveText('Match: 100%');
    await page.goto('/explore.html');
    await expect(page.locator('.system-card')).toHaveCount(40);
    await expect(page.locator('#sort-popular')).toHaveAttribute('title', /unavailable/);
    await page.goto('/map.html');
    await expect(page.locator('.system-node')).toHaveCount(40);
    await expect(page.locator('#view-toggle')).toHaveAttribute('title', /unavailable/);
    await page.goto('/compare.html');
    await page.locator('#system1').selectOption({ label: 'Deism' });
    await page.locator('#system2').selectOption({ label: 'Classical Theism' });
    await expect(page.locator('.similarity-score')).toHaveText('94% Similar');
});

test('preview exposes only intended assets and no live configuration', async ({request}) => {
    for (const path of ['scripts/quiz_llm.py', 'scripts/score.js', 'package.json', 'tests/site.spec.js']) {
        expect((await request.get('/' + path)).status()).toBe(404);
    }
    const config = await request.get('/js/firebase-config.js');
    expect(await config.text()).not.toContain('apiKey');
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
