'use strict';

const {createHash} = require('node:crypto');
const {setTimeout: pause} = require('node:timers/promises');
const {edition, current, creditsFor, ids, units, allocation, emptyTotals, emptyTransfers, addCompletion, summarize,
    publicLeaderboard} = require('../scripts/community');

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const validCount = n => Number.isSafeInteger(n) && n >= 0;

function reviewedPolicy(bytes, expected) {
    if (!bytes || digest(bytes) !== expected) throw new Error('Estimate checksum mismatch');
    const policy = {mode:'split', estimate:JSON.parse(bytes)};
    publicLeaderboard(summarize(emptyTotals()), policy);
    return policy;
}

function validRequest(body, resolve, groups, series) {
    if (!body || body.series !== series || typeof body.receipt !== 'string' ||
        !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(body.receipt)) return false;
    if (resolve) return Object.keys(body).length === 2;
    if (Object.keys(body).length !== 3) return false;
    try {
        allocation(body.leaders, groups);
        return true;
    } catch {
        return false;
    }
}

function validate(totals, series) {
    if (totals.series !== series || !validCount(totals.total) || !validCount(totals.tied) ||
        !validCount(totals.writes) || totals.tied > totals.total) throw new Error('Bad counters');
    let sole = 0, alpha = 0, credit = 0;
    for (const id of ids) {
        const row = totals.rows[id];
        if (row.id !== id || ![row.creditUnits,row.sole,row.shared,totals.alphabetical[id]].every(validCount) ||
            row.shared > totals.tied || row.sole > totals.alphabetical[id] ||
            totals.alphabetical[id] > row.sole + row.shared) throw new Error('Bad match counts');
        sole += row.sole;
        alpha += totals.alphabetical[id];
        credit += row.creditUnits;
    }
    if (sole + totals.tied !== totals.total || alpha !== totals.total ||
        credit !== totals.total * units) throw new Error('Unbalanced totals');
}

// The active month's count lives with the main counters. A missing research
// block must not silently reset a month that has already received results.
function validateBlock(rows, count) {
    if (!validCount(count) || Object.keys(rows).length !== ids.length) throw new Error('Bad research block');
    let sum = 0;
    for (const first of ids) {
        let row = 0;
        for (const [id, value] of Object.entries(rows[first])) {
            if (!ids.includes(id) || id < first || !validCount(value)) throw new Error('Bad transfer');
            row += value;
        }
        if (row % units) throw new Error('Incomplete transfer');
        sum += row;
    }
    if (sum !== count * units) throw new Error('Unbalanced research block');
}

function service({store, groups, currentGroups, enabled = false, policy = {mode:'alphabetical'},
    dailyLimit = 500, now = () => new Date()}) {
    if (!validCount(dailyLimit)) throw new Error('Invalid write limit');

    async function readSeries(series) {
        const record = await store.read('snapshot', series);
        if (!record.value) {
            const state = await store.read('totals', series);
            if (state.value?.total) throw new Error('Missing snapshot');
            return summarize(emptyTotals(series));
        }
        const {total, split, alphabetical, updatedThrough} = record.value;
        if (record.value.series !== series || !/^\d{4}-\d\d-\d\d$/.test(updatedThrough)) throw new Error('Invalid snapshot');
        const ranked = ids.map(id => ({id, creditUnits:split[id]}));
        return {board:{series, total, ranked}, alphabetical, updatedThrough};
    }

    async function leaderboard() {
        const [legacy, latest] = await Promise.all([readSeries(edition.series),
            currentGroups && readSeries(current.series)]);
        const view = publicLeaderboard(legacy, policy, latest);
        const updatedThrough = [view.historicalAsOf, legacy.updatedThrough, latest?.updatedThrough]
            .filter(Boolean).sort().at(-1);
        return {...view, updatedThrough};
    }

    async function readState(series) {
        const state = await store.read('totals', series);
        if (!state.value) {
            if ((await store.read('snapshot', series)).value) return null;
            state.value = {...emptyTotals(series), writes:0};
        }
        validate(state.value, series);
        return state;
    }

    // Resolving a lost acknowledgement must also close an unused receipt.
    // Otherwise a delayed POST could count after a browser starts a new attempt.
    async function submit(body, resolve = false) {
        const active = currentGroups && body?.series === current.series ? current : edition;
        const {series, catalogue} = active;
        const allowed = active === current ? currentGroups : groups;
        if (!validRequest(body, resolve, allowed, series)) return 'invalid';
        if (!enabled && !resolve) return 'paused';
        const receiptKey = 'receipts/items/' + digest(catalogue + '/' + body.receipt);
        for (let attempt = 0; attempt < 6; attempt++) {
            if (attempt) await pause(10 * 2 ** attempt + Math.random() * 25);
            const receipt = await store.read(receiptKey, series);
            if (receipt.value !== null) {
                if (!['accepted','cancelled'].includes(receipt.value)) throw new Error('Bad receipt');
                return receipt.value;
            }
            if (!enabled) return 'paused';
            const day = now().toISOString().slice(0,10);
            // Keep the original quota document as the common atomic gate. Only its
            // day and writes change for new-series requests, never its result totals.
            const [quota, newer] = await Promise.all([readState(edition.series),
                active === current ? readState(series) : null]);
            if (!quota || (active === current && !newer)) continue;
            const state = newer || quota;
            const totals = state.value;
            const changes = newer ? [receipt,quota,newer] : [receipt,quota];
            if (totals.updatedThrough > day || quota.value.updatedThrough > day || quota.value.day > day ||
                totals.day > day) return 'paused';
            if (quota.value.day === day && quota.value.writes >= dailyLimit) return 'limited';
            if (!dailyLimit) return 'limited';
            for (const record of newer ? [quota,newer] : [quota]) {
                const value = record.value;
                value.writes = value.day === day ? value.writes + 1 : 1;
                value.day = day;
            }
            receipt.value = resolve ? 'cancelled' : 'accepted';
            if (!resolve) {
                const month = day.slice(0,7);
                const [block, published] = await Promise.all([
                    store.read('research/blocks/' + month, series), store.read('snapshot', series),
                ]);
                if ((published.value?.total ?? 0) !== totals.total) continue;
                if (totals.updatedThrough?.slice(0,7) !== month) totals.monthCount = 0;
                if (!block.value) block.value = emptyTransfers();
                validateBlock(block.value, totals.monthCount);
                addCompletion(totals, block.value, body, allowed);
                validateBlock(block.value, ++totals.monthCount);
                totals.updatedThrough = day;
                validate(totals, series);
                creditsFor(summarize(totals), series, policy.mode); // Refuse to commit a view that cannot be published.
                const split = Object.fromEntries(ids.map(id => [id, totals.rows[id].creditUnits]));
                published.value = {series:totals.series, total:totals.total, updatedThrough:day,
                    alphabetical:totals.alphabetical, split};
                changes.push(block, published);
            }
            if (await store.commit(changes)) return receipt.value;
        }
        return 'busy';
    }

    return {leaderboard, submit};
}

module.exports = {service, reviewedPolicy};
