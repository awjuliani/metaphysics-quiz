// JSON over stdin keeps the Python tools and browser on the same scoring engine.
const fs = require('node:fs');
const v1 = require('../js/distance-calc');
const createV2Scoring = require('../js/scoring-v2');

function run({ dimensions, systems, action, responses, edition = 'v1' }) {
    if (edition !== 'v1' && edition !== 'v2') throw new Error('Unknown quiz edition');
    const scoring = edition === 'v2' ? createV2Scoring(dimensions) : v1;
    if (edition === 'v2') scoring.validateCatalogue(systems);
    else scoring.validateCatalogue(dimensions, systems);
    if (action === 'system-ids') {
        if (edition === 'v2') return Object.fromEntries(systems.map(s => [s.name, s.id]));
        const {id} = require('../js/catalogue');
        return Object.fromEntries(systems.map(s => [s.name, id(s.name)]));
    }
    if (action === 'score' || (edition === 'v2' && ['score-equal', 'score-cornerstones'].includes(action))) {
        const weighted = edition === 'v2' && action !== 'score-equal';
        const matcher = weighted ? scoring.forQuiz(systems, require('../data/v2/cornerstones.json')) : scoring;
        const rank = weighted ? matcher.rank : profile => scoring.rank(profile, systems);
        return responses.map(profile => rank(profile).flatMap(group =>
            group.matches.map(({ system, distance, percentage }) => ({
                name: system.name, distance, percentage,
                ...(weighted ? {maximum:matcher.maximum, unitsPerStep:matcher.unitsPerStep} : {})
            }))
        ));
    }
    if (edition === 'v1' && (action === 'tetralemma' || action === 'onehot')) {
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
