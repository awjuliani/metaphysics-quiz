const { test, expect } = require('./browser');

test('static entry points load the full catalogue', async ({page}) => {
    for (const path of ['index', 'improve', 'dimensions']) {
        await page.goto('/' + path + '.html');
        if (path === 'dimensions') await expect(page.locator('.position-card')).toHaveCount(32);
        else await expect(page.locator('.dimension-count').first()).toHaveText('8');
    }
});

test('preview exposes only intended assets and no live configuration', async ({request}) => {
    for (const path of ['scripts/collect_study.py', 'scripts/score.js', 'package.json', 'tests/quiz.spec.js', 'release.json', 'scripts/release/run.js']) {
        expect((await request.get('/' + path)).status()).toBe(404);
    }
    for (const path of ['/js/firebase-config.js', '/js/counting.js']) {
        const response = await request.get(path);
        expect(response.status()).toBe(200);
        expect((await response.text()).trim()).toMatch(/^\/\/[^\n]+$/);
    }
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

test('AI perspectives is a page shortcut on wider screens and stays under Research on phones', async ({page}) => {
    await page.goto('/');
    const {revised} = require('./roster');
    const shortcut = page.locator('header .wide[href="llm_results.html"]');
    for (const width of [1280, 865, 768, 721]) {
        await page.setViewportSize({width, height:800});
        await expect(shortcut).toBeVisible();
        await expect(page.locator('header .wide')).toHaveText(['Systems', 'How it works', 'AI perspectives']);
        expect(await page.locator('header').evaluate(el => el.getBoundingClientRect().right <= innerWidth &&
            [...el.querySelectorAll('.brand, .wide')].every(a => a.offsetHeight === 44))).toBe(true);
    }
    await shortcut.click();
    await expect(page.locator('.ai-index-row')).toHaveCount(revised.models);
    await expect(shortcut).toHaveAttribute('aria-current', 'page');
    await page.locator('[data-view=history]').click();
    await expect(shortcut).toHaveAttribute('aria-current', 'page');
    await page.goto('/leaderboard.html');
    await expect(page.locator('header .wide[aria-current]')).toHaveCount(0);
    await page.setViewportSize({width:390, height:800});
    await expect(shortcut).toBeHidden();
    await page.locator('#menu').click();
    await page.locator('#menu-links').getByRole('group', {name:'Research'})
        .getByRole('link', {name:'AI perspectives'}).click();
    await expect(page.locator('.ai-index-row')).toHaveCount(revised.models);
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

test('phone navigation, theme, map controls and deep links', {tag:'@smoke'}, async ({ page }) => {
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
