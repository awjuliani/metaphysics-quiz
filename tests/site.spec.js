const { test, expect } = require('@playwright/test');
const { tests: fixtures } = require('../docs/review-2026/v1-baseline.json');
const dimensions = require('../data/dimensions.json');

test.beforeEach(async ({ page, baseURL }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === baseURL) return route.continue();
        return route.abort();
    });
    page.on('close', () => expect(errors).toEqual([]));
});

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

async function checkRelationColumn(page, selector, count) {
    const diagrams = page.locator(selector + ' .position-diagram');
    await expect(diagrams).toHaveCount(count);
    for (const width of [1280, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 844 });
        const positions = await diagrams.evaluateAll(nodes => nodes.map(svg => {
            const rect = svg.getBoundingClientRect();
            const text = document.createRange();
            text.selectNodeContents(svg.parentElement);
            text.setEndBefore(svg);
            return { right: rect.right, size: rect.width, gap: rect.left - text.getBoundingClientRect().right };
        }));
        for (const { right, size, gap } of positions) {
            expect(size).toBeGreaterThan(0);
            expect(gap).toBeGreaterThan(0);
            expect(right).toBeCloseTo(positions[0].right, 1);
            expect(right).toBeLessThanOrEqual(width);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
}

test('comparison glyphs align to the right of every relationship, including expanded rows', async ({page}) => {
    await page.goto('/compare.html?a=deism&b=scientific-materialism');
    await expect(page.locator('#similarity-breakdown .position-diagram')).toHaveCount(3);
    await expect(page.locator('.comparison-row .position-relation')).toHaveText([
        'Adjacent', 'Exact', 'Opposite', 'Adjacent', 'Exact', 'Adjacent', 'Opposite', 'Adjacent',
    ]);
    await page.locator('.comparison-row summary').first().click();
    await checkRelationColumn(page, '.comparison-row', 8);
    await page.locator('#differences-only').check();
    await checkRelationColumn(page, '.comparison-row', 6);
});

test('breakdown counts and sources change within a three-way tie', async ({page}) => {
    await finishQuiz(page, fixtures.find(f => f.case === 'three_way'));
    await expect(page.locator('#result-alignment')).toHaveText('3 exact · 5 adjacent · 0 opposite');
    const ontology = page.locator('#result-breakdown li').first();
    await expect(ontology.locator('.position-relation')).toHaveText('Exact');
    await page.getByRole('button', {name:'Madhyamaka'}).click();
    await expect(page.locator('#result-alignment')).toHaveText('5 exact · 1 adjacent · 2 opposite');
    await expect(page.locator('#result-alignment .position-diagram')).toHaveCount(3);
    await expect(ontology.locator('.position-relation')).toHaveText('Opposite');
    // The reader chose Dualism (top), while Madhyamaka has Neutral Monism (bottom).
    await expect(ontology.locator('circle').first()).toHaveAttribute('cy', '5');
    await expect(ontology.locator('circle').last()).toHaveAttribute('cy', '35');
    await ontology.locator('summary').click();
    await checkRelationColumn(page, '#result-breakdown', 8);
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
    const data = require('../scripts/ai-archive').archiveReport();
    const target = entry => entry.version === 'claude-opus-4.6';
    data.models.find(target).model = raw;
    const run = data.series.find(target).runs[0];
    run.direct.explanation = raw;
    await page.route('**/data/ai-v1.json*', route => route.fulfill({json:data}));
    await page.goto('/llm_results.html?model=claude-opus-4.6&run=1');
    await expect(page.locator('.ai-quote blockquote')).toContainText(raw);
    await expect(page.locator('#llm-container b')).toHaveCount(0);
    await expect(page.locator('.model-link')).toHaveCount(0);
    run.direct.system = raw;
    await page.reload();
    await expect(page.getByRole('button', {name: 'Retry'})).toBeVisible();
    await expect(page.locator('.system-link')).toHaveCount(0);
    await page.unroute('**/data/ai-v1.json*');
    await page.getByRole('button', {name: 'Retry'}).click();
    await expect(page.locator('.ai-attribution a')).toHaveAttribute('href', 'explore.html#process-philosophy');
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

// Drive the native controls without clicks or synthetic changes to their values.
async function tabTo(page, selector) {
    for (let i = 0; i < 25; i++) {
        if (await page.locator(selector).evaluate((el) => el === document.activeElement)) return;
        await page.keyboard.press('Tab');
    }
    throw new Error(`Could not reach ${selector} by keyboard`);
}

for (const expanded of [false, true]) {
    for (const committed of [false, true]) {
        test(`keyboard completion · expanded ${expanded}, commitment ${committed}`, async ({ page }) => {
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await page.goto('/quiz.html');
            await expect(page.locator('#commitment-view')).toBeVisible();
            if (expanded) {
                await tabTo(page, '#commitment-mode-expanded');
                await page.keyboard.press('Enter');
            }
            if (committed) {
                await tabTo(page, '#commitment-select');
                await page.keyboard.press('d');
                await expect(page.locator('#commitment-select')).not.toHaveValue('');
            }
            await tabTo(page, committed ? '#confirm-commitment-btn' : '#skip-commitment-btn');
            await page.keyboard.press('Enter');
            for (const [i, dim] of dimensions.entries()) {
                await expect(page.locator('#question-text')).toBeFocused();
                await expect(page.locator('#question-text')).toHaveText(
                    expanded ? dim.expanded_question : dim.question
                );
                await expect(page.getByRole('status').first()).toHaveText(`${i + 1} of 8 · ${dim.label}`);
                await expect(page.locator('#progress-bar .done')).toHaveCount(i + 1);
                await expect(page.locator('#next-btn')).toBeDisabled();
                await page.keyboard.press('Tab');
                await page.keyboard.press('Space');
                await page.keyboard.press('ArrowDown');
                await expect(page.getByRole('radio').nth(1)).toBeChecked();
                await expect(page.getByRole('radio').nth(1)).toBeFocused();
                await tabTo(page, '#next-btn');
                await page.keyboard.press('Enter');
            }
            await expect(page.locator('#result-title')).toBeFocused();
            await expect(page.locator('#show-commitment-btn')).toBeVisible({ visible: committed });
        });
    }
}

test('mode switches, Back and revisiting setup preserve the attempt', async ({ page }) => {
    await page.addInitScript(() => {
        Math.random = () => 0;
    });
    await page.goto('/quiz.html');
    await page.locator('#skip-commitment-btn').click();
    const choices = page.getByRole('radio');
    const order = () => choices.evaluateAll((nodes) => nodes.map((n) => n.value));
    const first = await order();
    const original = dimensions[0].options.map((o) => o.value);
    expect(first).toEqual([...original.slice(1), original[0]]);
    await choices.nth(2).check();
    await page.locator('#mode-expanded').click();
    await expect(page.locator('#mode-expanded')).toBeFocused();
    await expect(choices.nth(2)).toHaveAccessibleName(dimensions[0].options[3].expanded_label);
    await expect(choices.nth(2)).toBeChecked();
    await page.locator('#next-btn').click();
    const second = await order();
    await choices.nth(0).check();
    await page.locator('#back-btn').click();
    expect(await order()).toEqual(first);
    await expect(choices.nth(2)).toBeChecked();
    await page.locator('#back-btn').click();
    await page.locator('#commitment-mode-standard').click();
    await page.locator('#skip-commitment-btn').click();
    await expect(choices.nth(2)).toBeChecked();
    await page.locator('#next-btn').click();
    expect(await order()).toEqual(second);
    await expect(choices.nth(0)).toBeChecked();
    expect(await page.evaluate(() => dimensions[0].options.map((o) => o.value))).toEqual(original);
});

test('share preview, copy, social links and image follow the same explicit choice', async ({
    page,
    baseURL,
}) => {
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', {
            value: {
                writeText: async (text) => {
                    window.copied = text;
                },
            },
        });
        const draw = CanvasRenderingContext2D.prototype.fillText;
        window.printed = [];
        CanvasRenderingContext2D.prototype.fillText = function (...args) {
            if (this.canvas.id === 'share-banner') window.printed.push(args[0]);
            return draw.apply(this, args);
        };
    });
    await finishQuiz(page, twoWay, 'Classical Theism');
    await page.evaluate(() => history.replaceState({}, '', '/quiz.html?private=1#sensitive'));
    await page.locator('[data-view="next"]').click();
    await page.locator('#result-choices button').nth(1).click();
    await expect(page.locator('#share-text')).toContainText('Deism and Subjective Idealism');
    await page.evaluate(() => {
        window.printed = [];
    });
    await page.locator('#share-selected').check();
    const text = await page.locator('#share-text').innerText();
    expect(text).toContain('Cartesian Dualism');
    expect(text).toContain('One of 3 tied for next closest');
    expect(text).toContain('88%');
    expect(text).toContain('What’s Your Metaphysics?');
    expect(await page.evaluate(() => window.printed.at(-1))).toContain('What’s Your Metaphysics?');
    expect(await page.evaluate(() => window.printed.slice(0, 4))).toEqual([
        'NEXT CLOSEST MATCH',
        'Cartesian Dualism',
        '88% similarity',
        'One of 3 tied for next closest',
    ]);
    await page.locator('#share-copy').click();
    expect(await page.evaluate(() => window.copied)).toBe(`${text} ${baseURL}/`);
    expect(new URL(await page.locator('#share-bluesky').getAttribute('href')).searchParams.get('text')).toBe(
        `${text} ${baseURL}/`
    );
    const download = page.waitForEvent('download');
    await page.locator('#share-download').click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('metaphysics-next-cartesian-dualism-3-way-tie-88.png');
    const png = require('node:fs').readFileSync(await file.path());
    expect(png.toString('base64')).toBe(
        await page.locator('#share-banner').evaluate((c) => c.toDataURL().split(',')[1])
    );
    await page.locator('#show-commitment-btn').click();
    await expect(page.locator('#share-selected')).not.toBeChecked();
    await expect(page.locator('#share-text')).not.toContainText('Classical Theism');
    await page.locator('#share-selected').check();
    await expect(page.locator('#share-text')).toContainText('My commitment · Classical Theism');
    await page.locator('[data-view="furthest"]').click();
    await expect(page.locator('#share-text')).toContainText('Deism and Subjective Idealism');
    await page.locator('#share-selected').check();
    await expect(page.locator('#share-text')).toContainText('Furthest match · Eleatic Monism');
});

