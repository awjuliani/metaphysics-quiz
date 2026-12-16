const { test, expect } = require('./browser');
const Scoring = require('../js/distance-calc');
const Catalogue = require('../js/catalogue');
const catalogue = Catalogue.edition(require('../scripts/catalogue-v1.9').catalogue(), require('../data/editorial-v1.9.json'));

// Inspect settled geometry synchronously after selection.
test.beforeEach(async ({page}) => {
    await page.emulateMedia({reducedMotion:'reduce'});
});

for (const width of [320, 390, 1280]) {
    test('every neighborhood fits and includes all exact ties at ' + width + 'px', async ({ page }) => {
        await page.setViewportSize({ width, height: 850 });
        await page.goto('/map.html');
        await expect(page.locator('.system-node')).toHaveCount(40);
        const { points, views } = await page.evaluate(() => {
            const chart = document.querySelector('#map-container');
            const buttons = [...chart.querySelectorAll('button')];
            const points = buttons.map((p) => [parseFloat(p.style.left), parseFloat(p.style.top)]);
            const endpoint = (line, index) =>
                buttons.find(
                    (p) =>
                        Math.abs(parseFloat(p.style.left) - line.getAttribute('x' + index)) < 0.05 &&
                        Math.abs(parseFloat(p.style.top) - line.getAttribute('y' + index)) < 0.05,
                ).textContent;
            const views = buttons.map((button) => {
                button.click();
                const box = chart.getBoundingClientRect();
                const labels = [...chart.querySelectorAll('.neighbor span, .anchor span')];
                const rects = labels.map((s) => s.getBoundingClientRect());
                const arrows = [...chart.querySelectorAll('.map-edge.highlighted path')];
                const directions = arrows
                    .map((arrow) => {
                        const line = arrow.previousElementSibling;
                        const from = endpoint(line, 1),
                            to = endpoint(line, 2);
                        const mutual = arrow.getAttribute('d').split('M').length === 3;
                        return [mutual && from !== button.textContent ? from : to, mutual];
                    })
                    .sort(([a], [b]) => a.localeCompare(b, 'en'));
                const valid = rects.every(
                    (r, i) =>
                        getComputedStyle(labels[i]).visibility === 'visible' &&
                        r.left >= box.left &&
                        r.right <= box.right &&
                        r.top >= box.top &&
                        r.bottom <= box.bottom &&
                        rects
                            .slice(i + 1)
                            .every(
                                (q) =>
                                    r.right <= q.left ||
                                    q.right <= r.left ||
                                    r.bottom <= q.top ||
                                    q.bottom <= r.top,
                            ),
                );
                return {
                    name: document.querySelector('#map-detail h2').textContent,
                    score: document.querySelector('#map-score').textContent,
                    profile: document.querySelector('#map-profile').getAttribute('href'),
                    names: [...document.querySelectorAll('#map-detail li button')].map(
                        (el) => el.textContent,
                    ),
                    links: [...document.querySelectorAll('#map-detail li a')].map((a) =>
                        a.getAttribute('href'),
                    ),
                    highlighted: [...chart.querySelectorAll('.neighbor')].map((el) => el.textContent).sort(),
                    directions,
                    visibleArrows: arrows.every((arrow) => {
                        const a = arrow.getBoundingClientRect();
                        return (
                            a.width > 0 &&
                            a.height > 0 &&
                            rects.every(
                                (r) =>
                                    r.right <= a.left ||
                                    r.left >= a.right ||
                                    r.bottom <= a.top ||
                                    r.top >= a.bottom,
                            )
                        );
                    }),
                    backgroundLabel: buttons.some(
                        (p) =>
                            !p.matches('.anchor, .neighbor') &&
                            getComputedStyle(p.querySelector('span')).visibility === 'visible',
                    ),
                    valid,
                };
            });
            return { points, views };
        });
        for (const [i, system] of catalogue.entries()) {
            const [x, y] = points[i];
            const distances = points.map(([u, v], j) => (i === j ? Infinity : Math.hypot(x - u, y - v)));
            const min = Math.min(...distances);
            expect(min).toBeGreaterThanOrEqual(24);
            const other = catalogue
                .filter((s) => s !== system)
                .map((s) => ({ s, ...Scoring.compare(system.profile, s.profile) }));
            const d = Math.min(...other.map((o) => o.distance));
            const names = other
                .filter((o) => o.distance === d)
                .map((o) => o.s.name)
                .sort((a, b) => a.localeCompare(b, 'en'));
            expect(names).toContain(catalogue[distances.indexOf(min)].name);
            expect(views[i], system.name).toEqual({
                name: system.name,
                score:
                    Math.round(Scoring.similarity(d)) +
                    '% similar · ' +
                    d +
                    (d === 1 ? ' step' : ' steps') +
                    ' apart',
                profile: Catalogue.profile(system.name),
                names,
                links: names.map((name) => Catalogue.comparison(system.name, name)),
                highlighted: [...names].sort(),
                directions: names.map((name) => {
                    const neighbor = catalogue.find((s) => s.name === name);
                    const mutual = !catalogue.some(
                        (s) => s !== neighbor && Scoring.compare(neighbor.profile, s.profile).distance < d,
                    );
                    return [name, mutual];
                }),
                visibleArrows: true,
                backgroundLabel: true,
                valid: true,
            });
        }
    });
}

