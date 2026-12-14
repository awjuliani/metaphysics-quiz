const {test, expect} = require('@playwright/test');
const {archiveReport} = require('../scripts/ai-archive');
const {publicReport, publicFiles} = require('../scripts/ai-publication');
const {simulation} = require('./ai-fixture');
const dimensions = require('../data/dimensions.json');
const archive = '/llm_results.html';
const opus = 'claude-opus-4.6';
const profile = archive + '?model=' + opus;

test.beforeEach(async ({page, baseURL}) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('close', () => expect(errors).toEqual([]));
    await page.route('**/*', route => new URL(route.request().url()).origin === baseURL ?
        route.continue() : route.abort());
});

test('the index preserves ties and direct denominators, with links to every evaluated profile', async ({page}) => {
    await page.goto(archive);
    const data = publicReport();
    const total = data.series.reduce((n, s) => n + s.summary.validQuizzes, 0);
    await expect(page.locator('#archive-size')).toHaveText(data.models.length + ' models · ' + total + ' quiz runs · 40 systems');
    const rows = page.locator('.ai-index-row');
    await expect(rows).toHaveCount(data.series.length);
    await expect(rows.filter({hasText: 'DeepSeek'})).toContainText('4 / 17');
    await expect(rows.filter({hasText: 'Grok'})).toContainText('12 / 18');
    const qwen = rows.filter({hasText: 'Qwen3 Max'});
    await expect(qwen).toContainText('76.56% each');
    await qwen.click();
    await expect(page.locator('.ai-findings dd').first().locator('a')).toHaveText([
        'Holographic Monism', 'Transcendental Empiricism',
    ]);
    await expect(page.locator('.ai-findings dd')).toHaveCount(3);
    await expect(page.locator('.ai-findings dd').nth(1)).toContainText('7 / 20 runs, including ties');
    await page.locator('[data-view=compare]').click();
    await expect(page.getByLabel('First model')).toHaveValue('qwen3-max');
});

test('all archived quotes retain their own wording, system and run, including minority choices', async ({page}) => {
    let checked = 0;
    for (const series of archiveReport().series) {
        const runs = series.runs.filter(r => r.direct.status === 'valid' && r.direct.explanation);
        await page.goto(archive + '?model=' + series.version + '&run=' + runs[0].replicate);
        const displayed = await page.locator('.ai-quote').evaluate((figure, count) => {
            const next = figure.querySelector('[aria-label="Next explanation"]');
            return Array.from({length: count}, () => {
                const fields = [
                    figure.querySelector('blockquote').textContent,
                    figure.querySelector('a').hash,
                    Number(new URL(location.href).searchParams.get('run')),
                    figure.querySelector('figcaption').textContent.split('run ').pop(),
                ];
                next.click();
                return fields;
            });
        }, runs.length);
        expect(displayed).toEqual(runs.map(r => [
            '“' + r.direct.explanation + '”', '#' + r.direct.system, r.replicate, String(r.replicate),
        ]));
        checked += displayed.length;
    }
    expect(checked).toBe(155);
    await page.getByRole('button', {name: 'Next explanation'}).click();
    const quote = await page.locator('blockquote').textContent();
    await page.reload();
    await expect(page.locator('blockquote')).toHaveText(quote);
    await page.getByRole('button', {name: 'Previous explanation'}).click();
    await expect(page.locator('blockquote')).not.toHaveText(quote);
});

