'use strict';

// Only the build supplies an API address. No configuration comes from links or storage.
const communityApi = document.querySelector('meta[name="community-api"]')?.content;
const secondBoard = typeof CommunityV2 !== 'undefined';
const communityEdition = secondBoard ? CommunityV2 : Catalogue.current;

async function communityStats(url = communityApi + '/leaderboard') {
    try {
        const response = await fetch(url, {credentials:'omit', redirect:'error',
            referrerPolicy:'no-referrer', signal:AbortSignal.timeout(5000)});
        if (!response.ok) throw new Error();
        if (secondBoard) return {...CommunityV2.validate(await response.json(), systems), status:'ready'};
        const {series, mode, estimateId, total, historicalTotal, historicalAsOf, communityTotal, catalogueTotals, ranked, updatedThrough} =
            await response.json();
        const units = 720720;
        if (series !== 'community-v1' || !['alphabetical','split'].includes(mode) ||
            (mode === 'split' && (typeof estimateId !== 'string' || !estimateId.trim())) ||
            historicalTotal !== 980 || historicalAsOf !== '2026-12-13' ||
            !Number.isSafeInteger(catalogueTotals?.['v1-40']) || catalogueTotals['v1-40'] < 0 ||
            !Number.isSafeInteger(catalogueTotals[Catalogue.current.catalogue]) || catalogueTotals[Catalogue.current.catalogue] < 0 ||
            catalogueTotals['v1-40'] + catalogueTotals[Catalogue.current.catalogue] !== communityTotal ||
            !Number.isSafeInteger(communityTotal) || communityTotal < 0 || total !== communityTotal + 980 ||
            !Number.isSafeInteger(total * units) || !/^\d{4}-\d\d-\d\d$/.test(updatedThrough) ||
            updatedThrough < historicalAsOf || !Number.isFinite(Date.parse(updatedThrough)) ||
            new Date(updatedThrough).toISOString().slice(0,10) !== updatedThrough ||
            ranked.length !== 40 || new Set(ranked.map(row => row.id)).size !== 40 ||
            ranked.reduce((n,row) => n + row.creditUnits, 0) !== total * units) throw new Error();
        const counts = Object.fromEntries(ranked.map(({id, creditUnits}) => {
            const name = Catalogue.resolve(id);
            if (!name || Catalogue.id(name) !== id || !Number.isSafeInteger(creditUnits) ||
                creditUnits < 0 || (mode === 'alphabetical' && creditUnits % units)) throw new Error();
            return [name, creditUnits / units];
        }));
        return {status:'ready', mode, counts, total, catalogueTotals, asOf:updatedThrough};
    } catch {
        return {status:'unavailable'};
    }
}