test('long ties retain context and copy and export failures are recoverable', async ({ page }) => {
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', { value: undefined });
        HTMLCanvasElement.prototype.toDataURL = () => {
            throw Error('blocked');
        };
    });
    await finishQuiz(
        page,
        fixtures.find((f) => f.case === 'sixteen_way')
    );
    await page.locator('#result-choices button').last().click();
    await page.locator('#share-selected').check();
    await expect(page.locator('#share-text')).toContainText('Yogacara');
    await expect(page.locator('#share-text')).toContainText('One of 16 tied for closest');
    await page.locator('#share-download').click();
    await expect(page.locator('#share-status')).toContainText('Could not download');
    await page.locator('#share-copy').click();
    await expect(page.locator('#share-status')).toContainText('copy them manually');
    await page.locator('[data-view="next"]').click();
    await expect(page.locator('#share-text')).toContainText('16 systems tied for closest');
    await expect(page.locator('#share-text')).not.toContainText('Yogacara');
});

test('missing canvas still permits results and text sharing', async ({ page }) => {
    await page.addInitScript(() => {
        HTMLCanvasElement.prototype.getContext = () => null;
    });
    await finishQuiz(page, fixtures[0]);
    await expect(page.locator('#share-download')).toBeDisabled();
    await expect(page.locator('#share-copy')).toBeEnabled();
    await expect(page.locator('#share-text')).toContainText('Scientific Materialism');
});

