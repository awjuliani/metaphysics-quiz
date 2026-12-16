'use strict';

function perspectivePercentage(board, row, key) {
    const [n, d] = CommunityV2.fraction(row, key, board.total, board.identificationTotal);
    if (!d) return '—';
    return n && 100*n/d < .01 ? '<0.01%' : (100*n/d).toFixed(2) + '%';
}
function perspectiveLink(row) {
    const link = document.createElement('a');
    link.href = Catalogue.profile(Catalogue.resolve(row.id));
    link.textContent = Catalogue.resolve(row.id);
    return link;
}
// Human and AI comparisons use exact fractions. The fourth column has its own sample.
function renderPerspectiveTable(board, ai = false) {
    const byId = id => document.getElementById(id);
    const {metrics, ranked} = CommunityV2;
    byId('perspective-table').innerHTML = `
        <div class="board-sort">
            <label for="sort-metric">Rank by</label>
            <select id="sort-metric">
                <option value="rate">Match rate</option>
                <option value="matched">When matched</option>
                <option value="overall">Overall similarity</option>
                <option value="identification">Identification rate</option>
            </select>
            <button class="outline" id="sort-direction" type="button"></button>
        </div>
        <p id="sort-status" class="sr-only" role="status"></p>
        <table id="community-table" aria-label="System rankings">
            <thead>
                <tr>
                    <th scope="col">Rank</th>
                    <th scope="col">System</th>
                    <th scope="col"><button type="button" data-sort="rate">Match rate</button></th>
                    <th scope="col"><button type="button" data-sort="matched">When matched</button></th>
                    <th scope="col"><button type="button" data-sort="overall">Overall similarity</button></th>
                    <th scope="col"><button type="button" data-sort="identification">Identification rate</button></th>
                </tr>
            </thead>
            <tbody></tbody>
        </table>
    `;
    if (ai) {
        for (const label of document.querySelectorAll('#perspective-table [value="identification"], #perspective-table [data-sort="identification"]')) {
            label.textContent = 'Direct selection';
        }
    }
    const table = byId('community-table');
    const field = byId('sort-metric');
    const direction = byId('sort-direction');
    const params = new URLSearchParams(location.search);
    const requested = ai && params.get('sort') === 'direct' ? 'identification' : params.get('sort');
    let sort = metrics.includes(requested) ? requested : 'rate';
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
            const link = perspectiveLink(row);
            link.className = 'system-chip';
            th.append(link);
            tr.append(th);
            for (const key of metrics) {
                const cell = tr.insertCell();
                const label = document.createElement('span');
                label.className = 'mobile-label';
                label.textContent = field.querySelector('[value="' + key + '"]').textContent;
                const unavailable = ai && key === 'identification' && row.identifications == null;
                cell.append(label,unavailable ? 'Not offered' : perspectivePercentage(board,row,key));
                if (key === sort) cell.className = 'selected-metric';
                if (key === 'overall' && row.deviation != null) {
                    const spread = document.createElement('small');
                    spread.textContent = '± ' + row.deviation.toFixed(2);
                    cell.append(spread);
                }
                if ((key === 'rate' && board.total) || (key === 'identification' && !unavailable && board.identificationTotal)) {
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
        params.set('sort',ai && sort === 'identification' ? 'direct' : sort);
        params.set('order',asc ? 'asc' : 'desc');
        history.replaceState(null,'','?' + params + location.hash);
        render();
    }
    for (const button of table.querySelectorAll('button')) button.onclick = () => change(button.dataset.sort);
    field.onchange = () => change(field.value);
    direction.onclick = () => change(sort);
    render();
    highlight(true);
    window.addEventListener('hashchange',() => highlight(true));
}
