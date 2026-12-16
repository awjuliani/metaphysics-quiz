const { test, expect, fixtures, longestTie, dimensions, finishQuiz, twoWay, checkRelationColumn, checkDistanceShading } = require('./browser');

const Catalogue = require('../js/catalogue');
const displayNames = group => group.systems.map(name => Catalogue.resolve(Catalogue.id(name)))
    .sort((a, b) => a.localeCompare(b, 'en'));

test('both 94% matches precede the three next closest at distance 3', {tag:'@smoke'}, async ({page}) => {
    await finishQuiz(page, twoWay);
    await expect(page.locator('#show-commitment-btn')).toBeHidden();
    await expect(page.locator('#result-title')).toHaveText('2 systems tied for closest');
    await expect(page.locator('#result-toggle-container')).toBeInViewport({ratio: 1});
    await expect(page.locator('#result-score')).toHaveText('94% similarity');
    await expect(page.locator('#result-distance')).toHaveText('Distance 1 of 16');
    await expect(page.locator('#result-gap')).toContainText('next 3 matches are 2 steps further away (12.5 percentage points)');
    await expect(page.locator('#result-choices button')).toHaveText(twoWay.expected_groups[0].systems);
    await expect(page.locator('#result-alignment')).toHaveText('7 exact · 1 adjacent · 0 opposite');
    const choice = page.getByRole('button', {name: 'Zoroastrianism'});
    await choice.click();
    await expect(choice).toBeFocused();
    await expect(choice).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#result-name')).toHaveText('Zoroastrianism');
    await expect(page.locator('#result-score')).toHaveText('94% similarity');
    await expect(page.locator('#result-breakdown li')).toHaveCount(8);
    await page.getByRole('button', {name: 'Next closest'}).click();
    await expect(page.locator('#result-title')).toHaveText('3 systems tied for next closest');
    await expect(page.locator('#result-distance')).toHaveText('Distance 3 of 16');
    await expect(page.locator('#result-choices button')).toHaveText(displayNames(twoWay.expected_groups[1]));
    await expect(page.locator('#result-score')).toHaveText('81% similarity');
    await expect(page.locator('#banner-system-name')).toHaveText('Deism and Zoroastrianism');
    await expect(page.locator('#share-text')).toContainText('Deism and Zoroastrianism');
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

test('commitments use permanent catalogue IDs even if source order changes', async ({page}) => {
    const systems = require('../scripts/catalogue-v1.9').catalogue();
    await page.route('**/data/systems-v1.9.json', route => route.fulfill({json:[...systems].reverse()}));
    await finishQuiz(page, twoWay, "Ash’arite Occasionalism");
    await expect(page.locator('#commitment-select')).toHaveValue('asharism-occasionalism');
    await page.getByRole('button', {name:'Your commitment'}).click();
    await expect(page.locator('#result-name')).toHaveText("Ash’arite Occasionalism");
});

for (const [commitment, relation] of [
    ['Zoroastrianism', 'one of your 2 equally close matches'],
    ['Classical Theism', '2 steps further away than your closest matches']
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

test('all 14 ties can be inspected by keyboard at 320px without overflow', async ({page}) => {
    const fixture = longestTie;
    await page.emulateMedia({colorScheme: 'light'});
    await page.setViewportSize({width: 320, height: 740});
    await finishQuiz(page, fixture);
    await page.locator('#theme-toggle').click();
    await expect(page.locator('body')).toHaveClass(/dark-mode/);
    await expect(page.locator('#result-title')).toHaveText('14 systems tied for closest');
    const names = displayNames(fixture.expected_groups[0]);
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
    await expect(page.locator('#banner-system-name')).toHaveText('14 systems tied for closest');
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
    await checkDistanceShading(page, ['Exact', 'Adjacent', 'Opposite']);
    const system = require('../data/systems.json').find(s => s.name === 'Madhyamaka');
    await expect(page.locator('#result-description')).toHaveText(system.description);
    await expect(page.locator('#result-source em')).toHaveText(system.primary_source);
    await expect(page.locator('#result-wiki')).toHaveAttribute('href', system.wiki);
});

test('retry recovers from invalid catalogue data', async ({page}) => {
    await page.route('**/data/systems-v1.9.json', route => route.fulfill({json: []}), {times: 1});
    await page.goto('/quiz.html');
    await page.getByRole('button', {name:'Retry'}).click();
    await expect(page.locator('#skip-commitment-btn')).toBeVisible();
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
    await expect(page.locator('#share-text')).toContainText('Deism and Zoroastrianism');
    await page.evaluate(() => {
        window.printed = [];
    });
    await page.locator('#share-selected').check();
    const text = await page.locator('#share-text').innerText();
    expect(text).toContain('Cartesian Dualism');
    expect(text).toContain('One of 3 tied for next closest');
    expect(text).toContain('81%');
    expect(text).toContain('What’s Your Metaphysics?');
    expect(await page.evaluate(() => window.printed.at(-1))).toContain('What’s Your Metaphysics?');
    expect(await page.evaluate(() => window.printed.slice(0, 4))).toEqual([
        'NEXT CLOSEST MATCH',
        'Cartesian Dualism',
        '81% similarity',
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
    expect(file.suggestedFilename()).toBe('metaphysics-next-cartesian-dualism-3-way-tie-81.png');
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
    await expect(page.locator('#share-text')).toContainText('Deism and Zoroastrianism');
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
        longestTie
    );
    await page.locator('#result-choices button').last().click();
    await page.locator('#share-selected').check();
    await expect(page.locator('#share-text')).toContainText('Yogacara');
    await expect(page.locator('#share-text')).toContainText('One of 14 tied for closest');
    await page.locator('#share-download').click();
    await expect(page.locator('#share-status')).toContainText('Could not download');
    await page.locator('#share-copy').click();
    await expect(page.locator('#share-status')).toContainText('copy them manually');
    await page.locator('[data-view="next"]').click();
    await expect(page.locator('#share-text')).toContainText('14 systems tied for closest');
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