test('both tetralemmas stay square with their controls aligned at each corner', async ({ page }) => {
    await page.goto('/improve.html');
    for (const width of [1280, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 850 });
        for (const size of ['100%', '125%']) {
            await page.evaluate(fontSize => document.documentElement.style.fontSize = fontSize, size);
            for (const selector of ['.plain-diamond', '#scoring figure']) {
                // Measure the SVG path itself, excluding the stroke's pointed joins.
                const { square, corners } = await page.locator(selector).evaluate(diagram => ({
                    square: diagram.querySelector('path').getBoundingClientRect().toJSON(),
                    corners: Array.from(diagram.querySelectorAll('label, g circle'), node => {
                        const { x, y, width, height } = node.getBoundingClientRect();
                        return [x + width / 2, y + height / 2];
                    }),
                }));
                expect(square.width).toBeCloseTo(square.height, 1);
                expect(corners).toHaveLength(4);
                const { x, y, width: side } = square;
                const expected = [
                    [x, y + side / 2], [x + side, y + side / 2],
                    [x + side / 2, y], [x + side / 2, y + side],
                ];
                for (const [i, [cx, cy]] of corners.entries()) {
                    expect(cx).toBeCloseTo(expected[i][0], 1);
                    expect(cy).toBeCloseTo(expected[i][1], 1);
                }
            }
        }
    }
});

test('diagram, distance matrix, worked example and scoring links agree', async ({ page }) => {
    await page.goto('/improve.html#scoring');
    await expect(page.locator('#scoring')).toContainText('15 of 16 matching bits');
    await expect(page.locator('#scoring')).toContainText('93.75%');
    await expect(page.locator('.steps strong')).toHaveText(['Exact', 'Adjacent', 'Opposite']);
    await checkRelationColumn(page, '.steps', 3);
    const positions = await page.locator('figure g').evaluateAll((nodes) =>
        nodes.map((n) => {
            const circle = n.querySelector('circle');
            return [n.textContent.trim().replace(/\s+/g, ''), circle.cx.baseVal.value, circle.cy.baseVal.value];
        })
    );
    expect(positions).toEqual([
        ['A10', 62, 146],
        ['B01', 258, 146],
        ['Both11', 160, 48],
        ['Neither00', 160, 244],
    ]);
    await page.locator('#mathematics summary').click();
    const cells = await page.getByRole('cell').allTextContents();
    expect(cells.map(Number)).toEqual([0, 2, 1, 1, 2, 0, 1, 1, 1, 1, 0, 2, 1, 1, 2, 0]);
    await page.goto('/compare.html');
    await page.locator('#system1').selectOption({ label: 'Deism' });
    await page.locator('#system2').selectOption({ label: 'Classical Theism' });
    await expect(page.locator('#comparison-distance')).toContainText('15 of 16 matching bits');
    await expect(page.locator('main a[href="improve.html#scoring"]')).toBeVisible();
    await finishQuiz(page, twoWay);
    await expect(page.locator('main a[href="improve.html#scoring"]')).toBeVisible();
});

test('menu and footer group related destinations and mark the current page', async ({ page }) => {
    await page.goto('/map.html?system=deism');
    const groups = {
        'Systems': ['explore.html', 'map.html', 'compare.html'],
        'How it works': ['improve.html', 'dimensions.html', 'improve.html#scoring'],
        'Research': ['llm_results.html', 'leaderboard.html'],
        'Project': ['contribute.html', 'https://github.com/awjuliani/metaphysics-quiz'],
    };
    await page.locator('#menu').click();
    for (const nav of [page.locator('#menu-links'), page.locator('footer nav')]) {
        for (const [name, pages] of Object.entries(groups)) {
            const links = nav.getByRole('group', { name, exact: true }).getByRole('link');
            await expect(links).toHaveCount(pages.length);
            expect(await links.evaluateAll(nodes => nodes.map(node => node.getAttribute('href')))).toEqual(pages);
        }
        await expect(nav.locator('[aria-current="page"]')).toHaveAttribute('href', 'map.html');
        await expect(nav.getByRole('link', { name: 'GitHub' })).toHaveClass('external');
    }
    await page.locator('h1').click({ position: { x: 2, y: 2 } });
    await expect(page.locator('#menu-links')).toBeHidden();
});

test('desktop shortcuts highlight the section while the menu follows the scoring link', async ({ page }) => {
    const current = page.locator('header .wide[aria-current="location"]');
    for (const name of ['explore', 'compare', 'map']) {
        await page.goto('/' + name + '.html');
        await expect(current).toHaveText('Systems');
        await expect(current).toHaveCSS('text-decoration-line', 'underline');
    }
    await page.goto('/dimensions.html#ontology');
    await expect(current).toHaveText('How it works');
    await page.locator('#menu').click();
    await page.locator('#menu-links').getByRole('link', { name: 'Scoring' }).click();
    await expect(page.locator('#scoring')).toBeInViewport();
    await expect(current).toHaveText('How it works');
    await expect(page.locator('footer nav [aria-current]')).toHaveText('Scoring');
    await page.locator('footer nav').getByText('Overview').click();
    await expect(page.locator('footer nav [aria-current]')).toHaveText('Overview');
});

