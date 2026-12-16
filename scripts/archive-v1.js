'use strict';
const {edition, current, ids, units} = require('./community');
const baseline = require('../data/first-matches-v1.json');

// Accept only a complete public alphabetical snapshot. Never copy private Firestore data.
function snapshot(bytes) {
    const {series, mode, historicalTotal, historicalAsOf, catalogueTotals, communityTotal, total,
        updatedThrough, ranked} = JSON.parse(bytes);
    const old = catalogueTotals[edition.catalogue], recent = catalogueTotals[current.catalogue];
    const count = n => Number.isSafeInteger(n) && n >= 0;
    if (series !== edition.series || mode !== 'alphabetical' || historicalTotal !== 980 ||
        historicalAsOf !== baseline.asOf || !count(old) || !count(recent) ||
        communityTotal !== old + recent || total !== 980 + communityTotal || !count(total * units) ||
        !/^\d{4}-\d\d-\d\d$/.test(updatedThrough) || updatedThrough < historicalAsOf ||
        new Date(updatedThrough).toISOString().slice(0,10) !== updatedThrough ||
        !Array.isArray(ranked) || ranked.length !== ids.length) throw Error('Invalid first-edition snapshot');
    const remaining = new Set(ids);
    const rows = ranked.map(({id,creditUnits}) => {
        if (!remaining.delete(id) || !count(creditUnits) || creditUnits % units ||
            creditUnits < baseline.counts[id] * units) throw Error('Invalid first-edition row');
        return {id,creditUnits};
    });
    if (rows.reduce((n,r) => n+r.creditUnits,0) !== total * units) throw Error('Incomplete first-edition snapshot');
    return JSON.stringify({series,mode,historicalTotal,historicalAsOf,total,updatedThrough,communityTotal,
        catalogueTotals:{[edition.catalogue]:old,[current.catalogue]:recent}, ranked:rows});
}

// The first edition is mounted as a complete subtree. Its relative links, assets,
// study downloads, profile fragments and query strings stay within the archive.
function page(html, latest = '../v2/', frozen = false) {
    if (html.includes('name="community-api"')) throw Error('Archive cannot inherit an active API');
    if (frozen && html.includes('class="leaderboard"')) {
        html = html.replace('</head>', '<meta name="archive-board" content="data/final-board.json"></head>');
    }
    return html.replace('<html lang="en">', '<html lang="en" data-edition="archive">')
        .replace('</head>', '<meta name="robots" content="noindex"></head>')
        .replace('<header></header>', `<header></header>
        <aside class="edition-notice" aria-label="First edition archive">
            <div><strong>First edition · Archived</strong>
                <span>This is the original eight-question quiz. The latest edition covers 44 systems in eleven questions.</span>
            </div>
            <a class="action-link" href="${latest}quiz.html">Take the latest quiz</a>
        </aside>`);
}
const checksum = bytes => require('node:crypto').createHash('sha256').update(bytes).digest('hex');
function pinnedSnapshot(bytes, digest) {
    if (checksum(bytes) !== digest) throw Error('First-edition snapshot checksum mismatch');
    const publicData = snapshot(bytes);
    if (bytes.toString() !== publicData) throw Error('Use only the normalized public snapshot');
    return publicData;
}

if (require.main === module) {
    const fs = require('node:fs');
    if (process.argv.length !== 3) throw Error('Supply the final public v1 leaderboard response file');
    const data = snapshot(fs.readFileSync(process.argv[2]));
    const {updatedThrough, total, catalogueTotals} = JSON.parse(data);
    fs.writeFileSync('data/final-board-v1.json', data, {flag:'wx'});
    console.log({updatedThrough, total, catalogueTotals, snapshotSha256:checksum(data)});
}
module.exports = {page, snapshot, pinnedSnapshot};
