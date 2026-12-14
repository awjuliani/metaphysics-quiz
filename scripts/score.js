// JSON over stdin keeps the Python tools and browser on the same scoring engine.
const fs = require('node:fs');
const scoring = require('../js/distance-calc');

function run({ dimensions, systems, action, responses }) {
    scoring.validateCatalogue(dimensions, systems);
    if (action === 'system-ids') {
        const {id} = require('../js/catalogue');
        return Object.fromEntries(systems.map(s => [s.name, id(s.name)]));
    }
    if (action === 'validate') return true;
    if (action === 'score') {
        return responses.map(profile => scoring.rank(profile, systems).flatMap(group =>
            group.matches.map(({ system, distance, percentage }) => ({
                name: system.name, distance, percentage
            }))
        ));
    }
    if (action === 'tetralemma' || action === 'onehot') {
        return systems.map(a => systems.map(b => {
            const { distance, differences } = scoring.compare(a.profile, b.profile);
            // Preserve the original map's Euclidean geometry. Each unequal
            // one-hot category flips two bits regardless of its quiz cost.
            return Math.sqrt(action === 'tetralemma'
                ? distance : 2 * differences.filter(d => d.distance !== 0).length);
        }));
    }
    throw new Error('Unknown scoring action');
}

try {
    process.stdout.write(JSON.stringify(run(JSON.parse(fs.readFileSync(0, 'utf8')))));
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
