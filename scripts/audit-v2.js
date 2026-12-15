'use strict';

const {createHash} = require('node:crypto');
const dimensions = require('../data/v2/dimensions.json');
const systems = require('../data/v2/systems.json');
const scoring = require('../js/scoring-v2')(dimensions);

// Reuse each partial sum for all its descendants. The hash covers all distances
// in question/option order (last question varies fastest), then catalogue order.
function audit() {
    scoring.validateCatalogue(systems);
    const costs = dimensions.map(({id, options}) => options.map(({value}) =>
        systems.map(s => scoring.dimensionDistance(id, value, s.profile[id]))));
    const sums = Array.from({length: costs.length + 1}, () => new Uint8Array(systems.length));
    const hash = createHash('sha256');
    const winners = new Set();
    const sole = systems.map(() => 0);
    const sizes = Array(systems.length + 1).fill(0);
    // A double can represent a 44-bit subset exactly. JS bitwise operators cannot.
    const flags = systems.map((_, i) => 2 ** i);
    if (flags.length > 53) throw new Error('Use a larger winning-set representation');

    function visit(depth) {
        const row = sums[depth];
        if (depth < costs.length) {
            const next = sums[depth + 1];
            for (const option of costs[depth]) {
                for (let i = 0; i < row.length; i++) next[i] = row[i] + option[i];
                visit(depth + 1);
            }
            return;
        }
        hash.update(row);
        let best = Infinity, count = 0, mask = 0, first;
        for (let i = 0; i < row.length; i++) {
            if (row[i] < best) {
                best = row[i];
                count = 0;
                mask = 0;
                first = i;
            }
            if (row[i] === best) {
                mask += flags[i];
                count++;
            }
        }
        winners.add(mask);
        sizes[count]++;
        if (count === 1) sole[first]++;
    }
    visit(0);
    const total = sizes.reduce((a,b) => a+b, 0);
    return {
        total, tied: total - sizes[1], largestTie: sizes.findLastIndex(n => n > 0),
        winningSets: winners.size, smallestSoleCount: Math.min(...sole),
        distanceHash: hash.digest('hex')
    };
}

if (require.main === module) console.log(audit());
module.exports = {audit};
