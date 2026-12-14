'use strict';

const {createHash} = require('node:crypto');
const {setTimeout: pause} = require('node:timers/promises');
const {edition, ids, units, allocation, emptyTotals, emptyTransfers, addCompletion, summarize,
    publicLeaderboard} = require('../scripts/community');

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const validCount = n => Number.isSafeInteger(n) && n >= 0;

function reviewedPolicy(bytes, expected) {
    if (!bytes || digest(bytes) !== expected) throw new Error('Estimate checksum mismatch');
    const policy = {mode:'split', estimate:JSON.parse(bytes)};
    publicLeaderboard(summarize(emptyTotals()), policy);
    return policy;
}

function validRequest(body, resolve, groups) {
    if (!body || body.series !== edition.series || typeof body.receipt !== 'string' ||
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

function validate(totals) {
    if (totals.series !== edition.series || !validCount(totals.total) || !validCount(totals.tied) ||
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

function service({store, groups, enabled = false, policy = {mode:'alphabetical'},
    dailyLimit = 500, now = () => new Date()}) {
    if (!validCount(dailyLimit)) throw new Error('Invalid write limit');

    function snapshot(totals) {
        const view = publicLeaderboard(summarize(totals), policy);
        return {...view, updatedThrough:totals.updatedThrough || view.historicalAsOf};
    }

    async function leaderboard() {
        const record = await store.read('snapshot');
        if (!record.value) {
            const state = await store.read('totals');
            if (state.value?.total) throw new Error('Missing snapshot');
            return snapshot(emptyTotals());
        }
        // This projection contains only aggregate inputs. Whitelist public fields
        // and select the operator's baseline on read, even while writes are paused.
        const {series, total, split, alphabetical, updatedThrough} = record.value;
        const ranked = ids.map(id => ({id, creditUnits:split[id]}));
        const view = publicLeaderboard({board:{series, total, ranked}, alphabetical}, policy);
        if (!/^\d{4}-\d\d-\d\d$/.test(updatedThrough)) throw new Error('Invalid snapshot date');
        return {...view, updatedThrough};
    }

    // Resolving a lost acknowledgement must also close an unused receipt.
    // Otherwise a delayed POST could count after a browser starts a new attempt.
    async function submit(body, resolve = false) {
        if (!validRequest(body, resolve, groups)) return 'invalid';
        if (!enabled && !resolve) return 'paused';
        const receiptKey = 'receipts/items/' + digest(edition.catalogue + '/' + body.receipt);
        for (let attempt = 0; attempt < 6; attempt++) {
            if (attempt) await pause(10 * 2 ** attempt + Math.random() * 25);
            const receipt = await store.read(receiptKey);
            if (receipt.value !== null) {
                if (!['accepted','cancelled'].includes(receipt.value)) throw new Error('Bad receipt');
                return receipt.value;
            }
            if (!enabled) return 'paused';
            const day = now().toISOString().slice(0,10);
            const state = await store.read('totals');
            if (!state.value) {
                // Another request may have initialized both between our two reads.
                if ((await store.read('snapshot')).value) continue;
                state.value = {...emptyTotals(), writes:0};
            }
            const totals = state.value;
            validate(totals);
            // A stale instance or a restored state ahead of the service clock
            // must not reopen a past daily allowance or an older research block.
            if (totals.day > day || totals.updatedThrough > day) return 'paused';
            if (totals.day !== day) {
                totals.day = day;
                totals.writes = 0;
            }
            if (totals.writes >= dailyLimit) return 'limited';
            totals.writes++;
            receipt.value = resolve ? 'cancelled' : 'accepted';
            const changes = [receipt, state];
            if (!resolve) {
                const month = day.slice(0,7);
                const [block, published] = await Promise.all([
                    store.read('research/blocks/' + month), store.read('snapshot'),
                ]);
                if ((published.value?.total ?? 0) !== totals.total) continue;
                if (totals.updatedThrough?.slice(0,7) !== month) totals.monthCount = 0;
                if (!block.value) block.value = emptyTransfers();
                validateBlock(block.value, totals.monthCount);
                addCompletion(totals, block.value, body, groups);
                validateBlock(block.value, ++totals.monthCount);
                totals.updatedThrough = day;
                validate(totals);
                snapshot(totals); // Refuse to commit a view that cannot be published.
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