test('AI quiz results is a page shortcut on wider screens and stays under Research on phones', async ({page}) => {
    await page.goto('/');
    const evaluations = require('../scripts/ai-publication').publicReport().series.filter(s => s.condition === 'revised').length;
    const shortcut = page.locator('header .wide[href="llm_results.html"]');
    for (const width of [1280, 865, 768, 721]) {
        await page.setViewportSize({width, height:800});
        await expect(shortcut).toBeVisible();
        await expect(page.locator('header .wide')).toHaveText(['Systems', 'How it works', 'AI quiz results']);
        expect(await page.locator('header').evaluate(el => el.getBoundingClientRect().right <= innerWidth &&
            [...el.querySelectorAll('.brand, .wide')].every(a => a.offsetHeight === 44))).toBe(true);
    }
    await shortcut.click();
    await expect(page.locator('.ai-index-row')).toHaveCount(evaluations);
    await expect(shortcut).toHaveAttribute('aria-current', 'page');
    await page.locator('[data-view=history]').click();
    await expect(shortcut).toHaveAttribute('aria-current', 'page');
    await page.goto('/leaderboard.html');
    await expect(page.locator('header .wide[aria-current]')).toHaveCount(0);
    await page.setViewportSize({width:390, height:800});
    await expect(shortcut).toBeHidden();
    await page.locator('#menu').click();
    await page.locator('#menu-links').getByRole('group', {name:'Research'})
        .getByRole('link', {name:'AI quiz results'}).click();
    await expect(page.locator('.ai-index-row')).toHaveCount(evaluations);
});

test('back to top appears after a screen of scrolling and keeps the footer clear', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 720 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/explore.html');
    const button = page.getByRole('button', { name: 'Back to top' });
    await expect(page.locator('#system-search')).toBeVisible();
    await expect(button).toBeHidden();
    await page.locator('#stoicism').scrollIntoViewIfNeeded();
    await expect(button).toBeInViewport({ ratio: 1 });
    await button.press('Enter');
    await expect(page.locator('header .brand')).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(button).toBeHidden();
    await page.keyboard.press('End');
    await expect(page.locator('footer')).toBeInViewport();
    const bounds = await button.boundingBox();
    expect(bounds.y + bounds.height).toBeLessThanOrEqual((await page.locator('footer').boundingBox()).y);
    await page.goto('/quiz.html');
    await expect(page.locator('.back-to-top')).toHaveCount(0);
});

test('the grouped menu stays keyboard accessible on short and narrow screens', async ({ page }) => {
    await page.goto('/');
    const menu = page.locator('#menu');
    const panel = page.locator('#menu-links');
    for (const [width, height] of [[320, 568], [568, 320]]) {
        await page.setViewportSize({ width, height });
        await menu.focus();
        await page.keyboard.press('Enter');
        await expect(panel).toBeInViewport({ ratio: 1 });
        await expect(menu.locator('path').nth(1)).toHaveCSS('opacity', '0');
        expect(await panel.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
        for (const link of await panel.locator('a').all()) {
            await page.keyboard.press('Tab');
            await expect(link).toBeFocused();
            await expect(link).toBeInViewport();
        }
        await page.keyboard.press('Escape');
        await expect(menu).toBeFocused();
        await expect(menu).toHaveAttribute('aria-expanded', 'false');
        await expect(menu.locator('path').nth(1)).toHaveCSS('opacity', '1');
    }
});

test('phone navigation, theme, map controls and deep links', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    await page.goto('/');
    await page.locator('#theme-toggle').click();
    await page.locator('#menu').click();
    await page.keyboard.press('Escape');
    await expect(page.locator('#menu')).toBeFocused();
    await page.locator('#menu').click();
    await page.locator('#menu-links a[href="map.html"]').click();
    await expect(page.locator('body')).toHaveClass(/dark-mode/);
    await page.locator('#locate').fill('Deism');
    await page.locator('#locate').press('Enter');
    await page.locator('#zoom-in').click();
    await expect(page.locator('.system-node[aria-pressed=true]')).toHaveAccessibleName('Deism');
    await page.locator('#map-profile').click();
    await expect(page.locator('#deism')).toBeInViewport();
    await page.locator('#deism a[href="dimensions.html#ontology"]').click();
    await expect(page.locator('#ontology')).toBeInViewport();
    for (const name of [
        'index',
        'explore',
        'dimensions',
        'map',
        'improve',
        'contribute',
        'compare',
        'llm_results',
        'leaderboard',
        'quiz',
    ]) {
        await page.goto(`/${name}.html`);
        const brand = page.locator('header .brand');
        await expect(brand).toBeVisible();
        await expect(brand).toHaveAccessibleName('What’s Your Metaphysics?');
        await expect(brand).toHaveAttribute('href', 'index.html');
        await expect(page).toHaveTitle(/What’s Your Metaphysics\?$/);
        if (name === 'dimensions') await expect(page.locator('.position-card')).toHaveCount(32);
        if (name === 'explore') await expect(page.locator('.system-card')).toHaveCount(40);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), name).toBe(320);
    }
});

test.describe('phone gestures', () => {
    test.use({ viewport: { width: 390, height: 740 }, isMobile: true, hasTouch: true });

    test('diagonal scrolling stays vertical and map panning stays local', async ({ page }) => {
        const client = await page.context().newCDPSession(page);
        async function swipe(x, y, dx, dy) {
            const touch = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints });
            await touch('touchStart', [{ x, y }]);
            for (let i = 1; i <= 8; i++) {
                await touch('touchMove', [{ x: x + dx * i / 8, y: y + dy * i / 8 }]);
            }
            await touch('touchEnd', []);
        }

        await page.goto('/explore.html');
        await expect(page.locator('.system-card')).toHaveCount(40);
        await expect(page.locator('html')).toHaveCSS('overscroll-behavior-x', 'none');
        await swipe(275, 540, -120, -280);
        await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
        expect(await page.evaluate(() => scrollX)).toBe(0);

        await page.goto('/map.html');
        const map = page.locator('#map-container');
        const point = page.locator('.system-node').first();
        await expect(point).toBeAttached();
        await map.scrollIntoViewIfNeeded();
        const box = await map.boundingBox();
        const before = await point.evaluate(node => node.style.left);
        await swipe(box.x + box.width / 2, box.y + box.height / 2, 70, 10);
        await expect.poll(() => point.evaluate(node => node.style.left)).not.toBe(before);
        expect(await page.evaluate(() => scrollX)).toBe(0);
    });
});

