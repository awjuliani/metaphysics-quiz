const { test: base, expect } = require('@playwright/test');
const { tests: fixtures } = require('../docs/review-2026/v1-baseline.json');
const dimensions = require('../data/dimensions.json');

// Use one isolated context per test. Cover popups as well as the first page.
const test = base.extend({
    context: async ({ context, baseURL }, use) => {
        const errors = [];
        context.on('weberror', event => errors.push(event.error().message));
        await context.route(url => url.origin !== baseURL, route => route.abort());
        await use(context);
        expect(errors).toEqual([]);
    },
});

async function finishQuiz(page, fixture, commitment) {
    await page.goto('/quiz.html');
    if (commitment) {
        await page.locator('#commitment-select').selectOption({label: commitment});
        await page.locator('#confirm-commitment-btn').click();
    } else {
        await page.locator('#skip-commitment-btn').click();
    }
    for (const dim of dimensions) {
        await page.locator(`[data-value="${fixture.answers[dim.id]}"]`).click();
        await page.locator('#next-btn').click();
    }
}

const {twoWay, longestTie} = require('./catalogue-v1.9-fixtures');

async function checkRelationColumn(page, selector, count) {
    const diagrams = page.locator(selector + ' .position-diagram');
    await expect(diagrams).toHaveCount(count);
    for (const width of [1280, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 844 });
        const positions = await diagrams.evaluateAll(nodes => nodes.map(svg => {
            const rect = svg.getBoundingClientRect();
            const text = document.createRange();
            text.selectNodeContents(svg.parentElement);
            text.setEndBefore(svg);
            return { right: rect.right, size: rect.width, gap: rect.left - text.getBoundingClientRect().right };
        }));
        for (const { right, size, gap } of positions) {
            expect(size).toBeGreaterThan(0);
            expect(gap).toBeGreaterThan(0);
            expect(right).toBeCloseTo(positions[0].right, 1);
            expect(right).toBeLessThanOrEqual(width);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
}

module.exports = { test, expect, dimensions, fixtures, twoWay, longestTie, finishQuiz, checkRelationColumn };
