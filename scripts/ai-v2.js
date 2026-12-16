// Second-edition studies never import answers, menus or scores from the v1 archive.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {counts, date, modelRegistry, presentation} = require('./ai-report');
const {hash, readBundles, validateBundles} = require('./ai-publication');
const dimensions = require('../data/v2/dimensions.json');
const systems = require('../data/v2/systems.json');
const scoring = require('../js/scoring-v2')(dimensions);
const menu = systems.map(s => s.id);
const axes = dimensions.map(d => d.id);
const options = Object.fromEntries(dimensions.map(d => [d.id, d.options.map(o => o.value)]));
const folder = path.join(__dirname, '../studies/v2/published');

function analyze(runs) {
    const picks = [], scores = [], quizzes = [];
    for (const {replicate, answers, direct} of runs) {
        if (direct.status === 'valid') {
            assert.ok(menu.includes(direct.system), 'Unknown v2 selection');
            picks.push(direct.system);
        } else assert.ok(['missing', 'invalid'].includes(direct.status) && direct.system === null);
        let common = null;
        if (answers !== null) {
            const ranked = scoring.rank(answers, systems);
            quizzes.push(answers);
            common = {
                leaders: ranked[0].matches.map(m => m.system.id),
                distances: Object.fromEntries(ranked.flatMap(g => g.matches.map(m => [m.system.id, g.distance]))),
            };
        }
        scores.push({replicate, common});
    }
    const valid = scores.map(r => r.common).filter(Boolean);
    const rows = valid.length ? menu.map(system => {
        const distances = valid.map(r => r.distances[system]);
        const distanceSum = distances.reduce((sum, n) => sum + n, 0);
        const bits = valid.length * scoring.maximum;
        const mean = 100 * (bits - distanceSum) / bits;
        const variance = distances.reduce((sum, d) => sum + (scoring.similarity(d) - mean) ** 2, 0) / valid.length;
        const first = valid.filter(r => r.leaders.includes(system));
        const matchedBits = first.reduce((sum, r) => sum + scoring.maximum - r.distances[system], 0);
        return {system, mean, deviation:Math.sqrt(variance), distanceSum, first:first.length, matchedBits};
    }) : [];
    rows.sort((a,b) => a.distanceSum - b.distanceSum || a.system.localeCompare(b.system, 'en'));
    return {
        replicates:runs.length, validQuizzes:valid.length, scores,
        direct:{valid:picks.length, counts:counts(picks, menu),
            missing:runs.filter(r => r.direct.status === 'missing').length,
            invalid:runs.filter(r => r.direct.status === 'invalid').length},
        profiles:new Set(quizzes.map(p => JSON.stringify(axes.map(k => p[k])))).size,
        answers:Object.fromEntries(axes.map(k => [k, counts(quizzes.map(p => p[k]), options[k])])),
        common:valid.length ? {systems:rows, tiedRuns:valid.filter(r => r.leaders.length > 1).length,
            meanLeaders:rows.filter(r => r.distanceSum === rows[0].distanceSum).map(r => r.system)} : null,
    };
}

function build(models, series) {
    const registry = modelRegistry(models);
    const results = series.map(input => {
        const {study, condition, version} = input;
        assert.ok(registry.has(version));
        const {scores, ...summary} = analyze(input.runs);
        const runs = input.runs.map((run, i) => {
            assert.ok(date(run.evaluatedOn) && run.order);
            const order = presentation(run.order, menu, axes, options);
            return {...run, order, common:scores[i].common};
        });
        return {...input, key:[study,condition,version].join('/'), runs, summary};
    });
    return {schema:2, scoring:'v2-hamming', commonCatalogue:'v2-44', models:[...registry.values()], series:results};
}

function published(bundles = readBundles(folder)) {
    for (const [file, digest] of Object.entries(require('../studies/v2/inputs.json'))) {
        assert.equal(hash(fs.readFileSync(path.resolve(__dirname, '..', file))), digest, 'V2 study inputs changed');
    }
    const {models, series} = validateBundles(bundles, true);
    // All published versions must see the same menus and response positions in each round.
    const report = build([...models.values()], series);
    const orders = report.series.map(s => s.runs.map(r => r.order));
    for (const schedule of orders.slice(1)) assert.deepEqual(schedule, orders[0], 'Unmatched v2 study schedule');
    return report;
}

module.exports = {analyze, build, published, folder};