test('map search, keyboard, deep link, neighbor navigation and reset', {tag:'@smoke'}, async ({ page, baseURL }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
    await page.goto('/map.html?system=invalid');
    const search = page.getByRole('searchbox');
    await search.fill('???');
    await expect(page.locator('#map-index')).toContainText('No systems found');
    await search.fill('Ash’arism');
    await search.press('ArrowDown');
    await expect(page.locator('#map-index button:visible')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(baseURL + '/map.html?system=asharism-occasionalism');
    await page.locator('#map-detail li button').filter({hasText:'Deism'}).click();
    await expect(page.locator('#map-detail h2')).toHaveText('Deism');
    await page.locator('#copy-map').click();
    await expect(page.locator('.copy-field')).toHaveValue(baseURL + '/map.html?system=deism');
    await page.reload();
    await expect(page.locator('.anchor')).toHaveText('Deism');
    await page.locator('#zoom-in').click();
    await page.locator('#zoom-reset').click();
    await expect(page.locator('#map-detail')).toBeHidden();
    await expect(page.locator('#zoom-out')).toBeDisabled();
    await expect(page).toHaveURL(baseURL + '/map.html');
    const first = page.locator('.system-node').first();
    await first.focus();
    await page.keyboard.press('ArrowRight');
    const next = await page.locator('.system-node:focus').textContent();
    expect(next).not.toEqual(await first.textContent());
    await page.keyboard.press('Enter');
    await expect(page.locator('#map-detail h2')).toHaveText(next);
});

test.describe('map touch', () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
    test('tap a point, browse all systems, then compare a tied neighbor', async ({ page }) => {
        await page.goto('/map.html');
        await page.locator('.system-node[aria-label="Animism"]').tap();
        await expect(page.locator('#map-detail h2')).toHaveText('Animism');
        await expect(page.locator('#map-detail li')).toHaveCount(5);
        await page.locator('#browse-map').tap();
        await expect(page.locator('#map-index li:visible')).toHaveCount(40);
        await page.locator('#map-index').getByRole('button', { name: 'Deism', exact: true }).tap();
        await page.getByRole('link', { name: 'Compare Deism and Classical Theism' }).tap();
        await expect(page.locator('.similarity-score')).toHaveText('88% Similar');
    });
});

test('an incomplete layout shows a retry and the catalogue links restore the map', async ({ page }) => {
    await page.goto('/explore.html#gnosticism');
    await page.route('**/data/map-v1.9.json', (route) => route.fulfill({ json: { points: {} } }), {
        times: 1,
    });
    await page.locator('#gnosticism').getByRole('link', { name: 'View on map' }).click();
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(page.locator('#map-detail h2')).toHaveText('Gnosticism');
    await expect(page.locator('#map-detail li button')).toHaveText(['Samkhya', 'Zoroastrianism']);
});

test('the list explains one-way matches, mutual matches and mixed ties', async ({ page }) => {
    await page.goto('/map.html?system=stoicism');
    const summary = page.locator('#map-reciprocity');
    await expect(page.locator('#map-score')).toHaveText('75% similar · 4 steps apart');
    await expect(summary).toHaveText('Epicureanism has a closer match just 1 step away.');
    await page.locator('#map-detail li button').click();
    await expect(page.locator('#map-detail li button')).toHaveText([
        'Scientific Materialism',
    ]);
    await expect(page.locator('#map-score')).toHaveText('94% similar · 1 step apart');
    await page.locator('#map-detail li button').click();
    await expect(summary).toHaveText('All these matches are mutual.');
    await page.goto('/map.html?system=huayan');
    await expect(page.locator('#map-detail li small')).toHaveText([
        'Has a closer match 3 steps away',
        'Has a closer match 2 steps away',
        'Mutual closest match',
    ]);
    await expect(summary).toBeEmpty();
});

