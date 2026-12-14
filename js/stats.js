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
    const {status, counts, total, asOf} = await getSystemStats();
    if (status !== 'ready') {
        loading.textContent = 'Historical leaderboard unavailable. ';
        const retry = document.createElement('button');
        retry.className = 'btn primary-btn';
        retry.textContent = 'Retry';
        retry.onclick = () => location.reload();
        loading.append(retry);
        return;
    }

    const template = document.getElementById('rank-template');
    const rankings = document.getElementById('rankings');
    const sorted = Object.entries(counts).sort(([a, x], [b, y]) => y - x || a.localeCompare(b, 'en'));
    const max = sorted[0][1];
    let list;
    sorted.forEach(([name, count], index) => {
        // Equal counts share a row. The following rank skips all members of the tie.
        if (!index || count !== sorted[index - 1][1]) {
            const row = template.content.firstElementChild.cloneNode(true);
            row.querySelector('.rank-number').textContent = index + 1;
            row.querySelector('.match-count').textContent = count.toLocaleString();
            row.querySelector('.match-percent').textContent = (100 * count / total).toFixed(1) + '%';
            row.querySelector('.progress-bg').style.width = (100 * count / max).toFixed(1) + '%';
            list = row.querySelector('.systems-list');
            rankings.append(row);
        }
        const link = document.createElement('a');
        link.className = 'system-chip';
        link.href = Catalogue.profile(name);
        link.textContent = name;
        list.append(link);
    });
    document.getElementById('archive-date').textContent = asOf;
    document.getElementById('total-count').textContent = total.toLocaleString();
    document.getElementById('total-banner').hidden = false;
    loading.hidden = true;
}
