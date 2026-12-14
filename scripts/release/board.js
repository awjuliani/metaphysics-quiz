'use strict';

const assert = require('node:assert/strict');
const archive = require('../../data/first-matches-v1.json');
const {current, emptyTotals, publicLeaderboard, summarize, units} = require('../community');

// Only the offline rehearsals serve this fixture. Deliberately change
// the count so a silent fallback to the historical file cannot pass.
function rehearsalBoard() {
    const totals = emptyTotals(current.series);
    totals.total = totals.alphabetical.deism = totals.rows.deism.sole = 1;
    totals.rows.deism.creditUnits = units;
    return {...publicLeaderboard(summarize(emptyTotals()), undefined, summarize(totals)), updatedThrough:'2026-12-14'};
}

async function checkBoard(page, board) {
    await page.waitForSelector('#rankings .system-chip');
    const total = board?.total ?? 980;
    assert.equal(await page.textContent('#total-count'), total.toLocaleString('en'));
    if (board) {
        assert.equal(await page.getAttribute('#archive-date','datetime'), board.updatedThrough);
        assert.equal(await page.locator('.rank-row').count(), 40);
    } else {
        assert.equal(await page.textContent('#archive-date'), archive.asOf);
    }
    const entries = await page.locator('.system-chip').evaluateAll(links => links.map(link => {
        // v1.7.1 renders one row per shared rank. v1.8 renders one per system.
        const row = link.closest('tr') || link.closest('.rank-group');
        return [link.hash.slice(1), row.querySelector('.match-count').textContent];
    }));
    const counts = board ? Object.fromEntries(board.ranked.map(row => [row.id, row.creditUnits / units])) : archive.counts;
    const expected = Object.fromEntries(Object.entries(counts).map(([id,n]) =>
        [id,n.toLocaleString('en',{maximumFractionDigits:2})]));
    assert.equal(entries.length,40);
    assert.deepEqual(Object.fromEntries(entries),expected);
}

module.exports = {checkBoard, rehearsalBoard};
