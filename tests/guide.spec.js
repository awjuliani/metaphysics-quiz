const { test, expect, dimensions, finishQuiz, twoWay, checkRelationColumn } = require('./browser');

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
    await expect(page.locator('#comparison-distance')).toContainText('14 of 16 matching bits');
    await expect(page.locator('main a[href="improve.html#scoring"]')).toBeVisible();
    await finishQuiz(page, twoWay);
    await expect(page.locator('main a[href="improve.html#scoring"]')).toBeVisible();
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
    const catalogue = require('../js/catalogue').edition(require('../scripts/catalogue-v1.9').catalogue(), require('../data/editorial-v1.9.json'));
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