test('all eight tetralemmas can be previewed, pinned and expanded without moving the grid', async ({page}) => {
    await page.goto(profile);
    const tiles = page.locator('.ai-tile');
    await expect(tiles.locator('.ai-tetra:visible')).toHaveCount(8);
    await expect(tiles.nth(6).locator('.ai-share')).toHaveText('45% each');
    await expect(tiles.nth(6).locator('.ai-tetra .dominant')).toHaveCount(2);
    const tile = tiles.first();
    const height = await tile.evaluate(el => el.offsetHeight);
    await tile.hover();
    await expect(tile.locator('.ai-splits')).toBeVisible();
    await expect(tile.locator('.ai-option > span:last-child')).toHaveText(['20%', '0%', '0%', '80%']);
    await tile.click();
    await page.mouse.move(0, 0);
    await expect(tile).toHaveAttribute('aria-pressed', 'true');
    await expect(tile.locator('.ai-splits')).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(tiles.nth(1)).toBeFocused();
    await page.keyboard.press('Space');
    await expect(tiles.nth(1)).toHaveAttribute('aria-pressed', 'true');
    await expect(tiles.nth(1).locator('.ai-splits')).toBeVisible();
    await page.keyboard.press('Space');
    await expect(tiles.nth(1).locator('.ai-face')).toBeVisible();
    await expect(tiles.nth(1)).toBeFocused();
    await page.locator('.ai-toggle').click();
    await expect(tiles.locator('.ai-option:visible')).toHaveCount(32);
    expect(await tile.evaluate(el => el.offsetHeight)).toBe(height);
    await page.locator('.ai-toggle').click();
    await expect(tiles.locator('.ai-face:visible')).toHaveCount(8);
});

test('scores distinguish unavailable choices from zero, and keep the selected catalogue and ordering', async ({page}) => {
    await page.goto(archive + '?model=claude-opus-4.5');
    await page.getByRole('link', {name: 'All 40 scores'}).click();
    const rows = page.locator('.ai-scores tbody tr');
    await expect(rows).toHaveCount(40);
    const direct = rows.locator('td:last-child');
    await expect(direct.filter({hasText:'—'})).toHaveCount(6);
    await expect(direct.filter({hasText:/^0\/20$/})).toHaveCount(33);
    await page.getByRole('button', {name:'Direct', exact:true}).click();
    await expect(rows.first()).toContainText('Process Philosophy');
    await expect(direct.last()).toHaveText('—');
    await page.getByLabel('Scoring catalogue').selectOption('original');
    await expect(rows).toHaveCount(34);
    await expect(direct.filter({hasText:'—'})).toHaveCount(0);
    await page.getByRole('button', {name:'First', exact:true}).click();
    await page.reload();
    await expect(rows).toHaveCount(34);
    await expect(page.locator('th[aria-sort=descending]')).toHaveText('First');
    await page.goto(profile + '&view=scores');
    await expect(rows).toHaveCount(40);
    await expect(page.getByLabel('Scoring catalogue')).toBeHidden();
});

test('comparison keeps the two sides distinct and carries open dimensions across selections', async ({page}) => {
    await page.goto(archive + '?view=compare');
    await expect(page.locator('.ai-comparison [role=status]')).toContainText('7 of 8');
    await expect(page.locator('.ai-comparison-axis')).toHaveCount(8);
    await page.locator('#ontology summary').click();
    const options = page.locator('#ontology .ai-option');
    await expect(options.last().locator('span').filter({hasText:/^\d+%$/})).toHaveText(['100%', '80%']);
    const first = page.getByLabel('First model');
    const second = page.getByLabel('Second model');
    await first.selectOption('qwen3-max');
    await expect(second.locator('option:disabled')).toHaveAttribute('value','qwen3-max');
    await second.selectOption('deepseek-chat-v3.1');
    await expect(options.first()).toBeVisible();
    await expect(page).toHaveURL(/view=compare&a=qwen3-max&b=deepseek-chat-v3.1$/);
    await page.reload();
    await expect(first).toHaveValue('qwen3-max');
    await expect(second).toHaveValue('deepseek-chat-v3.1');
    await expect(page.locator('.ai-pair-row').nth(2)).toContainText('4 / 17');
    await page.goto(archive + '?view=compare&a=gpt-5.1&b=gpt-5.1');
    await expect(first).toHaveValue('gpt-5.1');
    await expect(second).not.toHaveValue('gpt-5.1');
});

