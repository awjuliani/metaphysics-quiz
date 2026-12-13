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

async function mockPolicy(page, historicalAsOf, submissionsEnabled = false) {
    await page.route('**/js/counting.js', route => route.fulfill({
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

async function finishQuiz(page, fixture, commitment) {
    await page.goto('/quiz.html');
    if (commitment) {
        await page.locator('#commitment-select').selectOption({label: commitment});
        await page.locator('#confirm-commitment-btn').click();
    } else {
        await page.locator('#skip-commitment-btn').click();
    }
    for (const dim of dimensions) {
        await page.locator(`[data-value="${fixture.answers[dim.id]}"]`).click();
        await page.locator('#next-btn').click();
    }
}

const twoWay = fixtures.find(f => f.case === 'two_way');

test('both 94% matches precede the three next closest at distance 2', async ({page}) => {
    await finishQuiz(page, twoWay);
    await expect(page.locator('#show-commitment-btn')).toBeHidden();
    await expect(page.locator('#result-title')).toHaveText('2 systems tied for closest');
    await expect(page.locator('#result-toggle-container')).toBeInViewport({ratio: 1});
    await expect(page.locator('#result-score')).toHaveText('94% similarity');
    await expect(page.locator('#result-distance')).toHaveText('Distance 1 of 16');
    await expect(page.locator('#result-gap')).toContainText('next 3 matches are 1 step further away (6.25 percentage points)');
    await expect(page.locator('#result-choices button')).toHaveText(twoWay.expected_groups[0].systems);
    await expect(page.locator('#result-alignment')).toHaveText('7 exact · 1 adjacent · 0 opposite');
    const choice = page.getByRole('button', {name: 'Subjective Idealism'});
    await choice.click();
    await expect(choice).toBeFocused();
    await expect(choice).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#result-name')).toHaveText('Subjective Idealism');
    await expect(page.locator('#result-score')).toHaveText('94% similarity');
    await expect(page.locator('#result-breakdown li')).toHaveCount(8);
    await page.getByRole('button', {name: 'Next closest'}).click();
    await expect(page.locator('#result-title')).toHaveText('3 systems tied for next closest');
    await expect(page.locator('#result-distance')).toHaveText('Distance 2 of 16');
    await expect(page.locator('#result-choices button')).toHaveText(twoWay.expected_groups[1].systems);
    await expect(page.locator('#result-score')).toHaveText('88% similarity');
    await expect(page.locator('#banner-system-name')).toHaveText('Deism and Subjective Idealism');
    expect(await page.evaluate(() => getShareText())).toContain('Deism and Subjective Idealism');
});

test('a single closest match and tied furthest group have distinct labels', async ({page}) => {
    await finishQuiz(page, fixtures[0]);
    await expect(page.locator('#result-title')).toHaveText('Your closest match');
    await expect(page.locator('#result-selector')).toBeHidden();
    await expect(page.locator('#result-name')).toHaveText('Scientific Materialism');
    await expect(page.locator('#result-alignment')).toHaveText('8 exact · 0 adjacent · 0 opposite');
    await page.getByRole('button', {name: 'Furthest'}).click();
    await expect(page.locator('#result-title')).toHaveText('2 systems tied for furthest');
    await expect(page.locator('#result-choices button')).toHaveText(fixtures[0].expected_groups[2].systems);
    await expect(page.locator('#result-distance')).toHaveText('Distance 12 of 16');
});

for (const [commitment, relation] of [
    ['Subjective Idealism', 'one of your 2 equally close matches'],
    ['Classical Theism', '1 step further away than your closest matches']
]) {
    test(`commitment to ${commitment} preserves the joint result`, async ({page}) => {
        await finishQuiz(page, twoWay, commitment);
        await page.getByRole('button', {name: 'Your commitment'}).click();
        await expect(page.locator('#result-title')).toHaveText('Your commitment');
        await expect(page.locator('#result-name')).toHaveText(commitment);
        await expect(page.locator('#result-gap')).toContainText(relation);
        await expect(page.locator('#result-selector')).toBeHidden();
        await page.getByRole('button', {name:'Closest', exact:true}).click();
        await expect(page.locator('#result-choices button')).toHaveText(twoWay.expected_groups[0].systems);
    });
}

test('all 16 ties can be inspected by keyboard at 320px without overflow', async ({page}) => {
    const fixture = fixtures.find(f => f.case === 'sixteen_way');
    await page.emulateMedia({colorScheme: 'light'});
    await page.setViewportSize({width: 320, height: 740});
    await finishQuiz(page, fixture);
    await page.locator('#theme-toggle').click();
    await expect(page.locator('body')).toHaveClass(/dark-mode/);
    await expect(page.locator('#result-title')).toHaveText('16 systems tied for closest');
    const names = fixture.expected_groups[0].systems;
    const buttons = page.locator('#result-choices button');
    await expect(buttons).toHaveText(names);
    await buttons.first().focus();
    for (const [index, name] of names.entries()) {
        if (index) await page.keyboard.press('Tab');
        await expect(buttons.nth(index)).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page.locator('#result-name')).toHaveText(name);
        await expect(page.locator('#result-choices [aria-pressed=true]')).toHaveCount(1);
        await expect(page.locator('#result-breakdown li')).toHaveCount(8);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    }
    await expect(page.locator('#banner-system-name')).toHaveText('16 systems tied for closest');
});

test('breakdown counts and sources change within a three-way tie', async ({page}) => {
    await finishQuiz(page, fixtures.find(f => f.case === 'three_way'));
    await expect(page.locator('#result-alignment')).toHaveText('3 exact · 5 adjacent · 0 opposite');
    await page.getByRole('button', {name:'Madhyamaka'}).click();
    await expect(page.locator('#result-alignment')).toHaveText('5 exact · 1 adjacent · 2 opposite');
    const system = require('../data/systems.json').find(s => s.name === 'Madhyamaka');
    await expect(page.locator('#result-description')).toHaveText(system.description);
    await expect(page.locator('#result-source em')).toHaveText(system.primary_source);
    await expect(page.locator('#result-wiki')).toHaveAttribute('href', system.wiki);
});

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

test('only known names, unique matching IDs and integer counts enter rankings', async ({page}) => {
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