test('clicking empty space resets the selection and framing, dragging preserves both selection and pan', async ({
    page,
    baseURL,
}) => {
    await page.goto('/map.html');
    const chart = page.locator('#map-container');
    const point = page.locator('.system-node[aria-label="Stoicism"]');
    await expect(point).toBeVisible();
    const position = () => point.evaluate((node) => [node.style.left, node.style.top]);
    const initial = await position();
    await point.click();
    await expect(page.locator('#map-detail h2')).toHaveText('Stoicism');
    const framed = await position();
    const box = await chart.boundingBox();
    await page.mouse.move(box.x + 18, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(box.x + 94, box.y + 40, { steps: 12 });
    await page.mouse.up();
    expect(await position()).not.toEqual(framed);
    await expect(page).toHaveURL(baseURL + '/map.html?system=stoicism');
    // Locate empty space after panning. The projection can put a label at the old coordinates.
    const empty = await chart.evaluate(el => {
        const box = el.getBoundingClientRect();
        for (let y = 20; y < box.height; y += 20) for (let x = 20; x < box.width; x += 20) {
            if (document.elementFromPoint(box.left + x, box.top + y) === el) return {x,y};
        }
        throw Error('No blank space on map');
    });
    await chart.click({position:empty});
    await expect(page).toHaveURL(baseURL + '/map.html');
    expect(await position()).toEqual(initial);
    await expect(page.locator('#map-detail')).toBeHidden();
    await expect(page.locator('.system-node[aria-pressed=true]')).toHaveCount(0);
});

// Point spacing measures map zoom independently of browser magnification.
function spacing(chart) {
    return chart
        .locator('.system-node')
        .evaluateAll(([a, b]) =>
            Math.hypot(
                parseFloat(a.style.left) - parseFloat(b.style.left),
                parseFloat(a.style.top) - parseFloat(b.style.top),
            ),
        );
}

test('trackpad pinch zooms at the cursor and only captures gestures inside the map', async ({ page }) => {
    await page.goto('/map.html');
    const chart = page.locator('#map-container');
    const point = chart.locator('[aria-label="Stoicism"]');
    await expect(point).toBeVisible();
    const initial = await spacing(chart);
    const pinch = (target, deltaY) =>
        target.evaluate((el, deltaY) => {
            const box = el.getBoundingClientRect();
            const event = new WheelEvent('wheel', {
                bubbles: true,
                cancelable: true,
                ctrlKey: true,
                deltaY,
                clientX: box.left + box.width / 2,
                clientY: box.top + box.height / 2,
            });
            el.dispatchEvent(event);
            return event.defaultPrevented;
        }, deltaY);
    const before = await point.boundingBox();
    expect(await pinch(point, -50)).toBe(true);
    expect(await spacing(chart)).toBeGreaterThan(initial);
    const after = await point.boundingBox();
    expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeLessThan(2);
    expect(await pinch(point, 1000)).toBe(true);
    expect(await pinch(point, 50)).toBe(true);
    expect(await spacing(chart)).toBeCloseTo(initial);
    expect(await pinch(page.locator('h1'), -50)).toBe(false);

    // WebKit reports a cumulative scale, including during successive changes.
    const captured = await chart.evaluate((el) =>
        [
            ['gesturestart', 1],
            ['gesturechange', 1.25],
            ['gesturechange', 1.5],
            ['gestureend', 1.5],
        ].every(
            ([type, scale]) =>
                !el.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { scale })),
        ),
    );
    expect(captured).toBe(true);
    expect((await spacing(chart)) / initial).toBeCloseTo(1.5);
});

test('full screen keeps the selected neighborhood, zoom and page position', async ({ page }) => {
    await page.goto('/map.html?system=stoicism');
    const chart = page.locator('.map-chart');
    const toggle = page.getByRole('button', { name: 'Enter full screen' });
    await page.locator('#zoom-in').click();
    await toggle.scrollIntoViewIfNeeded();
    const scroll = await page.evaluate(() => window.scrollY);
    const zoomed = await spacing(chart);
    await toggle.click();
    const exit = page.getByRole('button', { name: 'Exit full screen' });
    await expect(exit).toBeInViewport();
    await expect(chart.locator('.anchor')).toHaveText('Stoicism');
    await expect(chart.locator('.map-key')).toBeInViewport();
    expect(await chart.boundingBox()).toMatchObject({ x: 0, y: 0, ...page.viewportSize() });
    await exit.click();
    await expect(toggle).toBeFocused();
    await expect.poll(() => spacing(chart)).toBeCloseTo(zoomed);
    await expect(page.locator('#map-detail h2')).toHaveText('Stoicism');
    expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
});