test('history follows release order, keeps ties and scales to five columns on a small phone', async ({page}) => {
    await page.goto(archive + '?view=history');
    const tables = page.locator('.ai-history');
    const versions = tables.first().locator('thead a');
    await expect(tables).toHaveCount(3);
    await expect(versions).toHaveText(['4.5', '4.6']);
    await expect(tables.first().locator('.ai-winner')).toHaveText(['85.00% (highest)', '76.25% (highest)']);
    await expect(tables.last().locator('.ai-winner')).toHaveCount(2);
    await expect(page.locator('#llm-container')).toContainText('question wording and direct-choice menus');
    const data = archiveReport();
    for (let i = 7; i <= 9; i++) {
        const version = 'claude-opus-4.' + i;
        data.models.unshift({...data.models.find(m => m.version === opus), version,
            label: 'Claude Opus 4.' + i, releaseOrder: i - 4});
        data.series.unshift({...data.series.find(s => s.version === opus), version});
    }
    await page.route('**/data/ai-v1.json', r => r.fulfill({json:data}));
    await page.reload();
    await expect(versions).toHaveText(['4.5', '4.6', '4.7', '4.8', '4.9']);
    for (const width of [1280, 768, 390, 320]) {
        await page.setViewportSize({width, height: 800});
        expect(await tables.evaluateAll(nodes => nodes.every(table => {
            const header = [...table.querySelectorAll('thead th')].slice(1);
            return [...table.tBodies[0].rows].every(row => [...row.querySelectorAll('td')].every((cell,i) =>
                cell.scrollWidth <= cell.clientWidth + 1 &&
                Math.abs(cell.getBoundingClientRect().x - header[i].getBoundingClientRect().x) <= 1));
        }))).toBe(true);
    }
    await versions.first().click();
    await expect(page.getByRole('heading', {name: 'Claude Opus 4.5', exact: true})).toBeVisible();
});

test('history can follow any answer or system without losing the original direct menu', async ({page}) => {
    await page.setViewportSize({width:320, height:720});
    await page.goto(archive + '?view=history');
    await page.locator('.ai-follow summary').click();
    const picker = page.getByLabel('Dimension or system');
    await expect(picker.locator('option')).toHaveCount(48);
    await picker.selectOption('divinity');
    await expect(page).toHaveURL(/track=divinity/);
    await page.reload();
    const table = page.locator('.ai-follow table');
    await expect(table.locator('tbody tr')).toHaveCount(4);
    const row = table.locator('tr').filter({hasText:'Panentheism'});
    await expect(row.locator('.ai-ratio')).toHaveText(['20/20', '11/20']);
    await expect(row.locator('td').last()).toContainText('55%');
    await picker.selectOption('hermeticism');
    await expect(table.locator('tbody tr')).toHaveCount(3);
    await expect(table.locator('tr').last().locator('td')).toHaveText(['—', '0 / 20']);
    await picker.selectOption('transcendental-empiricism');
    await expect(table.locator('tr').nth(1).locator('td')).toHaveText(['78.75%', '76.25%']);
    await expect(table.locator('tr').nth(2).locator('td')).toHaveText(['0 / 20', '1 / 20']);
    await page.locator('.ai-follow summary').click();
    await expect(page).not.toHaveURL(/track=/);
});

test('a recorded repeat and an undated third release survive generation, sorting and deep links', async ({page}) => {
    const source = archiveReport();
    const model = source.models.find(m => m.version === opus);
    const [repeat] = simulation(model, source.series.find(s => s.version === opus)).series;
    const version = 'opus-test';
    const third = {...model, version, releaseOrder:3, label:'Claude Opus Test', model:'test/third', releasedOn:null};
    const runs = structuredClone(repeat.runs.slice(0, 3));
    runs[0].answers = null;
    runs[1].direct = {status:'missing', system:null};
    runs[2].direct = {status:'invalid', system:null};
    const data = archiveReport({models:[third], series:[{...repeat, version, runs}, {...repeat, study:'repeat'}]});
    data.series.reverse();
    data.models.reverse();
    await page.route('**/data/ai-v1.json', r => r.fulfill({json:data}));
    await page.goto(archive + '?view=history');
    await expect(page.locator('#archive-size')).toContainText('9 models · 182 quiz runs');
    const heads = page.locator('.ai-history').first().locator('thead a');
    await expect(heads).toHaveText(['4.5', '4.6·1', '4.6·2', 'Test']);
    await expect(heads.nth(2)).toHaveAttribute('href', /repeat/);
    await expect(page.locator('.ai-sources')).toContainText('Protocol reference-1');
    await expect(page.locator('.ai-history').last().locator('td')).toHaveText([
        '20 / 20 (highest)', '20 / 20 (highest)', '20 / 20 (highest)', '1 / 1 (highest)',
    ]);
    await page.getByRole('link', {name: 'Compare all dimensions'}).click();
    await expect(page.getByLabel('First model')).toHaveValue('claude-opus-4.5');
    await expect(page.getByLabel('Second model')).toHaveValue(version);
    await expect(page.locator('.ai-pair-row').nth(2)).toContainText('1 / 1 valid picks');
    await page.getByLabel('Second model').selectOption(opus + '/repeat/reference');
    await page.reload();
    await expect(page.locator('.ai-sources')).toContainText('4.6·2');
    await page.goto(profile + '&run=1');
    await expect(page.locator('figcaption')).toContainText('Direct response, run 1');
    await expect(page.locator('main h2:visible')).toContainText('archive-40');
});

