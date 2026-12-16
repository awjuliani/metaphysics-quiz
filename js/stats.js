// Keep the return shape used by cached v1.6 leaderboard pages. Only public
// catalogue IDs and counts are in the file. Names and links come from Catalogue.
async function getSystemStats() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
        const response = await fetch('data/first-matches-v1.json', {
            integrity: 'sha256-reYfYzEz7EtOxd7TvYAB9Q8jV3G2Qjm6a7AEtAZLauc=',
            signal: controller.signal,
        });
        if (!response.ok) throw new Error('Archive unavailable');
        const {asOf, counts} = await response.json();
        const entries = Object.entries(counts).map(([id, count]) => {
            const name = Catalogue.resolve(id);
            if (!name || Catalogue.id(name) !== id || !Number.isSafeInteger(count) || count < 0) {
                throw new Error('Invalid first match');
            }
            return [name, count];
        });
        const total = entries.reduce((sum, [, count]) => sum + count, 0);
        if (entries.length !== 40 || total !== 980 || asOf !== '2026-12-13') throw new Error('Incomplete archive');
        return {status:'ready', counts:Object.fromEntries(entries), total, asOf};
    } catch {
        return {status:'unavailable'};
    } finally {
        clearTimeout(timer);
    }
}

async function renderLeaderboard() {
    const loading = document.getElementById('loading');
    const title = document.querySelector('h1');
    if (communityApi) {
        title.textContent = 'Leaderboard';
        document.title = 'Leaderboard · What’s Your Metaphysics?';
    }
    const snapshot = document.querySelector('meta[name="archive-board"]')?.content;
    const live = snapshot ? await communityStats(snapshot) : communityApi && await communityStats();
    const board = live?.status === 'ready' ? live : await getSystemStats();
    if (board.status !== 'ready') {
        loading.textContent = 'Leaderboard unavailable. ';
        const retry = document.createElement('button');
        retry.className = 'btn primary-btn';
        retry.textContent = 'Retry';
        retry.onclick = () => location.reload();
        loading.append(retry);
        return;
    }

    const {total, asOf, mode} = board;
    const note = document.querySelector('.history-note');
    const baseline = document.getElementById('baseline-note');
    if (mode) {
        note.textContent = mode === 'alphabetical'
            ? 'When closest matches tie, the system that comes first alphabetically gets the point. We use the original names to keep that order consistent.'
            : 'Tied matches split one point equally. Shares for the first 980 results are estimates.';
        const recent = board.catalogueTotals[Catalogue.current.catalogue];
        note.textContent = (snapshot ? 'The first-edition leaderboard is frozen. ' :
            'This board combines editions. Earlier results keep their original matches. ') + note.textContent;
        baseline.textContent = 'The first 980 results were recorded through December 13, 2026. Since then, we count the first result shared from each browser for this edition. The same person can use more than one browser. ' +
            'The v1.9 catalogue updated five placements. Results by catalogue — earlier editions ' +
            (total - recent).toLocaleString('en') + ' · v1.9 ' + recent.toLocaleString('en') + '.';
    } else {
        title.textContent = 'Historical leaderboard';
        document.title = 'Historical leaderboard · What’s Your Metaphysics?';
        note.textContent = (snapshot || communityApi ? 'Community results are unavailable. Showing the archive. ' : '') +
            'The earlier quiz recorded only the first system alphabetically by its original name when matches tied.';
        baseline.textContent = 'This archive may include repeat visitors. New results do not change the historical counts.';
    }

    const table = document.getElementById('board-template').content.firstElementChild.cloneNode(true);
    if (mode === 'split') table.querySelector('#count-heading').textContent = 'Points';
    const template = document.getElementById('rank-template');
    let group, previousRank;
    for (const {name, rank, value, percent, width} of leaderboardRows(board)) {
        if (rank !== previousRank) {
            previousRank = rank;
            group = table.createTBody();
            group.className = 'rank-group';
        }
        const row = template.content.firstElementChild.cloneNode(true);
        row.id = Catalogue.id(name);
        row.querySelector('.rank-number').textContent = rank;
        row.querySelector('.match-count').textContent = value;
        row.querySelector('.match-percent').textContent = percent;
        row.querySelector('.progress-bg').style.width = width;
        const link = row.querySelector('.system-chip');
        link.href = Catalogue.profile(name);
        link.textContent = name;
        group.append(row);
    }
    const date = document.getElementById('archive-date');
    date.dateTime = asOf;
    date.textContent = mode ? new Date(asOf).toLocaleDateString('en-US',
        {month:'short', day:'numeric', year:'numeric', timeZone:'UTC'}) : asOf;
    document.getElementById('total-count').textContent = total.toLocaleString('en');
    document.getElementById('total-banner').hidden = false;
    document.getElementById('rankings').append(table);
    loading.hidden = true;

    // The fragment may have been followed before the asynchronous rows existed.
    function followSystem() {
        table.querySelector('[aria-current]')?.removeAttribute('aria-current');
        const target = document.getElementById(location.hash.slice(1));
        if (!target?.classList.contains('rank-row')) return;
        target.setAttribute('aria-current', 'location');
        target.scrollIntoView({block:'center'});
    }
    window.addEventListener('hashchange', followSystem);
    followSystem();
}