test.describe('map background gestures', () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
    test('a pinch keeps the selection and a tap on blank space clears it', async ({ page }) => {
        await page.goto('/map.html?system=stoicism');
        const chart = page.locator('#map-container');
        await expect(chart.locator('.anchor')).toHaveText('Stoicism');
        await chart.scrollIntoViewIfNeeded();
        const box = await chart.boundingBox();
        const client = await page.context().newCDPSession(page);
        const pinch = (type, offset) =>
            client.send('Input.dispatchTouchEvent', {
                type,
                touchPoints: offset
                    ? [-1, 1].map((sign, i) => ({
                          id: i + 1,
                          x: box.x + box.width / 2 + sign * offset,
                          y: box.y + 50,
                      }))
                    : [],
            });
        const before = await spacing(chart);
        await pinch('touchStart', 50);
        await pinch('touchMove', 75);
        await pinch('touchEnd', 0);
        expect((await spacing(chart)) / before).toBeCloseTo(1.5);
        expect(await page.evaluate(() => visualViewport.scale)).toBe(1);
        await expect(chart.locator('.anchor')).toHaveText('Stoicism');
        await chart.tap({ position: { x: 20, y: 22 } });
        await expect(page.locator('#map-detail')).toBeHidden();
        await expect(page.locator('#zoom-out')).toBeDisabled();
    });

    test('a phone without native fullscreen can rotate, zoom, select and exit', async ({ page }) => {
        await page.addInitScript(() =>
            Object.defineProperty(document, 'fullscreenEnabled', { value: false }),
        );
        await page.goto('/map.html');
        const toggle = page.locator('#map-fullscreen');
        await toggle.tap();
        const dialog = page.getByRole('dialog');
        await expect(dialog).toBeVisible();
        await dialog.locator('[aria-label="Stoicism"]').tap();
        await expect(dialog.locator('.anchor')).toHaveText('Stoicism');
        await dialog.locator('#zoom-in').tap();
        const zoomed = await spacing(dialog);
        await page.setViewportSize({ width: 844, height: 390 });
        await expect(toggle).toBeInViewport();
        await expect(dialog.locator('.anchor')).toBeInViewport();
        await page.setViewportSize({ width: 390, height: 844 });
        await expect.poll(() => spacing(dialog)).toBeCloseTo(zoomed);
        await toggle.tap();
        await expect(dialog).toHaveCount(0);
        await expect(page.locator('#map-detail h2')).toHaveText('Stoicism');
        await toggle.tap();
        await page.keyboard.press('Escape');
        await expect(toggle).toHaveAccessibleName('Enter full screen');
        await expect(toggle).toBeFocused();
    });
});