test('a study with only direct responses cannot hide the archive or produce fictitious quiz scores', async ({page}) => {
    const source = archiveReport();
    const model = source.models.find(m => m.version === opus);
    const [study] = simulation(model, source.series.find(s => s.version === opus)).series;
    study.runs = [{...study.runs[0], answers:null}];
    const data = archiveReport({series:[study]});
    await page.route('**/data/ai-v1.json', r => r.fulfill({json:data}));
    await page.goto(archive);
    await expect(page.locator('.ai-index-row')).toHaveCount(9);
    await page.locator('.ai-index-row').filter({hasText:'simulation'}).click();
    await expect(page.locator('.ai-findings dd')).toHaveText([
        'No valid quizzes', 'No valid quizzes', 'Process Philosophy1 / 1 valid picks',
    ]);
    await expect(page.locator('.ai-tile')).toHaveCount(0);
    await page.getByRole('link', {name:'All 40 scores'}).click();
    const process = page.locator('.ai-scores tbody tr').filter({hasText:'Process Philosophy'});
    await expect(process.locator('td')).toHaveText(['—','—','1/1']);
    await page.locator('[data-view=compare]').click();
    await expect(page.locator('.ai-comparison [role=status]')).toContainText('need valid quizzes');
    await page.locator('#divinity summary').click();
    await expect(page.locator('#divinity .ai-option > span:nth-child(2)')).toHaveText(['—','—','—','—']);
    await page.goto(archive + '?view=history&track=divinity');
    await expect(page.locator('.ai-follow td:last-child')).toHaveText(['—','—','—','—']);
    await expect(page.locator('main')).not.toContainText(/NaN|undefined|Infinity|0\/0/);
});

test('every visible score and answer percentage agrees with the individual archive runs', async ({page}) => {
    for (const series of archiveReport().series) {
        const {runs, version} = series;
        await page.goto(archive + '?model=' + version);
        await page.locator('.ai-toggle').click();
        const answers = await page.locator('.ai-tile .ai-option').evaluateAll(rows =>
            rows.map(row => [row.firstChild.textContent, row.lastChild.textContent]));
        expect(answers).toEqual(dimensions.flatMap(dim => dim.options.map(({value}) =>
            [value, runs.filter(r => r.answers[dim.id] === value).length * 5 + '%'])));
        await page.getByRole('link', {name:'All 40 scores'}).click();
        const valid = runs.filter(r => r.direct.status === 'valid');
        for (const mode of series.summary.original ? ['common', 'original'] : ['common']) {
            if (mode === 'original') await page.getByLabel('Scoring catalogue').selectOption(mode);
            const rows = page.locator('.ai-scores tbody tr');
            const systems = Object.keys(runs[0][mode].distances);
            await expect(rows).toHaveCount(systems.length);
            const actual = await rows.evaluateAll(nodes => Object.fromEntries(nodes.map(row => [
                row.querySelector('a').hash.slice(1), [...row.querySelectorAll('td')].map(td => td.textContent),
            ])));
            for (const system of systems) {
                const values = runs.map(r => 100 - r[mode].distances[system] * 6.25);
                const mean = values.reduce((a,b) => a+b) / runs.length;
                const spread = Math.sqrt(values.reduce((n,x) => n + (x - mean) ** 2, 0) / runs.length);
                const first = runs.filter(r => r[mode].leaders.includes(system)).length;
                const direct = valid.filter(r => r.direct.system === system).length;
                const offered = Object.hasOwn((runs[0].original || runs[0].common).distances, system);
                expect(actual[system], [version, mode, system].join(' ')).toEqual([
                    mean.toFixed(2) + '% ± ' + spread.toFixed(2), first + '/' + runs.length,
                    offered ? direct + '/' + valid.length : '—',
                ]);
            }
        }
    }
});

