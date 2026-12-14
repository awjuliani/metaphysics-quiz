const {test, expect, twoWay, fixtures, dimensions, finishQuiz} = require('./browser');
const {current, publicLeaderboard, emptyTotals, summarize, units} = require('../scripts/community');
const archive = require('../data/first-matches-v1.json');

const key = 'metaphysics:leaderboard:v1.9-40';
const toggle = '#participation input';
const last = '#participation-final input';

// A synthetic two-way tie on top of the archive. In the split test only,
// use the original counts as a stand-in for a reviewed historical estimate.
function tiedBoard(split = false) {
    const totals = emptyTotals(current.series);
    totals.total = totals.alphabetical.deism = totals.tied = 1;
    for (const id of ['deism','zoroastrianism']) {
        totals.rows[id].creditUnits = units / 2;
        totals.rows[id].shared = 1;
    }
    const creditUnits = Object.fromEntries(Object.entries(archive.counts).map(([id,n]) => [id,n * units]));
    const policy = split ? {mode:'split', estimate:{id:'test', asOf:archive.asOf, creditUnits}} : undefined;
    return {...publicLeaderboard(summarize(emptyTotals()), policy, summarize(totals)), updatedThrough:'2026-12-14'};
}

// Supply the preview configuration on the test origin. No external requests.
async function preview(context, handler) {
    await context.route(/\/(quiz|leaderboard)\.html$/, async route => {
        const response = await route.fetch();
        const body = (await response.text()).replace('</head>', '<meta name="community-api" content="/v1"></head>');
        await route.fulfill({response, body});
    });
    await context.route('**/v1/*', handler);
}

async function answer(page, fixture = twoWay) {
    await page.click('#skip-commitment-btn');
    for (const [i, dim] of dimensions.entries()) {
        await page.locator('[data-value="' + fixture.answers[dim.id] + '"]').click();
        if (i < dimensions.length-1) await page.click('#next-btn');
    }
}

