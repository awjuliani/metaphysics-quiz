const {test, expect} = require('./browser');
const {example} = require('../scripts/preview-ai-v2');
const data = example();
const url = '/v2/llm_results.html';

test.beforeEach(async ({page})=>{
    // Continue exercising the same data after the first real models are added.
    await page.route('**/v2/data/ai-v2.json*', route=>route.fulfill({json:data}));
});

test('GPT lineage keeps the base version and the full decimal versions', async ({page})=>{
    const versions = ['5','5.1','5.2','5.4','5.5'];
    const models = versions.map((v,i)=>({...data.models[0],family:'gpt',version:'gpt-'+v,
        label:'GPT-'+v,releaseOrder:i+1}));
    const series = models.map(({version},i)=>({...data.series[i%data.series.length],version}));
    await page.route('**/v2/data/ai-v2.json*',route=>route.fulfill({json:{...data,models,series}}));
    await page.goto(url+'?view=history&family=gpt');
    await expect(page.locator('.ai-family h2')).toHaveText('GPT lineage');
    const keys = page.locator('.ai-chart-key');
    await expect(keys).toHaveCount(5);
    const names = await page.locator('.ai-history').first().locator('tbody th').allTextContents();
    expect(names.slice(4)).toEqual(['Avicennism']);
    await expect(keys.locator('span:nth-child(2)')).toHaveText(names);
    await keys.last().click();
    await expect(page.locator('.ai-trace.ai-muted')).toHaveCount(4);
    await expect(keys.last()).toHaveAttribute('aria-pressed','true');
    await keys.last().press('Enter');
    await expect(page.locator('.ai-trace.ai-muted')).toHaveCount(0);
    await expect(page.locator('.ai-chart-column span')).toHaveText(versions);
    await expect(page.locator('.ai-history').first().locator('thead a')).toHaveText(versions);
    await expect(page.locator('.ai-heatmap thead th[scope=col]')).toHaveText(versions);
    await page.locator('.ai-history').first().locator('thead a').first().click();
    await expect(page.locator('#llm-container h2')).toHaveText('GPT-5');
});

test('seven releases share each desktop lineage table and regroup on phones without losing the tracked dimension', async ({page})=>{
    const versions = ['4.1','4.5','4.6','4.7','4.8','5','5.5'];
    const models = versions.map((v,i)=>({...data.models[0],version:'atlas-'+v,label:'Atlas '+v,releaseOrder:i+1}));
    const series = models.map(({version},i)=>({...data.series[i%data.series.length],version}));
    await page.route('**/v2/data/ai-v2.json*',route=>route.fulfill({json:{...data,models,series}}));
    await page.goto(url+'?view=history&family=atlas&track=unity');
    const tables = page.locator('.ai-history');
    const chart = page.locator('.ai-chart');
    const columns = chart.locator('.ai-chart-column');
    await expect(columns).toHaveCount(7);
    await expect(page.locator('.ai-trend h3')).toHaveText(['Average similarity','First-place appearances','Direct selections']);
    await expect(page.locator('.ai-trend:first-of-type .ai-chart + table')).toHaveCount(1);
    await expect(page.locator('.ai-follow + .ai-matrix')).toHaveCount(1);
    await expect(chart.locator('.ai-chart-version')).toHaveText('Atlas 5.5');
    await columns.first().hover();
    await expect(chart.locator('.ai-chart-version')).toHaveText('Atlas 4.1');
    await columns.first().focus();
    await page.keyboard.press('Tab');
    await expect(chart.locator('.ai-chart-version')).toHaveText('Atlas 4.5');
    const scores = await tables.first().locator('tbody tr td:nth-child(3)').allInnerTexts();
    await expect(chart.locator('.ai-chart-score')).toHaveText(scores.map(s=>s.split('%')[0]+'%'));
    await expect(chart.locator('.ai-trace .ai-chart-mark')).toHaveCount(7*scores.length);
    for (const width of [1280,961,705,390,320,1024]) {
        await page.setViewportSize({width,height:850});
        const narrow = width <= 704;
        await expect(tables).toHaveCount(narrow ? 8 : 4);
        await expect(page.locator('.ai-chart')).toHaveCount(1);
        if (width > 768) {
            const aligned = await page.locator('.ai-trend').first().evaluate(section=>{
                const headers = section.querySelectorAll('thead a');
                const center = el => el.getBoundingClientRect().left + el.getBoundingClientRect().width/2;
                return [...section.querySelectorAll('.ai-chart-column')].every((c,i)=>Math.abs(center(c)-center(headers[i]))<1);
            });
            expect(aligned).toBe(true);
        } else {
            await expect(columns.last().locator('span')).toBeVisible();
            await columns.last().click();
            await expect(chart.locator('.ai-chart-version')).toHaveText('Atlas 5.5');
        }
        await expect(page.locator('.ai-follow select')).toHaveValue('unity');
        for (const section of await page.locator('.ai-trend, .ai-follow').all()) {
            await expect(section.locator('thead a')).toHaveText(versions);
            await expect(section.locator('table').first().locator('thead a')).toHaveCount(narrow ? 5 : 7);
        }
        expect(await tables.evaluateAll(nodes=>nodes.every(table=>{
            const headers = [...table.tHead.rows[0].cells].slice(1);
            return [...table.tBodies[0].rows].every(row=>[...row.cells].slice(1).every((cell,i)=>
                cell.scrollWidth <= cell.clientWidth+1 &&
                Math.abs(cell.getBoundingClientRect().x-headers[i].getBoundingClientRect().x) <= 1));
        }))).toBe(true);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    }
});