function setupParticipation() {
    if (!communityApi) return;
    const marker = 'metaphysics:leaderboard:' + (secondBoard ? communityEdition.series : communityEdition.catalogue);
    const preference = 'metaphysics:leaderboard:off';
    const settings = document.getElementById('participation');
    const final = document.getElementById('participation-final');
    if (!settings || !final) return;
    const controls = [settings, final].map(el => el.querySelector('input'));
    const choice = document.getElementById('commitment-select');
    const sharing = secondBoard ? ['commitment-sharing','commitment-sharing-final'].map(id => document.getElementById(id)) : [];
    let sharedId = '';
    // Consent belongs only to this choice and attempt. Never restore it from browser storage.
    function syncCommitment() {
        if (!secondBoard) return;
        const available = !settings.hidden && controls.every(input => input.checked) && choice.value;
        if (!available || sharedId !== choice.value) sharedId = '';
        sharing[0].hidden = !available;
        sharing[1].hidden = !available || final.hidden;
        sharing[1].querySelector('strong').textContent = choice.selectedOptions[0]?.textContent ?? '';
        for (const el of sharing) el.querySelector('input').checked = Boolean(sharedId);
    }
    const reminder = document.getElementById('participation-reminder');
    const status = document.getElementById('contribution-status');
    const already = 'You’ve already contributed to this edition in this browser. Retakes stay private.';
    const pending = 'Your earlier contribution hasn’t been confirmed. This attempt will stay private.';
    const local = 'This result stays on this device.';
    const enabled = () => controls.every(input => input.checked) && !localStorage.getItem(preference);
    const show = text => { status.hidden = false; status.textContent = text; };
    function disable(text) {
        settings.hidden = final.hidden = true;
        syncCommitment();
        reminder.hidden = false;
        reminder.textContent = text;
    }
    function sync(on) {
        for (const input of controls) input.checked = on;
        syncCommitment();
    }

    async function post(route, data) {
        const response = await fetch(communityApi + route, {
            method:'POST', credentials:'omit', referrerPolicy:'no-referrer', redirect:'error',
            headers:{'Content-Type':'application/json'}, signal:AbortSignal.timeout(10000),
            body:JSON.stringify({series:communityEdition.series, ...data}),
        });
        const {status} = await response.json();
        if (response.ok && ['accepted','cancelled'].includes(status)) return status;
        // Only a direct rejection proves that the attempt did not count.
        // An unsuccessful receipt lookup leaves the original outcome unknown.
        if (route === '/contributions') {
            if (response.status === 400 && status === 'invalid') return 'cancelled';
            if ((response.status === 503 && status === 'paused') ||
                (response.status === 429 && status === 'limited')) return 'paused';
        }
        throw new Error('Unconfirmed contribution');
    }

    // Keep only the receipt on an ambiguous outcome. Reconciliation either
    // confirms it or permanently closes it before another attempt can count.
    function remember(result) {
        if (result === 'accepted') localStorage.setItem(marker,'accepted');
        else localStorage.removeItem(marker);
    }

    async function finish(payload) {
        try {
            if (!enabled()) return show(local);
            const destination = secondBoard ? 'Human perspectives' : 'the leaderboard';
            show('Updating ' + destination + '…');
            return await navigator.locks.request(marker, async () => {
                if (!enabled()) return show(local);
                const prior = localStorage.getItem(marker);
                if (prior !== null) return show(prior === 'accepted' ? already : pending);
                const receipt = crypto.randomUUID();
                localStorage.setItem(marker,receipt);
                let result;
                try {
                    const submission = {receipt, ...payload};
                    if (sharedId && sharedId === choice.value) submission.commitment = sharedId;
                    result = await post('/contributions', submission);
                } catch {
                    result = await post('/resolve', {receipt});
                }
                remember(result);
                if (result === 'accepted') {
                    show('Your result was added to ' + destination + '.');
                    return true;
                } else if (result === 'paused') {
                    show((secondBoard ? 'Submissions' : 'Leaderboard submissions') + ' are paused. This result was not added.');
                } else {
                    show('Your result was not added to ' + destination + '.');
                }
            });
        } catch {
            show(secondBoard ? 'Couldn’t confirm your contribution. Your quiz result is still available.'
                : 'Couldn’t confirm a leaderboard update. Your quiz result is still available.');
        }
    }

    try {
        if (!navigator.locks || !crypto.randomUUID) return;
        const prior = localStorage.getItem(marker);
        if (prior !== null) {
            disable(prior === 'accepted' ? already : pending);
            if (/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(prior) &&
                !localStorage.getItem(preference)) {
                navigator.locks.request(marker, async () => {
                    if (localStorage.getItem(marker) !== prior) return;
                    const result = await post('/resolve', {receipt:prior});
                    remember(result);
                    disable(result === 'accepted' ? already : 'No earlier result was counted. You can contribute on your next quiz.');
                }).catch(() => disable(pending));
            }
            return;
        }
        settings.hidden = false;
        sync(!localStorage.getItem(preference));
        if (secondBoard) {
            choice.addEventListener('change', syncCommitment);
            for (const el of sharing) el.querySelector('input').onchange = event => {
                sharedId = event.target.checked ? choice.value : '';
                syncCommitment();
            };
        }
        for (const input of controls) input.onchange = () => {
            sync(input.checked);
            try {
                if (input.checked) localStorage.removeItem(preference);
                else localStorage.setItem(preference,'off');
            } catch {
                sync(false);
                disable(local);
            }
        };
        window.addEventListener('storage', event => {
            if (event.key === preference && event.newValue) sync(false);
            if (event.key === marker && event.newValue) disable(event.newValue === 'accepted' ? already : pending);
        });
        return {
            lastQuestion: last => { final.hidden = !last || settings.hidden; syncCommitment(); },
            finish: payload => { if (!settings.hidden && !final.hidden) return finish(payload); },
        };
    } catch {
        disable(local);
    }
}

// Load the whole board once after confirmation. Changing breakdowns, including
// while the request is in flight, only changes the local selection.
function setupResultCommunity() {
    if (!communityApi) return;
    const panel = document.getElementById('result-community');
    const standing = document.getElementById('community-standing');
    let selected, rows, board;
    function select(name) {
        selected = name;
        panel.hidden = false;
        // An empty second-edition board has no system rows. Private attempts
        // also skip the board request, so link to the overview in either case.
        const target = secondBoard && !board?.total ? '' : '#' + Catalogue.id(name);
        document.getElementById('community-link').href = 'leaderboard.html' + target;
        if (!rows) return;
        if (secondBoard) {
            const row = rows.find(r => r.id === Catalogue.id(name));
            const total = board.total.toLocaleString('en');
            standing.textContent = board.total
                ? 'Closest match for ' + row.matches.toLocaleString('en') + ' of ' + total +
                    (board.total === 1 ? ' shared result.' : ' shared results.')
                : '';
            return;
        }
        const {rank, tied, value, percent} = rows.find(row => row.name === name);
        const place = (tied ? 'Tied for #' : '#') + rank + ' of ' + rows.length;
        const total = board.total.toLocaleString('en');
        const share = board.mode === 'split'
            ? value + ' points · ' + percent + ' estimated share'
            : value + ' of ' + total + ' results (' + percent + ')';
        standing.textContent = place + ' · ' + share;
    }
    async function load() {
        board = await communityStats();
        if (board.status !== 'ready') return;
        rows = secondBoard ? board.rows : leaderboardRows(board);
        select(selected);
    }
    return {select, load};
}

// The archive and live views use the same competition ranks. Group before
// rounding so different fractional totals never become a tie on screen.
function leaderboardRows({counts, total}) {
    const sorted = Object.entries(counts).sort(([a, x], [b, y]) => y - x || a.localeCompare(b, 'en'));
    let rank;
    return sorted.map(([name, count], i) => {
        if (!i || count !== sorted[i - 1][1]) rank = i + 1;
        const share = 100 * count / total;
        return {
            name, rank,
            tied: rank !== i + 1 || sorted[i + 1]?.[1] === count,
            value: count.toLocaleString('en', {maximumFractionDigits: 2}),
            percent: share > 0 && share < .05 ? '<0.1%' : share.toFixed(1) + '%',
            width: (100 * count / sorted[0][1]).toFixed(1) + '%',
        };
    });
}
