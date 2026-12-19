// Second-edition studies never import answers, menus or scores from the v1 archive.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {counts, date, modelRegistry, presentation} = require('./ai-report');
const {hash, readBundles, validateBundles} = require('./ai-publication');
const dimensions = require('../data/v2/dimensions.json');
const current = require('../js/community-v2').catalogue;
const original = 'v2-44';
const catalogues = {
    [current]: require('../data/v2/systems.json'),
    [original]: require('../studies/v2/original/systems.json'),
};
function catalogue(key) {
    assert(Object.hasOwn(catalogues,key), 'Unknown v2 catalogue');
    return catalogues[key];
}
const hamming = require('../js/scoring-v2')(dimensions);
const axes = dimensions.map(d => d.id);
const options = Object.fromEntries(dimensions.map(d => [d.id, d.options.map(o => o.value)]));
const folder = path.join(__dirname, '../studies/v2/published');

// Questionnaire responses are independent of which names were offered.
const ruleFor = target => target === current ? 'cornerstones' : 'equal';
function analyze(runs, offered = current, target = current, rule = ruleFor(target)) {
    const systems = catalogue(target);
    assert(rule === 'equal' || (rule === 'cornerstones' && target === current),
        'Unknown scoring rule or missing cornerstones for this catalogue');
    const scoring = rule === 'equal' ? hamming : hamming.forQuiz(systems, require('../data/v2/cornerstones.json'));
    const menu = catalogue(offered).map(s=>s.id);
    const picks = [], scores = [], quizzes = [];
    for (const {replicate, answers, direct} of runs) {
        if (direct.status === 'valid') {
            assert.ok(menu.includes(direct.system), 'Unknown v2 selection');
            picks.push(direct.system);
        } else assert.ok(['missing', 'invalid'].includes(direct.status) && direct.system === null);
        let common = null;
        if (answers !== null) {
            const ranked = rule === 'equal' ? scoring.rank(answers, systems) : scoring.rank(answers);
            quizzes.push(answers);
            common = {
                leaders: ranked[0].matches.map(m => m.system.id),
                distances: Object.fromEntries(ranked.flatMap(g => g.matches.map(m => [m.system.id, g.distance]))),
            };
        }
        scores.push({replicate, common});
    }
    const valid = scores.map(r => r.common).filter(Boolean);
    const rows = valid.length ? systems.map(({id:system}) => {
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

function build(models, series, target = current, rule = ruleFor(target)) {
    const registry = modelRegistry(models);
    const results = series.map(input => {
        const {study, condition, version} = input;
        assert.ok(registry.has(version));
        const menu = catalogue(input.catalogue).map(s=>s.id);
        const {scores, ...summary} = analyze(input.runs, input.catalogue, target, rule);
        const prior = input.catalogue === target ? null : analyze(input.runs, input.catalogue, input.catalogue);
        if (prior) summary.original = prior.common;
        const runs = input.runs.map((run, i) => {
            assert.ok(date(run.evaluatedOn) && run.order);
            const order = presentation(run.order, menu, axes, options);
            return {...run, order, common:scores[i].common, ...(prior ? {original:prior.scores[i].common} : {})};
        });
        return {...input, key:[study,condition,version].join('/'), runs, summary};
    });
    const scale = rule === 'cornerstones'
        ? {scoring:'v2-cornerstones', maximum:72, unitsPerStep:3, originalScoring:'v2-hamming', originalMaximum:22}
        : {scoring:'v2-hamming'};
    return {schema:2, ...scale, commonCatalogue:target, models:[...registry.values()], series:results};
}

// The study digests cover the complete v2.0 files. Only these two reader-facing
// fields may differ on the site. Neither appears in the model requests.
function checkStudyCopy(questions, systems) {
    const quiz = rows => rows.map(d => ({
        ...d, options: d.options.map(({example, ...option}) => option),
    }));
    const catalog = rows => rows.map(({summary, ...system}) => system);
    assert.deepEqual(quiz(questions), quiz(require('../studies/v2/frozen/dimensions.json')),
        'Public questionnaire differs from the frozen study beyond examples');
    assert.deepEqual(catalog(systems), catalog(require('../studies/v2/frozen/systems.json')),
        'Public catalog differs from the frozen study beyond summaries');
}

function published(bundles = readBundles(folder), target = current, rule = ruleFor(target)) {
    for (const [pin, systemFile] of [
        [require('../studies/v2/original/inputs.json'), '../studies/v2/original/systems.json'],
        [require('../studies/v2/inputs.json'), '../studies/v2/frozen/systems.json']
    ]) {
        assert.equal(hash(fs.readFileSync(require.resolve('../studies/v2/frozen/dimensions.json'))), pin['data/v2/dimensions.json']);
        assert.equal(hash(fs.readFileSync(require.resolve(systemFile))), pin['data/v2/systems.json']);
    }
    checkStudyCopy(dimensions, catalogues[current]);
    if (rule === 'cornerstones') {
        assert.equal(hash(fs.readFileSync(require.resolve('../data/v2/cornerstones.json'))),
            require('../studies/v2/inputs.json')['data/v2/cornerstones.json']);
    }
    const {models, series} = validateBundles(bundles, true);
    const report = build([...models.values()], series, target, rule);
    // Only the name occupying the replaced slot may differ across study menus.
    // Preserve the unmodified presentation in every returned run.
    const orders = report.series.map(s => s.runs.map(({order}) => ({...order,
        direct:order.direct.map(id=>id==='zero-ontology'?'nahua-process-metaphysics':id)
    })));
    for (const schedule of orders.slice(1)) assert.deepEqual(schedule, orders[0], 'Unmatched v2 study schedule');
    return report;
}

function originalReport(target = original) {
    const studies = require('../studies/v2/original/studies.json');
    return published(readBundles(folder).filter(b=>studies.includes(b.study)), target, 'equal');
}

module.exports = {analyze, build, published, originalReport, folder, checkStudyCopy};