test('default-on switch is reversible at setup or before finishing, and off persists', async ({page,context}) => {
    const requests = [];
    await preview(context, route => {
        requests.push(route.request().url());
        return route.abort();
    });
    await page.setViewportSize({width:320,height:780});
    await page.goto('/quiz.html');
    await expect(page.locator(toggle)).toBeChecked();
    await expect(page.locator('#contribution-note')).toHaveText(
        'When you finish, we send your closest matches and a random receipt once per browser for this edition. Your answers stay here.');
    await page.locator(toggle).uncheck();
    await answer(page);
    await expect(page.locator(last)).not.toBeChecked();
    await page.locator(last).check();
    await page.click('#back-btn');
    await page.click('#next-btn');
    await expect(page.locator(last)).toBeChecked();
    await page.locator(last).uncheck();
    await page.click('#next-btn');
    await expect(page.locator('#contribution-status')).toContainText('stays on this device');
    await expect(page.locator('#community-standing')).toBeEmpty();
    await expect(page.locator('#community-link')).toHaveAttribute('href', 'leaderboard.html#deism');
    await page.reload();
    await expect(page.locator(toggle)).not.toBeChecked();
    expect(await page.evaluate(k => localStorage.getItem(k), key)).toBeNull();
    expect(requests).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('only finishing sends the complete tied result once, without answers or commitment', async ({page,context}) => {
    const requests = [];
    const reads = [];
    await preview(context, route => {
        if (route.request().method() === 'GET') {
            reads.push(new URL(route.request().url()).pathname);
            return route.fulfill({json:tiedBoard()});
        }
        requests.push(route.request().postDataJSON());
        return route.fulfill({json:{status:'accepted'}});
    });
    await finishQuiz(page, twoWay, 'Classical Theism');
    await expect(page.locator('#contribution-status')).toContainText('was added');
    const standing = page.locator('#community-standing');
    await expect(standing).toHaveText('Tied for #21 of 40 · 17 of 981 results (1.7%)');
    await page.locator('#result-choices').getByText('Zoroastrianism').click();
    await expect(standing).toHaveText('Tied for #34 of 40 · 7 of 981 results (0.7%)');
    await page.locator('#share-selected').check();
    await expect(page.locator('#share-text')).toContainText('Zoroastrianism');
    await expect(page.locator('#share-text')).not.toContainText('981');
    await page.getByRole('button',{name:'Your commitment'}).click();
    await expect(page.locator('#community-link')).toHaveAttribute('href','leaderboard.html#classical-theism');
    await expect(standing).toContainText('23 of 981');
    await page.getByRole('button',{name:'Furthest'}).click();
    await expect(page.locator('#community-link')).toHaveAttribute('href','leaderboard.html#eleatic-monism');
    await page.reload();
    await expect(page.locator('#participation-reminder')).toContainText('already contributed');
    await expect(page.locator(toggle)).toBeHidden();
    await answer(page);
    await expect(page.locator(last)).toBeHidden();
    await page.click('#next-btn');
    await expect(page.locator('#result-title')).toBeVisible();
    await expect(standing).toBeEmpty();
    expect(reads).toEqual(['/v1/leaderboard']);
    expect(requests).toEqual([{series:'community-v1-9', receipt:expect.stringMatching(/^[a-f0-9-]{36}$/),
        leaders:['deism','zoroastrianism']}]);
    expect(await page.evaluate(k => localStorage.getItem(k), key)).toBe('accepted');
});

test('two tabs finishing different quizzes reserve one contribution', async ({page,context}) => {
    const receipts = [];
    await preview(context, route => {
        if (route.request().method() === 'GET') return route.fulfill({json:tiedBoard()});
        receipts.push(route.request().postDataJSON().receipt);
        return route.fulfill({json:{status:'accepted'}});
    });
    const other = await context.newPage();
    await Promise.all([page,other].map(p => p.goto('/quiz.html')));
    await Promise.all([answer(page),answer(other,fixtures[0])]);
    await Promise.all([page,other].map(p => p.click('#next-btn')));
    await expect.poll(() => page.evaluate(k => localStorage.getItem(k),key)).toBe('accepted');
    await Promise.all([page,other].map(p => expect(p.locator('#result-title')).toBeVisible()));
    expect(receipts).toHaveLength(1);
});

test('lost acknowledgement resolves by receipt, without submitting a retake', async ({page,context}) => {
    const requests = [];
    await preview(context, route => {
        if (route.request().method() === 'GET') return route.fulfill({json:tiedBoard()});
        requests.push(route.request().postDataJSON());
        return route.request().url().endsWith('/resolve') ? route.fulfill({json:{status:'accepted'}}) : route.abort();
    });
    await finishQuiz(page,twoWay);
    await expect(page.locator('#contribution-status')).toContainText('was added');
    await expect(page.locator('#community-standing')).toContainText('17 of 981');
    expect(requests).toHaveLength(2);
    expect(requests[1]).toEqual({series:'community-v1-9',receipt:requests[0].receipt});
});

test('a browser with no persistent storage completes the quiz locally', async ({page,context}) => {
    const requests = [];
    await preview(context, route => {
        requests.push(route.request().url());
        return route.abort();
    });
    await page.addInitScript(() => Object.defineProperty(window,'localStorage',{
        get() { throw new Error('No storage'); },
    }));
    await finishQuiz(page,twoWay);
    await expect(page.locator('#result-title')).toHaveText('2 systems tied for closest');
    await expect(page.locator(toggle)).toBeHidden();
    expect(requests).toEqual([]);
});

test('a direct pause or limit leaves the next quiz eligible, an ambiguous pause keeps its receipt', async ({page,context}) => {
    const paths = [];
    await preview(context, route => {
        paths.push(new URL(route.request().url()).pathname);
        if (paths.length === 2) return route.fulfill({status:429,json:{status:'limited'}});
        if (paths.length === 3) return route.abort();
        return route.fulfill({status:503,json:{status:'paused'}});
    });
    for (let i = 0; i < 2; i++) {
        await finishQuiz(page,twoWay);
        await expect(page.locator('#contribution-status')).toContainText('paused');
        expect(await page.evaluate(k => localStorage.getItem(k), key)).toBeNull();
    }
    await finishQuiz(page,twoWay);
    await expect(page.locator('#contribution-status')).toContainText('confirm');
    expect(await page.evaluate(k => localStorage.getItem(k), key)).toMatch(/^[a-f0-9-]{36}$/);
    expect(paths).toEqual(['/v1/contributions','/v1/contributions','/v1/contributions','/v1/resolve']);
});

test('an outage keeps the receipt pending and never blocks results or the archive', async ({page,context}) => {
    const requests = [];
    await preview(context, route => {
        requests.push(route.request().url());
        return route.fulfill({status:503,json:{status:'unavailable'}});
    });
    await finishQuiz(page,twoWay);
    await expect(page.locator('#contribution-status')).toContainText('confirm');
    await expect(page.locator('#result-title')).toBeVisible();
    await finishQuiz(page,twoWay);
    expect(requests.filter(r => r.endsWith('contributions'))).toHaveLength(1);
    await page.goto('/leaderboard.html');
    await expect(page.locator('#total-count')).toHaveText('980');
    await expect(page.locator('.history-note')).toContainText('unavailable');
});

test('public view applies each historical baseline once and rejects a malformed response', async ({page,context}) => {
    const view = tiedBoard();
    await preview(context, route => route.fulfill({json:view}));
    await page.goto('/leaderboard.html');
    await expect(page.locator('#total-count')).toHaveText('981');
    await expect(page.locator('#archive-date')).toHaveAttribute('datetime','2026-12-14');
    await page.locator('#counting-method summary').click();
    await expect(page.locator('#baseline-note')).toContainText('980 results were recorded through December 13, 2026');
    await expect(page.locator('#baseline-note')).toContainText('earlier editions 980 · v1.9 1');
    await expect(page.locator('#deism .match-count')).toHaveText('17');
    await expect(page.locator('#zoroastrianism .match-count')).toHaveText('7');
    await expect(page.locator('#deism .rank-number')).toHaveText('21');
    await expect(page.locator('#zero-ontology .rank-number')).toHaveText('21');
    await expect(page.locator('.history-note')).toContainText('first alphabetically');
    view.ranked[0].creditUnits++;
    await page.reload();
    await expect(page.locator('#total-count')).toHaveText('980');
    await expect(page.locator('.history-note')).toContainText('unavailable');
});

test('late community data follows the current breakdown and opens the matching row', async ({page,context}) => {
    let release;
    const delay = new Promise(resolve => { release = resolve; });
    const calls = [];
    await preview(context, async route => {
        const request = route.request();
        calls.push(request.method() + ' ' + new URL(request.url()).pathname);
        if (request.method() === 'POST') return route.fulfill({json:{status:'accepted'}});
        await delay;
        return route.fulfill({json:tiedBoard(true)});
    });
    await page.setViewportSize({width:390,height:844});
    await finishQuiz(page,twoWay);
    await expect(page.locator('#contribution-status')).toContainText('was added');
    await page.locator('#result-choices').getByText('Zoroastrianism').click();
    release();
    await expect(page.locator('#community-standing')).toHaveText('#34 of 40 · 7.5 points · 0.8% estimated share');
    const popup = page.waitForEvent('popup');
    await page.locator('#community-link').click();
    const board = await popup;
    await expect(board.locator('#zoroastrianism[aria-current="location"]')).toBeInViewport();
    await expect(board.locator('#count-heading')).toHaveText('Points');
    await expect(board.locator('#zoroastrianism .match-count')).toHaveText('7.5');
    await expect(board.locator('#deism .match-count')).toHaveText('16.5');
    await expect(board.locator('.history-note')).toContainText('estimates');
    await expect(board.locator('#total-count')).toHaveText('981');
    await board.evaluate(() => { location.hash = 'deism'; });
    await expect(board.locator('#deism[aria-current="location"]')).toBeInViewport();
    await expect(board.locator('.rank-row[aria-current]')).toHaveCount(1);
    expect(calls).toEqual(['POST /v1/contributions','GET /v1/leaderboard','GET /v1/leaderboard']);
});

test('a failed stats read never reverses acceptance or substitutes archive numbers on results', async ({page,context}) => {
    const calls = [];
    await preview(context, route => {
        calls.push(route.request().method());
        return route.request().method() === 'POST'
            ? route.fulfill({json:{status:'accepted'}})
            : route.fulfill({json:{...tiedBoard(), updatedThrough:'2026-02-30'}});
    });
    await page.route('**/data/first-matches-v1.json', route => {
        calls.push('archive');
        return route.abort();
    });
    await finishQuiz(page,twoWay);
    await expect.poll(() => calls).toEqual(['POST','GET']);
    await page.locator('#result-choices').getByText('Zoroastrianism').click();
    await expect(page.locator('#community-standing')).toBeEmpty();
    await expect(page.locator('#community-link')).toBeVisible();
    await expect(page.locator('#contribution-status')).toContainText('was added');
    expect(calls).toEqual(['POST','GET']);
});

test('the leaderboard keeps all 40 names, headings and figures aligned on narrow screens', async ({page,context}) => {
    await preview(context, route => route.fulfill({json:tiedBoard()}));
    await page.goto('/leaderboard.html');
    await expect(page.locator('.rank-row')).toHaveCount(40);
    for (const width of [1280,768,390,320]) {
        await page.setViewportSize({width,height:844});
        const layout = await page.evaluate(() => {
            const edges = selector => [...document.querySelectorAll(selector)].map(n => n.getBoundingClientRect().right);
            return {
                width:document.documentElement.scrollWidth,
                counts:new Set(edges('.match-count')).size,
                shares:new Set(edges('.match-percent')).size,
                tracks:new Set(edges('.rank-bar')).size,
                fits:[...document.querySelectorAll('#rankings th, #rankings td')].every(el => el.scrollWidth <= el.clientWidth),
            };
        });
        expect(layout).toEqual({width,counts:1,shares:1,tracks:1,fits:true});
    }
});

test('a prior catalogue receipt stays intact while opt-out follows the browser', async ({page,context}) => {
    await page.addInitScript(() => {
        localStorage.setItem('metaphysics:leaderboard:v1-40','accepted');
        localStorage.setItem('metaphysics:leaderboard:off','1');
    });
    const sent = [];
    await preview(context, route => {
        sent.push(route.request().url());
        return route.abort();
    });
    await page.goto('/quiz.html');
    await expect(page.locator(toggle)).toBeVisible();
    await expect(page.locator(toggle)).not.toBeChecked();
    await answer(page);
    await page.click('#next-btn');
    await expect(page.locator('#contribution-status')).toContainText('stays on this device');
    expect(await page.evaluate(() => localStorage.getItem('metaphysics:leaderboard:v1-40'))).toBe('accepted');
    expect(await page.evaluate(k => localStorage.getItem(k),key)).toBeNull();
    expect(sent).toEqual([]);
});
