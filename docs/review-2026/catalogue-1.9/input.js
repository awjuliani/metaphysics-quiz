// Show the published prose and quiz wording without revealing the incumbent scores.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {mkdirSync} = require('node:fs');
const path = require('node:path');
const Catalogue = require('../../../js/catalogue');
const dimensions = require('../../../data/dimensions.json');
const systems = require('../../../data/systems.json').map(({name, description, primary_source}) =>
    ({id: Catalogue.id(name), name, description, primary_source}));
const reviewers = ['codex', 'claude', 'gemini'];
const hash = value => createHash('sha256').update(value).digest('hex');
assert.equal(hash(JSON.stringify({dimensions, systems})),
    '919e8e4fefd4327541534c06ae6531b3d66f6df07f9f196139b0aa02f8c9f292',
    'Review inputs have changed. Use the v1.8.0 catalogue, IDs and questions.');

function shuffle(items, seed) {
    return items.map((item, i) => [hash(seed + '/' + i), item]).sort().map(([, item]) => item);
}

function input(reviewer) {
    const index = reviewers.indexOf(reviewer);
    assert(index >= 0, 'Choose codex, claude or gemini');
    // Rotate each shuffled list so an option occupies a different position for each reviewer.
    const questions = dimensions.map(d => {
        const options = shuffle(d.options, d.id);
        return {...d, options: options.slice(index).concat(options.slice(0, index))};
    });
    return {dimensions: questions, systems: shuffle(systems, reviewer)};
}

if (require.main === module) {
    const [, , reviewer, section] = process.argv;
    const data = input(reviewer);
    assert(!section || ['dimensions', 'systems'].includes(section), 'Expected dimensions or systems');
    mkdirSync(path.join(__dirname, 'responses'), {recursive: true});
    console.log(JSON.stringify(section ? data[section] : data, null, 2));
}

module.exports = {input, dimensions, systems, reviewers};
