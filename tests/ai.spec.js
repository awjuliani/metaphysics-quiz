const {test: base, expect} = require('./browser');
const {archiveReport} = require('../scripts/ai-archive');
const {publicReport, publicFiles, currentReport} = require('../scripts/ai-publication');
const {simulation} = require('./ai-fixture');
const dimensions = require('../data/dimensions.json');
const archive = '/llm_results.html';
const opus = 'claude-opus-4.6';
const profile = archive + '?model=' + opus;
const {original, revised} = require('./roster');
// Only tests that inspect the full export pay for its reconstruction.
const test = base.extend({
    published: [async ({}, use) => use(publicReport()), {scope:'worker'}],
});

function profileId(published, series) {
    return published.series.some(s => s.version === series.version && s.study !== series.study)
        ? [series.version, series.study, series.condition].join('/') : series.version;
}

test('the index preserves ties and direct denominators, with links to every evaluated profile', {tag:'@smoke'}, async ({page}) => {
    await page.goto(archive);
    const rows = page.locator('.ai-index-row');
    await expect(page.getByRole('heading',{level:1})).toHaveText('AI perspectives');
    await expect(page.locator('.ai-index-head span')).toHaveText([
        'Model', 'Closest on average', 'Most frequent match', 'Most frequent selection',
    ]);
    await expect(page.locator('#archive-size')).toHaveText(revised.models + ' models · ' + revised.runs + ' quiz runs · 40 systems');
    await expect(rows).toHaveCount(revised.models);
    await expect(rows.locator('.ai-model').filter({hasText:'GPT-'})).toHaveText(revised.histories.gpt.map(v => 'GPT-' + v + 'OpenAI'));
    await expect(rows.filter({hasText:'Claude Opus 4.7'})).toContainText('13 / 19');
    await expect(page.locator('[data-protocol=revised]')).toHaveAttribute('aria-current','true');
    await page.locator('[data-protocol=original]').click();
    await expect(page.locator('#archive-size')).toHaveText(original.models + ' models · ' + original.runs + ' quiz runs · 40 systems');
    await expect(rows).toHaveCount(original.models);
    await expect(rows.filter({hasText:'GPT-5.5'})).toHaveCount(0);
    await expect(rows.filter({hasText: 'DeepSeek'})).toContainText('4 / 17');
    await expect(rows.filter({hasText: 'Grok'})).toContainText('12 / 18');
    const qwen = rows.filter({hasText: 'Qwen3 Max'});
    await expect(qwen).toContainText('76.56% each');
    await qwen.click();
    await expect(page.locator('.ai-findings dd').first().locator('a')).toHaveText([
        'Bohm’s Implicate Order', 'Transcendental Empiricism',
    ]);
    await expect(page.locator('.ai-findings dd')).toHaveCount(3);
    await expect(page.locator('.ai-findings dd').nth(1)).toContainText('8 / 20 runs, including ties');
    await page.locator('[data-view=compare]').click();
    await expect(page.getByLabel('First model')).toHaveValue('qwen3-max');
});

test('all approved and archived quotes retain their own wording, system and run, including minority choices', async ({page, published}) => {
    let checked = 0;
    for (const series of published.series) {
        const runs = series.runs.filter(r => r.direct.status === 'valid' && r.direct.explanation);
        if (!runs.length) continue;
        const id = profileId(published, series);
        await page.goto(archive + '?model=' + id + '&run=' + runs[0].replicate);
        const displayed = await page.locator('.ai-quote').evaluate((figure, count) => {
            const next = figure.querySelector('[aria-label="Next explanation"]');
            return Array.from({length: count}, () => {
                const fields = [
                    figure.querySelector('blockquote').textContent,
                    figure.querySelector('a').hash,
                    Number(new URL(location.href).searchParams.get('run')),
                    figure.querySelector('figcaption').textContent.split('run ').pop(),
                ];
                if (count > 1) next.click();
                return fields;
            });
        }, runs.length);
        expect(displayed).toEqual(runs.map(r => [
            '“' + r.direct.explanation + '”', '#' + r.direct.system, r.replicate, String(r.replicate),
        ]));
        checked += displayed.length;
    }
    expect(checked).toBe(original.quotes + revised.quotes);
    await page.goto(profile);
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
    await page.getByRole('link', {name: 'View all scores'}).click();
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
    await expect(page.getByLabel('Scoring catalogue')).toBeVisible();
});