test('the sky ignores input and theme changes preserve the selected constellation', async ({page}) => {
    await page.goto('/map.html?system=huayan');
    const sky = page.locator('.map-sky');
    const anchor = page.locator('.system-node.anchor');
    await expect(anchor).toHaveText('Huayan');
    await expect(sky).toHaveCSS('pointer-events', 'none');
    await expect(sky).toHaveAttribute('aria-hidden', 'true');
    const star = () => anchor.evaluate(button => {
        const shape = getComputedStyle(button, '::before');
        return [shape.width, shape.height, shape.clipPath, shape.backgroundColor];
    });
    const [width, height, path, color] = await star();
    expect(width).toBe(height);
    expect(path).toMatch(/^path\(/);
    await page.locator('#theme-toggle').click();
    await expect(anchor).toHaveText('Huayan');
    expect((await star())[3]).not.toBe(color);
    await expect(page.locator('.map-edge.highlighted')).toHaveCount(3);
});

test('hover and selection isolate outgoing arrows and retain the surrounding network', async ({ page, browserName }) => {
    await page.setViewportSize({ width: 1280, height: 1000 });
    await page.goto('/map.html');
    const chart = page.locator('#map-container');
    const point = chart.locator('[aria-label="Huayan"]');
    const arrows = chart.locator('.map-edge path:visible');
    await expect(point).toBeVisible();
    await expect(arrows).toHaveCount(55);
    await expect(page.locator('.map-key span')).toHaveText(['Mutual', 'One-way']);
    await point.hover();
    for (const selected of [false, true]) {
        if (selected) await point.click();
        await expect(chart.locator('.anchor')).toHaveText('Huayan');
        await expect(arrows).toHaveCount(3);
        await expect(chart.locator('.map-edge:not(.highlighted)')).toHaveCount(52);
        const background = await chart.evaluate((el) => {
            const dimmed = (node) =>
                Number(getComputedStyle(node).opacity) > 0 && Number(getComputedStyle(node).opacity) < 0.5;
            return {
                lines: [...el.querySelectorAll('.map-edge:not(.highlighted)')].every(
                    (g) => dimmed(g) && g.querySelector('line').getClientRects().length > 0,
                ),
                labels: [...el.querySelectorAll('button:not(.anchor,.neighbor)')].some(
                    (n) => dimmed(n) && getComputedStyle(n.firstChild).visibility === 'visible',
                ),
                animated: el.querySelector('.highlighted path').getAnimations().length,
            };
        });
        expect(background).toEqual({ lines: true, labels: true, animated: 0 });
        if (!selected) {
            await page.mouse.move(1, 1);
            await expect(arrows).toHaveCount(55);
        }
    }
    await page.locator('#zoom-reset').click();
    await expect(arrows).toHaveCount(55);
    // WebKit can leave a clicked button unfocused. Start keyboard navigation at Reset.
    await page.locator('#zoom-reset').focus();
    // Option-Tab includes buttons with the default macOS WebKit keyboard settings.
    const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
    await page.keyboard.press('Shift+' + tab); // Zoom in
    await page.keyboard.press('Shift+' + tab); // Zoom out is disabled at overview scale.
    await expect(chart.locator('.system-node').first()).toBeFocused();
    await expect(arrows).toHaveCount(3);
    await page.keyboard.press(tab);
    await expect(arrows).toHaveCount(55);
});

for (const path of ['/map.html', '/v2/map.html']) {
    test('hover keeps unrelated names still and restores the layout on ' + path, async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 1000 });
        await page.goto(path);
        const nodes = page.locator('.system-node');
        await expect(nodes).toHaveCount(path === '/map.html' ? 40 : 44);
        const text = await page.locator('.system-node span:visible').first().textContent();
        const name = page.locator('.system-node[aria-label="' + text + '"] span');
        const before = await name.boundingBox();
        await name.hover();
        expect(await name.boundingBox()).toEqual(before);
        await page.mouse.move(1, 1);

        for (const mode of ['overview', 'zoomed', 'selected', 'narrow']) {
            if (mode === 'zoomed') await page.locator('#zoom-in').click();
            if (mode === 'selected') await page.locator('.system-node[aria-label="Huayan"]').evaluate(b => b.click());
            if (mode === 'narrow') {
                await page.locator('#zoom-reset').click();
                await page.setViewportSize({ width: 390, height: 840 });
                await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
            }
            const changes = await nodes.evaluateAll((buttons, mode) => {
                const labels = buttons.map(b => b.querySelector('span'));
                const position = label => label.style.visibility === 'visible'
                    ? label.style.left + '/' + label.style.top : null;
                const original = labels.map(position);
                const boxes = labels.map(label => label.getBoundingClientRect());
                const failures = [];
                for (const button of buttons) {
                    button.dispatchEvent(new PointerEvent('pointerenter', {pointerType:'mouse'}));
                    const active = buttons.filter(b => b.matches('.anchor, .neighbor') || b === button);
                    const nearby = active.flatMap(b => [b, b.firstChild])
                        .concat([...document.querySelectorAll('.map-edge.highlighted line')])
                        .map(node => node.getBoundingClientRect());
                    if (mode === 'overview' && active.some(b => !position(b.firstChild))) {
                        failures.push([button.textContent, active.filter(b => !position(b.firstChild)).map(b=>b.textContent)]);
                    }
                    labels.forEach((label, i) => {
                        if (active.includes(buttons[i]) || position(label) === original[i]) return;
                        // A name can yield only where a highlighted star, label or arrow needs room.
                        const box = boxes[i];
                        const local = nearby.some(r => r.left < box.right + 12 && r.right > box.left - 12 &&
                            r.top < box.bottom + 12 && r.bottom > box.top - 12);
                        if (position(label) || !local) failures.push([button.textContent, label.textContent]);
                    });
                    button.dispatchEvent(new PointerEvent('pointerleave', {pointerType:'mouse'}));
                    if (labels.some((label, i) => position(label) !== original[i])) failures.push(button.textContent);
                }
                return failures;
            }, mode);
            expect(changes, mode).toEqual([]);
        }
    });
}
