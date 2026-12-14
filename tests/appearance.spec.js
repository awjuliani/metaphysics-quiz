const { test, expect } = require('./browser');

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