test('AI perspectives keeps all eleven questions, model quotes and v1 links separate', async ({page})=>{
    await page.goto('/v2/');
    await page.locator('footer a[href="llm_results.html"]').click();
    await expect(page.locator('#simulation-note')).toContainText('Fictional models');
    const archive = page.locator('main a[href="../v1/llm_results.html"]');
    await expect(archive).toHaveText('Archived AI results (v1)');
    await expect(page.locator('.ai-intro a')).toHaveCount(0);
    await expect(page.locator('.ai-index-row')).toHaveCount(4);
    await expect(page.locator('#archive-size')).toContainText('44 systems');
    await page.locator('.ai-index-row').first().click();
    await expect(page.locator('.ai-tile')).toHaveCount(11);
    await expect(page.locator('blockquote')).toContainText('Sample explanation');
    await page.getByRole('button',{name:'Full breakdown'}).click();
    await expect(page.locator('.ai-tile[aria-pressed=true] .ai-option')).toHaveCount(44);
    await page.locator('[data-view=compare]').click();
    await expect(page.locator('.ai-comparison-axis')).toHaveCount(11);
    await page.locator('[data-view=families]').click();
    await expect(page.locator('.ai-heatmap tbody tr')).toHaveCount(3);
    await page.locator('[data-view=history]').click();
    await expect(page.locator('.ai-heatmap tbody tr')).toHaveCount(2);
    await page.locator('[data-view=method]').click();
    await expect(page.locator('#ai-method')).toContainText('eleven questions');
    await expect(page.locator('#ai-method a[download]')).toHaveCount(2);
    await expect(archive).toHaveCount(1);
    await expect(page.locator('main > :last-child a')).toHaveText('Archived AI results (v1)');
    await archive.click();
    await expect(page).toHaveURL(/\/v1\/llm_results.html$/);
    await expect(page.locator('.ai-protocol')).toBeVisible();
});

test('AI table ranks exact match rates, matched and overall similarity and independent picks on mobile and desktop',async({page})=>{
    await page.goto(url+'?model=atlas-1&view=scores');
    const table=page.locator('#community-table');
    await expect(table.locator('tbody tr')).toHaveCount(44);
    const row=table.locator('#platonism');
    await expect(row).toContainText('85.00%');
    await expect(row).toContainText('81.05%');
    await expect(row).toContainText('80.00%');
    await expect(row).toContainText('70.00%');
    await table.getByRole('button',{name:'Direct selection'}).click();
    await expect(page).toHaveURL(/sort=direct/);
    await page.reload();
    await expect(table.locator('[aria-sort=descending]')).toHaveText('Direct selection');
    for (const width of [1280,390,320]) {
        await page.setViewportSize({width,height:850});
        expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    }
    await page.locator('#sort-metric').selectOption('matched');
    await expect(table.locator('tbody tr').last().locator('td').first()).toHaveText('—');
    await page.locator('#sort-direction').click();
    await expect(table.locator('tbody tr').last().locator('td').first()).toHaveText('—');
});

test('AI profile, comparison and lineage use the public answer labels with the recorded counts', async ({page}) => {
    await page.setViewportSize({width:320,height:844});
    const purpose = ['Guiding intention','Inner purpose','Both','Neither'];
    await page.goto(url+'?model=atlas-1');
    const tile = page.locator('.ai-tile').filter({hasText:'Purpose'});
    await tile.click();
    await expect(tile.locator('.ai-option-label')).toHaveText(purpose);
    await expect(tile).toHaveAccessibleName(/Guiding intention.*Inner purpose/);
    const counts = data.series[0].summary.answers.purpose;
    await expect(tile.locator('.ai-option > span:last-child')).toHaveText(
        ['Design','Intrinsic nature','Both','Neither'].map(key => counts[key]*5+'%'));
    await page.goto(url+'?view=compare');
    await page.locator('#purpose summary').click();
    await expect(page.locator('#purpose .ai-option-label')).toHaveText(purpose);
    await page.goto(url+'?view=history&family=atlas&track=purpose');
    await expect(page.locator('.ai-follow tbody th')).toHaveText(purpose);
    await page.locator('.ai-follow select').selectOption('structure');
    await expect(page.locator('.ai-follow tbody th')).toHaveText(['Things','Relationships','Both','Neither']);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
    await page.goto(url+'?view=method');
    await expect(page).toHaveTitle('Methodology · AI Perspectives | Metaphysics Quiz Results by Model');
});