test('missing CSS cannot cause a high-DPI canvas resize loop', async ({ browser, baseURL }) => {
    const page = await browser.newPage({ baseURL, deviceScaleFactor: 2 });
    try {
        await page.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin !== baseURL || url.pathname.endsWith('.css')) return route.abort();
            return route.continue();
        });
        await page.goto('/');
        await expect(page.locator('header .brand')).toBeVisible();
        const size = await page.locator('#emanation').evaluate(async canvas => {
            for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
            return [canvas.width, canvas.height];
        });
        expect(size).toEqual([300, 150]);
    } finally {
        await page.close();
    }
});

test('the guide connects ontology, dimensions, system profiles and the quiz', async ({ page }) => {
    await page.goto('/');
    await page.locator('header .wide[href="improve.html"]').click();
    await expect(page.getByRole('heading', { name: 'How it works' })).toBeVisible();
    const ontology = dimensions.find(d => d.id === 'ontology');
    await page.locator('.plain-diamond input:checked').focus();
    for (const option of ontology.options) {
        await expect(page.locator('.plain-diamond input:checked')).toHaveValue(option.value);
        await expect(page.locator('#position-explanation')).toHaveText(option.label);
        await page.keyboard.press('ArrowRight');
    }
    for (const dim of dimensions) {
        const row = page.locator('#guide-' + dim.id);
        await row.locator('summary').click();
        await expect(row.locator('dt')).toHaveText(dim.options.map(o => o.value));
        await expect(row.locator('dd')).toHaveText(dim.options.map(o => o.label));
        await expect(row.locator('a')).toHaveAttribute('href', 'dimensions.html#' + dim.id);
        await row.locator('summary').click();
    }
    const catalogue = require('../data/systems.json');
    await expect(page.locator('#guide-system')).toHaveValue('Scientific Materialism');
    for (const system of catalogue) {
        await page.locator('#guide-system').selectOption(system.name);
        await expect(page.locator('#guide-profile dd')).toHaveText(dimensions.map(d => system.profile[d.id]));
        await expect(page.locator('#position-examples a')).toHaveCount(
            catalogue.filter(s => s.profile.ontology === system.profile.ontology).length
        );
    }
    await page.locator('#guide-system').selectOption('Analytic Panpsychism');
    await page.locator('#position-count').click();
    await page.locator('#position-examples').getByText('Spinozism').click();
    await expect(page.locator('#spinozism')).toBeInViewport();
    await page.goBack();
    await page.locator('main .invitation').getByRole('link', { name: /Take the quiz/ }).click();
    await expect(page.locator('#setup-title')).toBeVisible();
    await page.locator('footer').getByText('Contribute').click();
    await expect(page).toHaveURL(/contribute\.html$/);
    await page.goto('/improve.html#contribute');
    await expect(page).toHaveURL(/contribute\.html$/);
    await expect(page.locator('main a[href$="/issues"]')).toBeVisible();
});

test('the homepage sky fades at both edges and stays still when the quiz link is highlighted', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    const sky = page.locator('.cosmos');
    const canvas = sky.locator('#emanation');
    for (const width of [390, 1280, 2160]) {
        await page.setViewportSize({width, height: 900});
        await expect.poll(() => canvas.evaluate(el => el.width)).toBe(width);
        const colors = await canvas.evaluate(el => {
            const ctx = el.getContext('2d');
            const row = ctx.getImageData(0, Math.round(el.height * 0.45), el.width, 1).data;
            const sample = x => [...row.slice(4 * x, 4 * x + 4)];
            return [sample(0), sample(Math.floor(el.width * 0.5)), sample(el.width - 1)];
        });
        const paper = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        const rgba = [...paper.match(/\d+/g).map(Number), 255];
        expect(colors[0]).toEqual(rgba);
        expect(colors[2]).toEqual(rgba);
        expect(colors[1]).not.toEqual(rgba);
        if (width >= 1280) {
            // Wide screens should still show sky just 3% in from either edge.
            const contrast = await canvas.evaluate((el, paper) => {
                const ctx = el.getContext('2d');
                const x = Math.round(el.width * 0.03);
                return [x, el.width - 1 - x].map(column => {
                    const pixels = ctx.getImageData(column, Math.floor(el.height * 0.65), 1, 32).data;
                    let sum = 0;
                    for (let i = 1; i < pixels.length; i += 4) sum += Math.abs(pixels[i] - paper[1]);
                    return sum / 32;
                });
            }, rgba);
            expect(Math.min(...contrast)).toBeGreaterThan(1.5);
        }
    }
    await page.locator('#start-btn').hover();
    expect(await sky.evaluate(el => el.getAnimations({subtree:true}).length)).toBe(0);
    expect(await sky.evaluate(el => ['::before', '::after'].map(pseudo =>
        getComputedStyle(el, pseudo).content))).toEqual(['none', 'none']);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('#emanation')).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
    await page.locator('#start-btn').click();
    await page.locator('#skip-commitment-btn').click();
    await page.locator('.option-card').first().click();
    await page.locator('#next-btn').click();
    await expect(page.locator('#question-text')).toBeFocused();
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('both sky fades avoid column-wide colour jumps in light and dark mode', async ({page}) => {
    await page.setViewportSize({width: 1512, height: 982});
    for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({colorScheme, reducedMotion:'reduce'});
        await page.goto('/');
        const canvas = page.locator('#emanation');
        await expect.poll(() => canvas.evaluate(el => el.width)).toBe(1512);
        const jumps = await canvas.evaluate(el => {
            // Average down the outer sky. This suppresses individual grain specks
            // while retaining abrupt changes that run the height of the fade.
            const ctx = el.getContext('2d');
            const {width, height} = el;
            const pixels = ctx.getImageData(0, 0, width, height).data;
            const top = Math.round(height * .17);
            const bottom = Math.round(height * .77);
            const paper = pixels.slice(0, 3);
            let largest = 0;
            // The fade is symmetric. Pool mirrored columns to average out
            // the stronger engraving grain where the sky is more visible.
            for (let channel = 0; channel < 3; channel++) {
                let previous;
                for (let x = 0; x <= 185; x++) {
                    let total = 0;
                    for (const column of [x, width - 1 - x]) {
                        for (let y = top; y < bottom; y++) {
                            const diff = pixels[(y * width + column) * 4 + channel] - paper[channel];
                            total += Math.max(-18, Math.min(18, diff));
                        }
                    }
                    const mean = total / (2 * (bottom - top));
                    if (previous !== undefined) largest = Math.max(largest, Math.abs(mean - previous));
                    previous = mean;
                }
            }
            return largest;
        });
        expect(jumps).toBeLessThan(0.5);
    }
});