test('comparison keeps the two sides distinct and carries open dimensions across selections', async ({page}) => {
    await page.goto(archive + '?protocol=original&view=compare');
    await expect(page.locator('.ai-comparison [role=status]')).toContainText('7 of 8');
    await expect(page.locator('.ai-comparison-axis')).toHaveCount(8);
    await page.locator('#ontology summary').click();
    const options = page.locator('#ontology .ai-option');
    await expect(options.last().locator('span').filter({hasText:/^\d+%$/})).toHaveText(['100%', '80%']);
    const first = page.getByLabel('First model');
    const second = page.getByLabel('Second model');
    await first.selectOption('qwen3-max');
    await expect(second.locator('option:disabled')).toHaveAttribute('value','qwen3-max');
    await second.selectOption('deepseek-chat-v3.1/archive-34/historical');
    await expect(options.first()).toBeVisible();
    await expect(page).toHaveURL(/view=compare&a=qwen3-max&b=deepseek-chat-v3.1%2Farchive-34%2Fhistorical$/);
    await page.reload();
    await expect(first).toHaveValue('qwen3-max');
    await expect(second).toHaveValue('deepseek-chat-v3.1/archive-34/historical');
    await expect(page.locator('.ai-pair-row').nth(2)).toContainText('4 / 17');
    await page.goto(archive + '?view=compare&a=gpt-5.1&b=gpt-5.1');
    await expect(first).toHaveValue('gpt-5.1/archive-34/historical');
    await expect(second).not.toHaveValue('gpt-5.1/archive-34/historical');
});

