'use strict';

initDataLoader(async () => {
    const byId = id => document.getElementById(id);
    const {metrics, fraction, ranked, minimumMatches} = CommunityV2;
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
    function percentage(row, key) {
        const [n, d] = fraction(row, key, board.total, board.identificationTotal);
        if (!d) return '—';
        return n && 100*n/d < .01 ? '<0.01%' : (100*n/d).toFixed(2) + '%';
    }
    function systemLink(row) {
        const link = document.createElement('a');
        link.href = Catalogue.profile(Catalogue.resolve(row.id));
        link.textContent = Catalogue.resolve(row.id);
        return link;
    }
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
                show.append(summary,...winners.map(systemLink));
                names.replaceChildren(show);
            } else names.append(...winners.map(systemLink));
            detail.textContent = percentage(winners[0],key) + (winners.length > 1 ? ' each' :
                key === 'matched' ? ' · ' + winners[0].matches.toLocaleString('en') + ' matches' : '');
        } else {
            names.textContent = 'Awaiting more matches';
            detail.textContent = 'Minimum of ' + minimumMatches + ' per system';
        }
        item.append(title,names,detail);
        byId('findings').append(item);
    }

    const table = byId('community-table');
    const field = byId('sort-metric');
    const direction = byId('sort-direction');
    const params = new URLSearchParams(location.search);
    let sort = metrics.includes(params.get('sort')) ? params.get('sort') : 'rate';
    let asc = params.get('order') === 'asc';
    function highlight(scroll) {
        table.querySelector('[aria-current]')?.removeAttribute('aria-current');
        const row = byId(location.hash.slice(1));
        if (row && table.tBodies[0].contains(row) && row.tagName === 'TR') {
            row.setAttribute('aria-current','location');
            if (scroll) row.scrollIntoView({block:'center'});
        }
    }
    function render() {
        field.value = sort;
        direction.textContent = asc ? '↑' : '↓';
        direction.setAttribute('aria-label',asc ? 'Sort highest first' : 'Sort lowest first');
        byId('sort-status').textContent = field.selectedOptions[0].textContent + (asc ? ', lowest first' : ', highest first');
        for (const button of table.querySelectorAll('button')) {
            if (button.dataset.sort === sort) button.parentElement.setAttribute('aria-sort',asc ? 'ascending' : 'descending');
            else button.parentElement.removeAttribute('aria-sort');
        }
        const body = table.tBodies[0];
        body.replaceChildren();
        for (const row of ranked(board,sort,asc)) {
            const tr = body.insertRow();
            tr.id = row.id;
            tr.insertCell().textContent = row.rank ?? '—';
            const th = document.createElement('th');
            th.scope = 'row';
            const link = systemLink(row);
            link.className = 'system-chip';
            th.append(link);
            tr.append(th);
            for (const key of metrics) {
                const cell = tr.insertCell();
                const label = document.createElement('span');
                label.className = 'mobile-label';
                label.textContent = field.querySelector('[value="' + key + '"]').textContent;
                cell.append(label,percentage(row,key));
                if (key === sort) cell.className = 'selected-metric';
                if (key === 'rate' || (key === 'identification' && board.identificationTotal)) {
                    const count = document.createElement('small');
                    const n = key === 'rate' ? row.matches : row.identifications;
                    const unit = key === 'rate' ? (n === 1 ? ' match' : ' matches') : (n === 1 ? ' choice' : ' choices');
                    count.textContent = n.toLocaleString('en') + unit;
                    cell.append(count);
                }
            }
        }
        highlight(false);
    }
    function change(key) {
        asc = key === sort && !asc;
        sort = key;
        params.set('sort',sort);
        params.set('order',asc ? 'asc' : 'desc');
        history.replaceState(null,'','?' + params + location.hash);
        render();
    }
    for (const button of table.querySelectorAll('button')) button.onclick = () => change(button.dataset.sort);
    field.onchange = () => change(field.value);
    direction.onclick = () => change(sort);
    byId('community-results').hidden = false;
    render();
    highlight(true);
    window.addEventListener('hashchange',() => highlight(true));
});