test('a phone reader can try every distance, reset and leave the catalogue intact', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 750 });
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await page.goto('/improve.html#scoring');
    await expect(page.locator('#scoring h2').first()).toBeInViewport();
    const select = page.locator('#trial-position');
    await expect(select).toHaveValue('Neutral Monism');
    for (const [position, distance, percentage, missing] of [
        ['Neutral Monism', 1, '94%', [true, false]],
        ['Physicalism', 0, '100%', [false, false]],
        ['Dualism', 1, '94%', [false, true]],
        ['Idealism', 2, '88%', [true, true]],
    ]) {
        await select.selectOption(position);
        await expect(page.locator('#trial-relation .position-relation')).toHaveText(
            ['Exact', 'Adjacent', 'Opposite'][distance]
        );
        await expect(page.locator('#trial-relation .position-diagram')).toBeVisible();
        await expect(page.locator('#scoring .selected')).toHaveAttribute('data-position', position);
        await expect(page.locator('#trial-score')).toHaveText(percentage + ' similarity');
        await expect(page.locator('#trial-distance')).toContainText(`${16 - distance} of 16 matching bits`);
        await expect(page.locator('.bits span')).toHaveCount(8);
        const squares = await page.locator('.bits span').first().evaluate(pair =>
            ['::before', '::after'].map(side => getComputedStyle(pair, side).outlineStyle === 'dashed')
        );
        expect(squares).toEqual(missing);
        await expect(page.locator('#trial-name')).toContainText(
            position === 'Neutral Monism' ? 'Catalogue profile' : 'Hypothetical profile'
        );
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    }
    await page.locator('#guide-system').selectOption('Analytic Panpsychism');
    await expect(page.locator('#guide-profile dd').first()).toHaveText('Neutral Monism');
    await page.locator('#restore-example').click();
    await expect(select).toBeFocused();
    await expect(select).toHaveValue('Neutral Monism');
    await expect(page.locator('#trial-distance')).toContainText('93.75%');
    await expect(page.locator('#restore-example')).toBeDisabled();
    await page.locator('#mathematics summary').click();
    await expect(page.locator('#distance-table')).toBeVisible();
    await page.locator('.plain-diamond label').last().click();
    await expect(page.locator('.plain-diamond input:checked')).toHaveValue('Neutral Monism');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

async function actionStyle(locator) {
    return locator.evaluate(async (el) => {
        // Include the decorative arrow's own transition without waiting for the ambient sun.
        await Promise.allSettled(el.getAnimations({ subtree: true }).map((animation) => animation.finished));
        const control = getComputedStyle(el);
        const arrow = getComputedStyle(el, '::after');
        return {
            font: control.font,
            padding: control.padding,
            gap: control.gap,
            height: control.minHeight,
            background: control.backgroundColor,
            color: control.color,
            decoration: control.textDecorationLine,
            entrance: control.animationName,
            duration: control.animationDuration,
            transition: control.transition,
            arrow: arrow.content,
            shift: arrow.transform,
            easing: arrow.transition,
        };
    });
}

test('primary and secondary actions share the homepage styling and motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
    const reference = {};
    for (const path of ['index', 'improve', 'contribute']) {
        await page.mouse.move(0, 0);
        await page.goto('/' + path + '.html');
        const primary = page.locator('a.primary-btn');
        const secondary = page.locator('.action-links .action-link').last();
        await expect(primary).toHaveAccessibleName(path === 'contribute' ? 'Submit an issue' : 'Take the quiz');
        await primary.scrollIntoViewIfNeeded();
        await expect(primary).toHaveCSS('animation-name', 'arrive');
        for (const [kind, target] of [
            ['primary', primary],
            ['secondary', secondary],
        ]) {
            const idle = await actionStyle(target);
            await target.hover();
            const hover = await actionStyle(target);
            expect(idle.shift).toBe('none');
            expect(hover.shift).not.toBe('none');
            expect(hover.easing).toContain('transform');
            if (kind === 'primary') expect(hover.background).not.toBe(idle.background);
            else expect(hover.decoration).toBe('underline');
            if (path === 'index') reference[kind] = { idle, hover };
            else expect({ idle, hover }, path + ' ' + kind).toEqual(reference[kind]);
        }
    }
    await page.mouse.move(0, 0);
    await page.keyboard.press('Tab');
    for (const [kind, selector] of [
        ['primary', 'a.primary-btn'],
        ['secondary', '.action-links .action-link'],
    ]) {
        const target = page.locator(selector);
        await target.focus();
        await expect(target).toBeFocused();
        expect(await actionStyle(target)).toEqual(reference[kind].hover);
    }
});