test('history follows release order, keeps ties and scales to five columns on a small phone', async ({page}) => {
    await page.goto(archive + '?protocol=original&view=history&family=claude-opus');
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
    await page.route('**/data/ai-v1.9.json*', r => r.fulfill({json:data}));
    await page.reload();
    await expect(versions).toHaveText(['4.5', '4.6', '4.7', '4.8', '4.9']);
    const matrix = page.locator('.ai-heatmap');
    await expect(matrix.locator('td a')).toHaveCount(25);
    for (const width of [1280, 768, 390, 320]) {
        await page.setViewportSize({width, height: 800});
        expect(await matrix.evaluate(table =>
            table.parentNode.scrollWidth <= table.parentNode.clientWidth &&
            [...table.querySelectorAll('a')].every(a =>
                a.scrollWidth <= a.clientWidth + 1 && a.clientWidth >= 44 && a.clientHeight >= 44)
        )).toBe(true);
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
    await page.goto(archive + '?protocol=original&view=history&family=claude-opus');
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
    await page.route('**/data/ai-v1.9.json*', r => r.fulfill({json:data}));
    await page.goto(archive + '?protocol=original&view=history&family=claude-opus');
    await expect(page.locator('#archive-size')).toContainText('9 models · 182 quiz runs');
    const heads = page.locator('.ai-history').first().locator('thead a');
    await expect(heads).toHaveText(['4.5', '4.6·1', '4.6·2', 'Test']);
    await expect(heads.nth(2)).toHaveAttribute('href', /repeat/);
    await expect(page.locator('.ai-sources')).toContainText('Protocol reference-1');
    await expect(page.locator('.ai-history').last().locator('td')).toHaveText([
        '20 / 20 (highest)', '20 / 20 (highest)', '20 / 20 (highest)', '1 / 1 (highest)',
    ]);
    await page.getByRole('link', {name: 'Compare 4.5 and Test'}).click();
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
    await page.route('**/data/ai-v1.9.json*', r => r.fulfill({json:data}));
    await page.goto(archive);
    await expect(page.locator('.ai-index-row')).toHaveCount(9);
    await page.locator('.ai-index-row').filter({hasText:'simulation'}).click();
    await expect(page.locator('.ai-findings dd')).toHaveText([
        'No valid quizzes', 'No valid quizzes', 'Process Philosophy1 / 1 valid picks',
    ]);
    await expect(page.locator('.ai-tile')).toHaveCount(0);
    await page.getByRole('link', {name:'View all scores'}).click();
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

test('score and answer displays round correctly for both catalogues and an invalid pick', async ({page, published}) => {
    // Exercise the display paths. The data suite checks the arithmetic for every series.
    for (const [version, condition] of [['qwen3-max','historical'], ['claude-opus-4.6','historical'],
        ['claude-opus-4.7','revised'], ['deepseek-v4.1-flash-1214','revised']]) {
        const series = currentReport(published).series.find(s => s.version === version && s.condition === condition);
        const {summary} = series;
        await page.goto(archive + '?model=' + profileId(published, series));
        if (series.revision) await expect(page.locator('.ai-record')).toContainText(series.revision);
        await page.locator('.ai-toggle').click();
        const answers = await page.locator('.ai-tile .ai-option').evaluateAll(rows =>
            rows.map(row => [row.firstChild.textContent, row.lastChild.textContent]));
        expect(answers).toEqual(dimensions.flatMap(dim => dim.options.map(({value}) =>
            [value, Number((100 * summary.answers[dim.id][value] / summary.validQuizzes).toFixed(1)) + '%'])));
        await page.getByRole('link', {name:'View all scores'}).click();
        for (const mode of summary.previous ? ['common', 'previous', 'original'] : ['common', 'original']) {
            if (mode !== 'common') await page.getByLabel('Scoring catalogue').selectOption(mode);
            const rows = page.locator('.ai-scores tbody tr');
            const systems = summary[mode].systems;
            await expect(rows).toHaveCount(systems.length);
            const actual = await rows.evaluateAll(nodes => Object.fromEntries(nodes.map(row => [
                row.querySelector('a').hash.slice(1), [...row.querySelectorAll('td')].map(td => td.textContent),
            ])));
            for (const {system, mean, deviation, first} of systems) {
                const direct = summary.direct.counts[system];
                expect(actual[system], [version, mode, system].join(' ')).toEqual([
                    mean.toFixed(2) + '% ± ' + deviation.toFixed(2), first + '/' + summary.validQuizzes,
                    direct === undefined ? '—' : direct + '/' + summary.direct.valid,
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
    await page.route('**/data/ai-v1.9.json*', r => r.fulfill({json:reviewed}));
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

test('Method describes and downloads only the selected protocol', async ({page, published}) => {
    await page.goto(archive + '?view=method');
    const files = publicFiles(published);
    for (const protocol of ['revised','original']) {
        if (protocol === 'original') await page.click('[data-protocol=original]');
        await expect(page.locator('#recorded-method')).toBeVisible({visible:protocol === 'revised'});
        await expect(page.locator('#original-method')).toBeVisible({visible:protocol === 'original'});
        const links = page.locator('#ai-method a[download]');
        await expect(links).toHaveCount(2);
        for (const link of await links.all()) {
            const href = await link.getAttribute('href');
            expect(href).toContain('ai-v1.9-' + protocol + '.');
            const response = await page.request.get('/' + href);
            expect(await response.text()).toBe(files[href]);
        }
    }
});

test('protocol follows tabs, comparisons, deep links and switching a model with no counterpart', async ({page}) => {
    await page.goto(archive + '?view=compare');
    const first = page.getByLabel('First model');
    await expect(first.locator('option')).toHaveCount(revised.models);
    await first.selectOption('gpt-5.4');
    await page.click('[data-protocol=original]');
    await expect(first.locator('option')).toHaveCount(original.models);
    await expect(first.locator('option')).not.toContainText(['GPT-5.4']);
    await page.reload();
    await expect(page.locator('[data-protocol=original]')).toHaveAttribute('aria-current','true');
    await page.click('[data-view=models]');
    await page.locator('.ai-index-row').filter({hasText:'Qwen3 Max'}).click();
    await page.click('[data-protocol=revised]');
    await expect(page.locator('.ai-index-row')).toHaveCount(revised.models);
    await page.goto(archive + '?model=gpt-5.1&run=3');
    await expect(page.locator('[data-protocol=original]')).toHaveAttribute('aria-current','true');
    await page.click('[data-protocol=revised]');
    await expect(page.locator('.ai-record')).toContainText('revised-1');
    await page.getByRole('link', {name:'View all scores'}).click();
    await page.click('[data-protocol=original]');
    await expect(page.locator('main h2:visible')).toHaveText('System scores');
    await expect(page.getByLabel('Scoring catalogue')).toBeVisible();
    await page.goto(archive + '?protocol=original&view=history&family=claude-opus&track=divinity');
    await page.click('[data-protocol=revised]');
    await expect(page.getByLabel('Dimension or system')).toHaveValue('divinity');
    await expect(page.locator('main h2:visible')).toHaveText('Claude Opus lineage');
    await page.goto(archive);
    await expect(page.locator('[data-protocol=revised]')).toHaveAttribute('aria-current','true');
});

test('protocol switches follow the visible comparison and history even with a stale model parameter', async ({page}) => {
    await page.goto(archive + '?view=compare&protocol=revised&model=gpt-5.1&a=gpt-5.5&b=claude-opus-4.8');
    const first = page.getByLabel('First model');
    const second = page.getByLabel('Second model');
    await first.selectOption({label:'Claude Opus 4.6'});
    await second.selectOption({label:'GPT-5.1'});
    await page.click('[data-protocol=original]');
    await expect(first.locator('option:checked')).toHaveText('Claude Opus 4.6');
    await expect(second.locator('option:checked')).toHaveText('GPT-5.1');

    await page.goto(archive + '?view=history&family=claude-opus&model=gpt-5.1&track=ontology');
    await expect(page.locator('[data-protocol=revised]')).toHaveAttribute('aria-current', 'true');
    await page.getByLabel('Dimension or system').selectOption('divinity');
    await page.click('[data-protocol=original]');
    await expect(page.getByLabel('Dimension or system')).toHaveValue('divinity');
    await expect(page.locator('main h2:visible')).toHaveText('Claude Opus lineage');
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

test('the lineage link names and opens the first and last versions in the displayed protocol', async ({page}) => {
    await page.goto(archive);
    const nav = page.getByRole('navigation', {name:'AI perspectives'});
    await expect(nav.getByRole('link')).toHaveText(['Models', 'Compare', 'Families', 'Lineage', 'Methodology']);
    await expect(page.getByText('Evaluation protocol', {exact:true})).toBeVisible();
    for (const width of [1280, 721, 390, 375, 320]) {
        await page.setViewportSize({width, height:800});
        expect(await nav.locator('a').evaluateAll(links => new Set(links.map(a => a.offsetTop)).size)).toBe(1);
    }
    for (const [family, versions] of Object.entries(revised.histories)) {
        await page.goto(archive + '?view=history&family=' + family);
        await expect(nav.getByRole('link', {name:'Lineage'})).toHaveAttribute('aria-current','page');
        const headers = page.locator('.ai-history').first().locator('thead a');
        await expect(headers).toHaveText(versions);
        const ids = await headers.evaluateAll(links => links.map(a => new URL(a.href).searchParams.get('model')));
        const name = 'Compare ' + versions[0] + ' and ' + versions.at(-1);
        await page.getByRole('link', {name, exact:true}).click();
        await expect(page.getByLabel('First model')).toHaveValue(ids[0]);
        await expect(page.getByLabel('Second model')).toHaveValue(ids.at(-1));
        await expect(page.locator('[data-protocol=revised]')).toHaveAttribute('aria-current','true');
    }
    await page.goto(archive + '?view=history&protocol=original');
    await page.getByRole('link', {name:'Compare 4.5 and 4.6', exact:true}).click();
    await expect(page.locator('[data-protocol=original]')).toHaveAttribute('aria-current','true');
    await expect(page.getByLabel('Second model')).toHaveValue('claude-opus-4.6/archive-40/historical');
});

test('Lineage compares the four revised GPT profiles and keeps the archive accessible', async ({page}) => {
    await page.goto(archive + '?view=history');
    const matrix = page.locator('.ai-heatmap');
    await expect(page.locator('main h2:visible')).toHaveText('GPT lineage');
    await expect(matrix.locator('thead th[scope=col]')).toHaveText(revised.histories.gpt);
    await expect(matrix.locator('td a')).toHaveText([
        '77.47%','64.19%','64.69%','63.44%',
        '64.19%','93.85%','89.66%','94.94%',
        '64.69%','89.66%','90.23%','90.75%',
        '63.44%','94.94%','90.75%','96.05%',
    ]);
    await expect(page.locator('.ai-history').first().locator('thead a')).toHaveText(revised.histories.gpt);
    await expect(page.locator('.ai-history').last().locator('tr').filter({hasText:'Madhyamaka'}).locator('td'))
        .toHaveText(['1 / 20','0 / 20','8 / 20','0 / 20']);
    for (const width of [1280, 768, 390, 320]) {
        await page.setViewportSize({width,height:760});
        expect(await matrix.evaluate(table => table.parentNode.scrollWidth <= table.parentNode.clientWidth &&
            [...table.querySelectorAll('a')].every(a => a.scrollWidth <= a.clientWidth && a.clientHeight >= 44))).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    const cross = matrix.getByRole('link',{name:/GPT-5.2 and GPT-5.5 .*400 run pairs/});
    await cross.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByLabel('First model')).toHaveValue('gpt-5.2');
    await expect(page.getByLabel('Second model')).toHaveValue('gpt-5.5');
    await page.goBack();
    await matrix.getByRole('link',{name:/Within GPT-5.1 .*190 run pairs/}).click();
    await expect(page.locator('main h2:visible')).toHaveText('GPT-5.1');
    await expect(page.locator('.ai-record')).toContainText('revised-1');
    await expect(page.locator('[data-view=compare]')).toHaveAttribute('href',/gpt-5.2/);
    await page.click('[data-protocol=original]');
    await expect(page.locator('main h2:visible')).toHaveText('GPT-5.1');
    await expect(page.locator('.ai-record')).toHaveCount(0);
    await expect(page.locator('.ai-note')).toContainText('reconstructed');
    await page.click('[data-view=history]');
    await expect(page.locator('main h2:visible')).toHaveText('Claude Opus lineage');
    await expect(matrix.locator('td a')).toHaveText(['90.00%', '75.41%', '75.41%', '71.12%']);
    await page.click('[data-protocol=revised]');
    await expect(matrix.locator('td a')).toHaveCount(revised.histories['claude-opus'].length ** 2);
    await expect(matrix.locator('thead th[scope=col]')).toHaveText(revised.histories['claude-opus']);
});

test('Families shows only one version per family, with profile and comparison links', async ({page}) => {
    await page.goto(archive);
    await page.click('[data-view=families]');
    const matrix = page.locator('.ai-across table');
    await expect(matrix.locator('td a')).toHaveCount(revised.families ** 2);
    await expect(matrix.locator('tbody th .ai-long')).toHaveText(revised.representatives.map(([,label]) => label));
    const pair = matrix.getByRole('link', {name:/Gemini 3.1 Pro Preview and GPT-5.5 .*95.25%/});
    for (const width of [1280, 800, 390, 320]) {
        await page.setViewportSize({width,height:790});
        expect(await matrix.evaluate(t => t.parentNode.scrollWidth <= t.parentNode.clientWidth + 1 &&
            [...t.querySelectorAll('a')].every(a => a.scrollWidth <= a.clientWidth+1 && a.clientHeight >= 44))).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    await pair.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByLabel('First model')).toHaveValue('gemini-3.1-pro-preview');
    await expect(page.getByLabel('Second model')).toHaveValue('gpt-5.5');
    await expect(page.locator('.ai-comparison [role=status]')).toContainText('95.25%');
    await page.goBack();
    await matrix.getByRole('link', {name:/Within Claude Opus 4.8/}).click();
    await expect(page.locator('main h2:visible')).toHaveText('Claude Opus 4.8');
    await page.click('[data-view=families]');
    await page.click('[data-protocol=original]');
    await expect(matrix.locator('td a')).toHaveCount(original.families ** 2);
    await expect(matrix.locator('tbody th .ai-long')).toContainText(['Claude Opus 4.6','GPT-5.1','Qwen3 Max']);
});

test('model text is literal, with destinations limited to catalogued systems', async ({page}) => {
    const raw = '<b>model text</b>';
    const data = archiveReport();
    const target = entry => entry.version === 'claude-opus-4.6';
    data.models.find(target).model = raw;
    const run = data.series.find(target).runs[0];
    run.direct.explanation = raw;
    await page.route('**/data/ai-v1.9.json*', route => route.fulfill({json:data}));
    await page.goto('/llm_results.html?model=claude-opus-4.6&run=1');
    await expect(page.locator('.ai-quote blockquote')).toContainText(raw);
    await expect(page.locator('#llm-container b')).toHaveCount(0);
    await expect(page.locator('.model-link')).toHaveCount(0);
    run.direct.system = raw;
    await page.reload();
    await expect(page.getByRole('button', {name: 'Retry'})).toBeVisible();
    await expect(page.locator('.system-link')).toHaveCount(0);
    await page.unroute('**/data/ai-v1.9.json*');
    await page.getByRole('button', {name: 'Retry'}).click();
    await expect(page.locator('.ai-attribution a')).toHaveAttribute('href', 'explore.html#process-philosophy');
});
