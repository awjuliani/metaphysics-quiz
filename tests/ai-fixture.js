const dimensions = require('../data/dimensions.json');
const systems = require('../data/systems.json');
const {id} = require('../js/catalogue');

// A mock final export from a collector. The private fields deliberately exercise the allowlist.
function simulation(model, latest) {
    const series = {
        study: 'simulation', condition: 'reference', version: latest.version, revision: 'mock-1',
        protocol: 'reference-1', questionnaire: 'v1', catalogue: 'v1-40', origin: 'recorded',
        runs: latest.runs.map(({answers, direct, replicate}) => ({
            replicate, evaluatedOn: '2026-12-13', answers: {...answers},
            direct: {status: direct.status, system: direct.system, raw: 'PRIVATE'},
            order: {
                dimensions: dimensions.map(d => d.id).reverse(),
                options: Object.fromEntries(dimensions.map(d => [d.id, d.options.map(o => o.value)])),
                direct: systems.map(s => id(s.name)).reverse(),
            },
            attempts: [{response: 'PRIVATE'}],
        })),
    };
    return {models: [model], series: [series]};
}

module.exports = {simulation};