test('phone actions keep their gutters and respect reduced motion and disabled states', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
    for (const path of ['index', 'improve', 'contribute']) {
        await page.goto('/' + path + '.html');
        const bounds = await page.locator('header').boundingBox();
        const link = page.locator('.action-links .action-link').last();
        await link.hover();
        const row = await link.boundingBox();
        expect(row.x).toBeCloseTo(bounds.x);
        expect(row.width).toBeCloseTo(bounds.width);
        expect(row.height).toBeGreaterThanOrEqual(44);
        expect((await actionStyle(link)).shift).toBe('none');
        const primary = page.locator('a.primary-btn');
        await primary.hover();
        expect(await actionStyle(primary)).toMatchObject({ entrance: 'none', shift: 'none' });
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/quiz.html');
    const start = page.locator('#skip-commitment-btn');
    await page.mouse.move(0, 0);
    const touch = { pointerType: 'touch', isPrimary: true };
    await start.dispatchEvent('pointerdown', touch);
    const pressed = await actionStyle(start);
    expect(pressed.shift).not.toBe('none');
    await start.dispatchEvent('pointercancel', touch);
    expect((await actionStyle(start)).shift).toBe('none');
    await start.hover();
    const enabled = await actionStyle(start);
    expect(pressed.shift).toBe(enabled.shift);
    await start.click();
    const next = page.locator('#next-btn');
    await next.hover();
    expect((await actionStyle(next)).shift).toBe('none');
    await page.locator('.option-card').first().click();
    await next.hover();
    expect(await actionStyle(next)).toEqual(enabled);
});

test('catalogue search, old bookmarks and copied links work with punctuation and accents', async ({page, baseURL}) => {
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', { value: { writeText: async value => { window.link = value; } } });
    });
    await page.goto('/explore.html?private=1#ash%27arism-occasionalism');
    const entry = page.locator('#asharism-occasionalism');
    await expect(entry).toBeInViewport();
    await expect(entry.locator('h2')).toHaveText("Ash'arism Occasionalism");
    await entry.getByRole('button', {name:'Copy link'}).click();
    await expect.poll(() => page.evaluate(() => window.link)).toBe(baseURL + '/explore.html#asharism-occasionalism');
    const search = page.getByRole('searchbox');
    for (const [query, name] of [
        ['ReNe Descartes','Cartesian Dualism'],
        ['Meditations on First Philosophy','Cartesian Dualism'],
        ['Al Ghazali','Ash\'arism Occasionalism'],
        ['Ash’arism','Ash\'arism Occasionalism'],
        ['Berkeley','Subjective Idealism'],
        ['Śaṃkhya','Samkhya'],
    ]) {
        await search.fill(query);
        await expect(page.locator('.system-card:visible h2')).toHaveText([name]);
    }
    for (const query of ['No Such Philosopher', '哲学', '???']) {
        await search.fill(query);
        await expect(page.locator('#search-status')).toContainText('No matches');
    }
    await page.locator('#clear-search').click();
    await expect(search).toBeFocused();
    await expect(page.locator('.system-card:visible')).toHaveCount(40);
    await expect(page.locator('#zero-ontology a[href*="hedweb"]')).toHaveText('Read on hedweb.com');
    await page.goto('/explore.html#%ZZ');
    await expect(page.locator('.system-card:visible')).toHaveCount(40);
});

test('each comparison selector links directly to its selected system on the map', async ({ page }) => {
    await page.goto('/compare.html?a=deism');
    const links = page.locator('.controls a');
    await expect(links.first()).toHaveAttribute('href', 'map.html?system=deism');
    await expect(links.last()).toBeHidden();
    await page.locator('#system2').selectOption('stoicism');
    await expect(links.last()).toHaveAccessibleName('View on map · Stoicism');
    await page.locator('#system1').selectOption('');
    await expect(links.first()).toBeHidden();
    await expect(links.first()).not.toHaveAttribute('href', /.+/);
    await links.last().click();
    await expect(page.locator('#map-detail h2')).toHaveText('Stoicism');
});

test('comparison survives reload, exposes both statements and handles clipboard failure', async ({page, baseURL}) => {
    await page.setViewportSize({width:320, height:720});
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
    await page.goto('/explore.html#deism');
    await page.locator('#deism').getByRole('link', { name:'Compare', exact:true }).click();
    await expect(page.locator('#system1')).toHaveValue('deism');
    await page.locator('#system2').selectOption('subjective-idealism');
    const rows = page.locator('.comparison-row');
    await expect(rows).toHaveCount(8);
    await rows.first().locator('summary').click();
    await expect(rows.first().locator('.statements')).toBeVisible();
    await page.locator('#differences-only').check();
    const link = baseURL + '/compare.html?a=deism&b=subjective-idealism&differences=1';
    await expect(page).toHaveURL(link);
    await page.reload();
    await expect(page.locator('#differences-only')).toBeChecked();
    await expect(rows).toHaveCount(2);
    await expect(page.locator('#comparison-distance')).toContainText('Distance 2 of 16');
    await expect(page.locator('.similarity-score')).toHaveText('88% Similar');
    for (const [i, id] of ['ontology', 'manifestation'].entries()) {
        const dim = dimensions.find(d => d.id === id);
        const statements = ['Deism', 'Subjective Idealism'].map(name => {
            const system = require('../data/systems.json').find(s => s.name === name);
            return dim.options.find(o => o.value === system.profile[id]).label;
        });
        await expect(rows.nth(i).locator('.statements p')).toHaveText(statements);
        await expect(rows.nth(i).locator('.statements')).toBeVisible();
    }
    await page.locator('#copy-comparison').click();
    await expect(page.getByLabel('Link to copy')).toHaveValue(link);
    await page.locator('#system2').selectOption('deism');
    await expect(page.locator('.empty-state')).toBeVisible();
    await expect(page.getByLabel('Link to copy')).toBeHidden();
    await expect(page.locator('.similarity-score')).toHaveText('100% Similar');
    await page.goto('/compare.html?a=__proto__&b=ash%27arism-occasionalism&private=xyz');
    await expect(page.locator('#comparison-notice')).toBeVisible();
    await expect(page.locator('#system1')).toHaveValue('');
    await expect(page.locator('#system2')).toHaveValue('asharism-occasionalism');
    await expect(page.locator('#comparison-view')).toBeHidden();
    await expect(page).toHaveURL(baseURL + '/compare.html?b=asharism-occasionalism');
});

