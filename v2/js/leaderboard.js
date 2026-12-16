'use strict';

initDataLoader(async () => {
    const byId = id => document.getElementById(id);
    const {ranked, minimumMatches} = CommunityV2;
    const preview = document.querySelector('meta[name="example-board"]');
    const demo = preview && new URLSearchParams(location.search).get('demo') === '1';
    if (preview) {
        const link = document.createElement('a');
        link.href = demo ? 'leaderboard.html' : 'leaderboard.html?demo=1';
        link.textContent = demo ? 'Back to local results' : 'See an example';
        byId('preview-note').append(demo ? 'Sample data · ' : 'Local preview · ', link);
        byId('preview-note').hidden = false;
    }
    const loading = byId('loading');
    const board = await communityStats(demo ? preview.content : undefined);
    if (board.status !== 'ready') {
        loading.textContent = 'Human perspectives unavailable. ';
        const retry = document.createElement('button');
        retry.className = 'outline';
        retry.textContent = 'Retry';
        retry.onclick = () => location.reload();
        loading.append(retry);
        return;
    }
    loading.hidden = true;
    if (!board.total) {
        byId('empty-board').hidden = false;
        return;
    }
    byId('total-count').textContent = board.total.toLocaleString('en');
    byId('count-label').textContent = (demo ? 'simulated' : 'shared') + (board.total === 1 ? ' result' : ' results');
    byId('identified-count').textContent = board.identificationTotal.toLocaleString('en');
    byId('identified-label').textContent = (demo ? 'simulated' : 'shared') +
        (board.identificationTotal === 1 ? ' commitment' : ' commitments');
    byId('through').textContent = demo ? '' : 'Through ' +
        new Date(board.updatedThrough).toLocaleDateString('en-US', {dateStyle:'medium', timeZone:'UTC'});
    byId('minimum').textContent = minimumMatches;
    const headings = {rate:'Most frequent match', matched:'Highest similarity when matched', overall:'Closest on average'};
    for (const [key,heading] of Object.entries(headings)) {
        const candidates = ranked(board,key).filter(row => key !== 'matched' || row.matches >= minimumMatches);
        const winners = candidates.filter(row => row.rank === candidates[0].rank);
        const item = document.createElement('div');
        const title = document.createElement('h2');
        title.textContent = heading;
        const names = document.createElement('div');
        const detail = document.createElement('p');
        detail.className = 'small';
        if (winners.length) {
            if (winners.length > 3) {
                const show = document.createElement('details');
                const summary = document.createElement('summary');
                summary.textContent = winners.length + ' systems tied';
                show.append(summary,...winners.map(perspectiveLink));
                names.replaceChildren(show);
            } else names.append(...winners.map(perspectiveLink));
            detail.textContent = perspectivePercentage(board,winners[0],key) + (winners.length > 1 ? ' each' :
                key === 'matched' ? ' · ' + winners[0].matches.toLocaleString('en') + ' matches' : '');
        } else {
            names.textContent = 'Awaiting more matches';
            detail.textContent = 'Minimum of ' + minimumMatches + ' per system';
        }
        item.append(title,names,detail);
        byId('findings').append(item);
    }

    byId('community-results').hidden = false;
    renderPerspectiveTable(board);
});