test('reviewed studies show dates, protocol, independent counts and only approved plain-text quotes', async ({page}) => {
    const data = archiveReport();
    const model = data.models.find(m => m.version === opus);
    const [s] = simulation(model, data.series.find(s => s.version === opus)).series;
    s.study = 'reviewed-test';
    s.runs = s.runs.slice(0, 2);
    s.runs[1].answers = null;
    const reviewed = archiveReport({series:[s]});
    const latest = reviewed.series.at(-1);
    latest.collection = {provider:'example'};
    latest.runs[0].direct.explanation = '<b>Exact wording</b>';
    await page.route('**/data/ai-v1.json', r => r.fulfill({json:reviewed}));
    for (const width of [1280, 320]) {
        await page.setViewportSize({width, height:800});
        await page.goto(archive + '?model=' + opus + '/reviewed-test/reference');
        await expect(page.locator('.ai-record')).toContainText('2026-12-13');
        await expect(page.locator('.ai-record')).toContainText('Protocol reference-1');
        await expect(page.locator('.ai-record')).toContainText('1 of 2 explanations published');
        await expect(page.locator('blockquote')).toHaveText('“<b>Exact wording</b>”');
        await expect(page.locator('blockquote b')).toHaveCount(0);
        await expect(page.locator('.ai-tile')).toHaveCount(8);
        await expect(page.locator('figcaption')).toContainText('run 1');
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        await page.click('[data-view=method]');
        await expect(page.locator('#recorded-size')).toHaveText('1 completed quiz · 2 valid direct choices');
        await expect(page.locator('#recorded-reference')).toBeVisible();
        await expect(page.locator('#recorded-randomized')).toBeHidden();
    }
});

test('both Method downloads are identical to the verified offline exports', async ({page}) => {
    await page.goto(archive + '?view=method');
    const files = publicFiles();
    const links = page.locator('#ai-method a[download]');
    await expect(links).toHaveCount(2);
    for (const link of await links.all()) {
        const href = await link.getAttribute('href');
        const response = await page.request.get('/' + href);
        expect(await response.text()).toBe(files[href]);
    }
});

test.describe('touch interactions', () => {
    test.use({hasTouch: true, isMobile: true, reducedMotion:'reduce', colorScheme:'dark'});
    test('small screens keep all columns in view and tap toggles the answer breakdown', async ({page}) => {
        for (const width of [320, 390]) {
            await page.setViewportSize({width, height: 750});
            await page.goto(profile);
            const tile = page.locator('.ai-tile').first();
            await tile.tap();
            await expect(tile.locator('.ai-splits')).toBeVisible();
            await tile.tap();
            await expect(tile.locator('.ai-face')).toBeVisible();
            await page.locator('[data-view=compare]').tap();
            await page.getByLabel('First model').selectOption('gemini-3-pro-preview');
            await page.locator('#character summary').tap();
            const options = page.locator('#character .ai-option');
            await expect(options).toHaveCount(4);
            const centers = await options.first().evaluate(row => [...row.children].map(node => {
                const box = node.getBoundingClientRect();
                return box.x + box.width / 2;
            }));
            expect(centers[1]).toBeLessThan(centers[0]);
            expect(centers[2]).toBeGreaterThan(centers[0]);
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
            expect((await page.locator('.ai-selectors').boundingBox()).y).toBeCloseTo(0);
        }
    });
});
