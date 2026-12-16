const { test, expect, dimensions, finishQuiz, twoWay, checkRelationColumn, checkDistanceShading } = require('./browser');

test('comparison glyphs align to the right of every relationship, including expanded rows', async ({page}) => {
    await page.goto('/compare.html?a=deism&b=scientific-materialism');
    await expect(page.locator('#similarity-breakdown .position-diagram')).toHaveCount(3);
    await expect(page.locator('.comparison-row .position-relation')).toHaveText([
        'Adjacent', 'Exact', 'Adjacent', 'Adjacent', 'Exact', 'Adjacent', 'Opposite', 'Adjacent',
    ]);
    await page.locator('.comparison-row summary').first().click();
    await checkDistanceShading(page, ['Exact', 'Adjacent', 'Opposite'], '.comparison-row');
    await checkRelationColumn(page, '.comparison-row', 8);
    await page.locator('#differences-only').check();
    await checkRelationColumn(page, '.comparison-row', 6);
});

test('catalogue search, old bookmarks and copied links work with punctuation and accents', async ({page, baseURL}) => {
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', { value: { writeText: async value => { window.link = value; } } });
    });
    await page.goto('/explore.html?private=1#ash%27arism-occasionalism');
    const entry = page.locator('#asharism-occasionalism');
    await expect(entry).toBeInViewport();
    await expect(entry.locator('h2')).toHaveText("Ash’arite Occasionalism");
    await entry.getByRole('button', {name:'Copy link'}).click();
    await expect.poll(() => page.evaluate(() => window.link)).toBe(baseURL + '/explore.html#asharism-occasionalism');
    const search = page.getByRole('searchbox');
    for (const [query, name] of [
        ['ReNe Descartes','Cartesian Dualism'],
        ['Meditations on First Philosophy','Cartesian Dualism'],
        ['Al Ghazali','Ash’arite Occasionalism'],
        ['Ash’arism','Ash’arite Occasionalism'],
        ['Holographic Monism', 'Bohm’s Implicate Order'],
        ['Taoism', 'Classical Daoism'],
        ['Theistic Vedanta', 'Vishishtadvaita Vedanta'],
        ['Vishishtadvaita', 'Vishishtadvaita Vedanta'],
        ['Viśiṣṭādvaita Vedānta', 'Vishishtadvaita Vedanta'],
        ['Bohm', 'Bohm’s Implicate Order'],
        ['Anti Duhring', 'Dialectical Materialism'],
        ['Mayeda', 'Advaita Vedanta'],
        ['The Big Picture', 'Scientific Materialism'],
        ['Panprotopsychism', 'Analytic Panpsychism'],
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

test('reviewed copy and readings follow the same permanent IDs across pages', async ({page}) => {
    const edits = require('../data/editorial-v1.9.json');
    await page.goto('/explore.html#zero-ontology');
    for (const [id, edit] of Object.entries(edits)) {
        const card = page.locator('#' + id);
        if (edit.description) await expect(card.locator('.system-description')).toHaveText(edit.description);
        if (edit.primary_source) await expect(card.locator('.source em')).toHaveText(edit.primary_source);
    }
    await expect(page.locator('#zero-ontology a[href*="hedweb"]')).toHaveAttribute('href', /\.pdf#page=15$/);
    await page.goto('/compare.html?a=holographic-monism&b=taoism');
    await expect(page.locator('#comparison-details h2')).toHaveText(['Bohm’s Implicate Order', 'Classical Daoism']);
    await expect(page.locator('#comparison-details .system-description')).toHaveText([
        edits['holographic-monism'].description, edits.taoism.description,
    ]);
    const system = require('../scripts/catalogue-v1.9').catalogue().find(s => s.name === 'Holographic Monism');
    await finishQuiz(page, {answers:system.profile});
    await expect(page.locator('#result-name')).toHaveText('Bohm’s Implicate Order');
    await expect(page.locator('#result-description')).toHaveText(edits['holographic-monism'].description);
    await expect(page.locator('#result-profile')).toHaveAttribute('href','explore.html#holographic-monism');
    await expect(page.locator('#result-score')).toHaveText('100% similarity');
});

test('comparison survives reload, exposes both statements and handles clipboard failure', {tag:'@smoke'}, async ({page, baseURL}) => {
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
    await expect(rows).toHaveCount(3);
    await expect(page.locator('#comparison-distance')).toContainText('Distance 3 of 16');
    await expect(page.locator('.similarity-score')).toHaveText('81% Similar');
    for (const [i, id] of ['ontology', 'dynamics', 'manifestation'].entries()) {
        const dim = dimensions.find(d => d.id === id);
        const statements = ['Deism', 'Subjective Idealism'].map(name => {
            const system = require('../scripts/catalogue-v1.9').catalogue().find(s => s.name === name);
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
    await expect(page.locator('#result-differences')).toContainText('Dynamics and Axiology');
    await page.locator('#result-breakdown summary').filter({ hasText: 'Ontology' }).click();
    for (const [source, path, selector] of [
        ['#result-profile', 'explore.html#zoroastrianism', '#zoroastrianism'],
        ['#result-map', 'map.html?system=zoroastrianism', '.anchor[aria-label="Zoroastrianism"]'],
        ['#result-compare', 'compare.html?a=zoroastrianism&b=deism&differences=1', '.comparison-row[open]'],
        ['#result-breakdown details[open] a', 'contribute.html?system=zoroastrianism&dimension=ontology#classification', '#review-issue'],
    ]) {
        const popup = page.waitForEvent('popup');
        await page.locator(source).click();
        const tab = await popup;
        await expect(tab).toHaveURL(baseURL + '/' + path);
        await expect(tab.locator(selector).first()).toBeVisible();
        await tab.close();
        await expect(page.locator('#result-name')).toHaveText('Zoroastrianism');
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
    expect(url.searchParams.get('body')).toContain('v' + require('../release.json').archive.version);
    expect(url.searchParams.get('body')).toContain('Deism · Ontology · Dualism');
    expect(url.searchParams.get('body')).toContain(await page.locator('#current-statement').innerText());
    expect(url.href).not.toContain('PRIVATE');
    await expect(draft).toHaveAttribute('rel', /noreferrer/);
    await page.goto('/contribute.html?system=bogus&dimension=unknown');
    await expect(draft).toBeHidden();
    await expect(page.locator('#correction-system')).toHaveValue('');
});
