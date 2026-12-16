'use strict';

// The *Bits totals store agreement in integer thirds of a weighted step.
const CommunityV2 = (() => {
    const series = 'community-v2-cornerstones';
    const catalogue = 'v2-44-nahua';
    const maxTie = 9;
    const maximum = 72;
    const minimumMatches = 10; // Headline only. Include smaller samples in the table.
    const metrics = ['rate', 'matched', 'overall', 'identification'];
    const count = n => Number.isSafeInteger(n) && n >= 0;

    function validate(board, systems) {
        const {total, identificationTotal, updatedThrough, rows} = board;
        if (board.series !== series || board.catalogue !== catalogue || !count(total) || !count(total * maximum) ||
            !count(identificationTotal) || identificationTotal > total ||
            (total === 0 ? updatedThrough !== null : !/^\d{4}-\d\d-\d\d$/.test(updatedThrough) ||
                new Date(updatedThrough).toISOString().slice(0, 10) !== updatedThrough) ||
            !Array.isArray(rows) || rows.length !== systems.length) throw Error('Invalid second-edition totals');
        const expected = new Set(systems.map(s => s.id));
        let appearances = 0, identified = 0;
        for (const {id, matches, matchedBits, overallBits, identifications} of rows) {
            if (!expected.delete(id) || ![matches, matchedBits, overallBits, identifications].every(count) ||
                matches > total || matchedBits > matches * maximum || overallBits < matchedBits ||
                overallBits - matchedBits > (total - matches) * maximum) throw Error('Invalid system totals');
            appearances += matches;
            identified += identifications;
        }
        if (identified !== identificationTotal) throw Error('Invalid identification total');
        if (appearances < total || appearances > maxTie * total) throw Error('Invalid match total');
        return board;
    }

    function fraction(row, metric, total, identificationTotal) {
        if (metric === 'identification') return row.identifications == null ? [0,0] : [row.identifications, identificationTotal];
        if (metric === 'rate') return [row.matches, total];
        if (metric === 'matched') return [row.matchedBits, maximum * row.matches];
        return [row.overallBits, maximum * total];
    }

    // Missing averages sort last in both directions. Compare exact ratios before rounding.
    function ranked(board, metric, ascending = false) {
        const rows = board.rows.map(row => {
            const [n, d] = fraction(row, metric, board.total, board.identificationTotal);
            return {...row, n, d};
        });
        function compare(a, b, lowFirst = false) {
            if (!a.d || !b.d) return Number(!a.d) - Number(!b.d);
            const delta = BigInt(a.n) * BigInt(b.d) - BigInt(b.n) * BigInt(a.d);
            return Math.sign(Number(delta)) * (lowFirst ? 1 : -1);
        }
        rows.sort((a,b) => compare(a,b) || a.id.localeCompare(b.id,'en'));
        let rank;
        rows.forEach((row, i) => {
            if (!i || compare(row, rows[i-1])) rank = i + 1;
            row.rank = row.d ? rank : null;
        });
        if (ascending) rows.sort((a,b) => compare(a,b,true) || a.id.localeCompare(b.id,'en'));
        return rows;
    }

    return {series, catalogue, maximum, maxTie, minimumMatches, metrics, validate, fraction, ranked};
})();
if (typeof module !== 'undefined') module.exports = CommunityV2;