test('comparison keeps the system, position and statement together across layouts', async ({ page }) => {
    await page.goto('/compare.html?a=deism&b=subjective-idealism&differences=1');
    const row = page.locator('.comparison-row').first();
    const panels = row.locator('.statements section');
    await expect(row.locator('.dimension-name')).toHaveText('Ontology');
    await expect(row.locator('.comparison-question')).toContainText(dimensions.find(d => d.id === 'ontology').question);
    await expect(row.locator('.position-relation')).toHaveText('Adjacent');
    await expect(panels.locator('.system-label')).toHaveText(['Deism', 'Subjective Idealism']);
    await expect(panels.locator('h3')).toHaveText(['Dualism', 'Idealism']);
    const markers = row.locator('.position-diagram circle');
    // Dualism and Idealism occupy the top and right corners in How it works.
    await expect(markers.first()).toHaveAttribute('cy', '5');
    await expect(markers.last()).toHaveAttribute('cx', '35');
    for (const width of [1280, 390, 320]) {
        await page.setViewportSize({ width, height: 844 });
        const [a, b] = await panels.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
        if (width === 1280) {
            expect(a.top).toBe(b.top);
            expect(a.right).toBeLessThanOrEqual(b.left);
        } else {
            expect(a.left).toBe(b.left);
            expect(a.bottom).toBeLessThanOrEqual(b.top);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    await row.locator('summary').press('Enter');
    await expect(row.locator('.pair-preview strong')).toHaveText(['Dualism', 'Idealism']);
    await expect(row.locator('.pair-preview')).toBeVisible();
    await expect(row.locator('.statements')).toBeHidden();
    await row.locator('summary').press('Space');
    await expect(row.locator('.statements')).toBeVisible();
    await expect(row.locator('.pair-preview')).toBeHidden();
});

test('a tie opens catalogue and comparison in new tabs without losing the selected result', async ({page, baseURL}) => {
    await finishQuiz(page, twoWay, 'Classical Theism');
    await page.locator('#result-choices button').last().click();
    await expect(page.locator('#result-differences')).toContainText('Ontology and Manifestation');
    await page.locator('#result-breakdown summary').filter({ hasText: 'Ontology' }).click();
    for (const [source, path, selector] of [
        ['#result-profile', 'explore.html#subjective-idealism', '#subjective-idealism'],
        ['#result-map', 'map.html?system=subjective-idealism', '.anchor[aria-label="Subjective Idealism"]'],
        ['#result-compare', 'compare.html?a=subjective-idealism&b=deism&differences=1', '.comparison-row[open]'],
        ['#result-breakdown details[open] a', 'contribute.html?system=subjective-idealism&dimension=ontology#classification', '#review-issue'],
    ]) {
        const popup = page.waitForEvent('popup');
        await page.locator(source).click();
        const tab = await popup;
        await expect(tab).toHaveURL(baseURL + '/' + path);
        await expect(tab.locator(selector).first()).toBeVisible();
        await tab.close();
        await expect(page.locator('#result-name')).toHaveText('Subjective Idealism');
        await expect(page.locator('#result-score')).toHaveText('94% similarity');
        await expect(page.locator('#result-breakdown li')).toHaveCount(8);
    }
    await page.locator('#show-next-btn').click();
    const partner = page.locator('#result-partner');
    await expect(partner.locator('option')).toHaveCount(2);
    const second = await partner.locator('option').last().getAttribute('value');
    await partner.selectOption(second);
    await expect(page.locator('#result-compare')).toHaveAttribute('href', new RegExp('&b=' + second + '&differences=1$'));
    await page.locator('#show-commitment-btn').click();
    await expect(page.locator('#compare-system')).toHaveAttribute('href','compare.html?a=classical-theism');
    await expect(page.locator('#result-map')).toHaveAttribute('href','map.html?system=classical-theism');
    await expect(page.locator('#result-compare')).toBeHidden();
});

test('suggestions prefill only known public classifications and require a separate review', async ({page}) => {
    await page.goto('/explore.html#deism');
    await page.locator('#deism').getByText('Suggest a correction').click();
    await expect(page.locator('#correction-system')).toHaveValue('deism');
    await expect(page.locator('#review-issue')).toBeHidden();
    await page.locator('#correction-dimension').selectOption('ontology');
    await page.reload();
    await expect(page.locator('#current-position')).toContainText('Deism · Ontology · Dualism');
    await page.goto('/dimensions.html#manifestation');
    await page.locator('#manifestation').getByText('Suggest a correction').click();
    await expect(page.locator('#correction-dimension')).toHaveValue('manifestation');
    await page.locator('#correction-system').selectOption('subjective-idealism');
    await expect(page.locator('#current-position')).toContainText('Constructivism');
    await page.goto('/contribute.html?system=deism&dimension=ontology&answers=PRIVATE&commitment=PRIVATE&body=PRIVATE#classification');
    const draft = page.locator('#review-issue');
    await expect(draft).toBeVisible();
    const url = new URL(await draft.getAttribute('href'));
    expect(url.origin + url.pathname).toBe('https://github.com/awjuliani/metaphysics-quiz/issues/new');
    expect(url.searchParams.get('body')).toContain('v' + require('../release.json').version);
    expect(url.searchParams.get('body')).toContain('Deism · Ontology · Dualism');
    expect(url.searchParams.get('body')).toContain(await page.locator('#current-statement').innerText());
    expect(url.href).not.toContain('PRIVATE');
    await expect(draft).toHaveAttribute('rel', /noreferrer/);
    await page.goto('/contribute.html?system=bogus&dimension=unknown');
    await expect(draft).toBeHidden();
    await expect(page.locator('#correction-system')).toHaveValue('');
});
