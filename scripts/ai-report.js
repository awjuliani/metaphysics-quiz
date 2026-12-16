// Offline, versioned report shared by the archive and future finalized evaluations.
// Only normalized records belong here. Requests, retries and credentials stay upstream.
const Scoring = require('../js/distance-calc');
const Catalogue = require('../js/catalogue');
const dimensions = require('../data/dimensions.json');
const current = require('../data/systems.json');

const axes = dimensions.map(d => d.id);
const options = Object.fromEntries(dimensions.map(d => [d.id, d.options.map(o => o.value)]));
const common = 'v1-40';

function requireValue(ok, message) {
    if (!ok) throw new Error(message);
}

function id(value) {
    requireValue(typeof value === 'string' && /^[a-z0-9][a-z0-9.-]*$/.test(value), 'Invalid ID');
    return value;
}

function date(value) {
    if (value === null) return null;
    requireValue(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
        Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value), 'Invalid date');
    return value;
}

function permutation(values, allowed) {
    requireValue(Array.isArray(values) && values.length === allowed.length &&
        new Set(values).size === allowed.length && values.every(v => allowed.includes(v)), 'Invalid presentation order');
    return [...values];
}

function presentation(order, menu, keys = axes, choices = options) {
    if (order === null) return null;
    const dimensionOrder = permutation(order.dimensions, keys);
    return {
        dimensions: dimensionOrder,
        options: Object.fromEntries(dimensionOrder.map(k => [k, permutation(order.options[k], choices[k])])),
        direct: permutation(order.direct, menu),
    };
}

function score(answers, systems) {
    const ranked = Scoring.rank(answers, systems);
    return {
        leaders: ranked[0].matches.map(m => Catalogue.id(m.system.name)),
        distances: Object.fromEntries(ranked.flatMap(group =>
            group.matches.map(m => [Catalogue.id(m.system.name), m.distance]))),
    };
}

function normalizeRun(run, series, systems, menu) {
    const {replicate, answers, direct, evaluatedOn, order} = run;
    requireValue(Number.isSafeInteger(replicate) && replicate > 0, 'Invalid replicate');
    const valid = direct?.status === 'valid';
    requireValue(valid ? menu.includes(direct.system) :
        ['missing', 'invalid'].includes(direct?.status) && direct.system === null, 'Invalid direct choice');
    if (series.origin === 'recorded') {
        requireValue(order != null && evaluatedOn != null, 'Missing recorded presentation or date');
    } else {
        requireValue(answers !== null && order === null && evaluatedOn === null, 'Invalid archive provenance');
    }
    if (answers !== null) Scoring.validateProfile(answers);
    const result = {
        replicate, evaluatedOn: date(evaluatedOn), order: presentation(order, menu),
        answers: answers === null ? null : Object.fromEntries(axes.map(k => [k, answers[k]])),
        direct: {status: direct.status, system: direct.system},
        common: answers === null ? null : score(answers, current),
    };
    // A single score serves both views when the source already used the common catalogue.
    if (series.catalogue !== common) result.original = answers === null ? null : score(answers, systems);
    return result;
}

function original(run) {
    return Object.hasOwn(run, 'original') ? run.original : run.common;
}

function summarizeScores(scores, systems) {
    if (!scores.length) return null;
    const rows = systems.map(({name}) => {
        const system = Catalogue.id(name);
        const distances = scores.map(s => s.distances[system]);
        const first = scores.filter(s => s.leaders.includes(system));
        const {mean, deviation} = Scoring.summarize(distances.map(Scoring.similarity), scores.length);
        return {
            system, mean, deviation,
            distanceSum: distances.reduce((sum, d) => sum + d, 0),
            first: first.length, soleFirst: first.filter(s => s.leaders.length === 1).length,
            credit: first.reduce((sum, s) => sum + 1 / s.leaders.length, 0),
        };
    });
    rows.sort((a, b) => a.distanceSum - b.distanceSum || a.system.localeCompare(b.system, 'en'));
    return {
        meanLeaders: rows.filter(r => r.distanceSum === rows[0].distanceSum).map(r => r.system),
        tiedRuns: scores.filter(s => s.leaders.length > 1).length,
        systems: rows,
    };
}

function counts(values, allowed) {
    const result = Object.fromEntries(allowed.map(key => [key, 0]));
    for (const value of values) result[value]++;
    return result;
}

function summarize(runs, systems, menu) {
    const quizzes = runs.filter(r => r.answers !== null);
    const picks = runs.filter(r => r.direct.status === 'valid').map(r => r.direct.system);
    const summary = {
        replicates: runs.length, validQuizzes: quizzes.length,
        direct: {
            valid: picks.length,
            missing: runs.filter(r => r.direct.status === 'missing').length,
            invalid: runs.filter(r => r.direct.status === 'invalid').length,
            counts: counts(picks, menu),
        },
        profiles: new Set(quizzes.map(r => JSON.stringify(axes.map(k => r.answers[k])))).size,
        answers: Object.fromEntries(axes.map(k => [k, counts(quizzes.map(r => r.answers[k]), options[k])])),
        common: summarizeScores(quizzes.map(r => r.common), current),
    };
    if (systems !== current) summary.original = summarizeScores(quizzes.map(original), systems);
    return summary;
}

function modelRegistry(models) {
    const registry = new Map();
    const orders = new Set();
    for (const {version, family, model, label, releaseOrder, releasedOn} of models) {
        requireValue(typeof model === 'string' && /^[a-z0-9.-]+\/[a-z0-9.-]+$/i.test(model), 'Invalid model ID');
        requireValue(!registry.has(id(version)), 'Duplicate model version');
        requireValue(typeof label === 'string' && label.trim(), 'Missing model label');
        const key = id(family) + '/' + releaseOrder;
        requireValue(Number.isSafeInteger(releaseOrder) && releaseOrder > 0 && !orders.has(key),
            'Invalid or duplicate family release order');
        orders.add(key);
        registry.set(version, {version, family, model, label, releaseOrder, releasedOn: date(releasedOn)});
    }
    return registry;
}

function buildReport({models, series}, earlySystems) {
    Scoring.validateCatalogue(dimensions, current);
    requireValue(current.length === 40, 'Expected the v1 catalogue');
    if (earlySystems) {
        Scoring.validateCatalogue(dimensions, earlySystems);
        requireValue(earlySystems.length === 34, 'Expected the historical catalogue');
    }
    const registry = modelRegistry(models);
    const seen = new Set();
    const results = series.map(input => {
        const {study, condition, version, revision, protocol, questionnaire, catalogue, origin} = input;
        const key = [study, condition, version].map(id).join('/');
        requireValue(registry.has(version) && !seen.has(key), 'Unknown model or duplicate series');
        seen.add(key);
        requireValue(['recorded', 'reconstructed'].includes(origin), 'Invalid answer origin');
        requireValue(revision === null || (typeof revision === 'string' && revision.trim()), 'Invalid revision');
        if (origin === 'recorded') id(protocol);
        else requireValue(protocol === null && revision === null, 'Invalid archive provenance');
        requireValue(['v1-early', 'v1'].includes(questionnaire), 'Incompatible questionnaire');
        requireValue(['v1-34', common].includes(catalogue), 'Unknown catalogue');
        const systems = catalogue === common ? current : earlySystems;
        requireValue(systems, 'Missing historical catalogue');
        const menu = systems.map(s => Catalogue.id(s.name));
        requireValue(Array.isArray(input.runs) && input.runs.length > 0, 'Empty series');
        const runs = input.runs.map(run => normalizeRun(run, input, systems, menu))
            .sort((a, b) => a.replicate - b.replicate);
        requireValue(new Set(runs.map(r => r.replicate)).size === runs.length, 'Duplicate replicate');
        return {
            key, study, condition, version, revision, origin, protocol,
            questionnaire, catalogue, runs, summary: summarize(runs, systems, menu),
        };
    });
    const versions = [...registry.values()].sort((a, b) =>
        a.family.localeCompare(b.family, 'en') || a.releaseOrder - b.releaseOrder);
    return {schema: 1, scoring: 'v1', commonCatalogue: common, models: versions, series: results};
}

// Derive a new comparison from verified runs without changing their source
// menus, direct choices, quotations, or any earlier scores.
function rescore(report, systems, catalogue) {
    requireValue(report.commonCatalogue === common, 'Expected a v1 comparison');
    Scoring.validateCatalogue(dimensions, systems);
    requireValue(systems.length === current.length && systems.every((s,i) => s.name === current[i].name),
        'Catalogue identity changed');
    const series = report.series.map(s => {
        const runs = s.runs.map(run => ({
            ...run, original: original(run),
            ...(s.catalogue === common ? {} : {previous: run.common}),
            common: run.answers === null ? null : score(run.answers, systems),
        }));
        const summary = {
            ...s.summary, original: original(s.summary),
            ...(s.catalogue === common ? {} : {previous: s.summary.common}),
            common: summarizeScores(runs.map(r => r.common).filter(Boolean), systems),
        };
        return {...s, runs, summary};
    });
    return {...report, commonCatalogue: catalogue, rescoredFrom: common, series};
}

// One entry per version, with repeated studies and conditions kept distinct.
function history(report, family) {
    return report.models.filter(m => m.family === family).map(model => ({
        ...model, series: report.series.filter(s => s.version === model.version),
    })).filter(item => item.series.length);
}

function toCsv(report) {
    const columns = report.schema === 2 ? require('../data/v2/dimensions.json').map(d => d.id) : axes;
    const rows = [[
        'schema', 'scoring', 'common_catalogue', 'family', 'version', 'release_order', 'released_on',
        'study', 'condition', 'protocol', 'questionnaire', 'catalogue', 'origin', 'archived_on', 'replicate', 'evaluated_on',
        'direct_status', 'direct_system', ...columns, 'original_leaders', 'common_leaders', 'common_distance',
        ...(report.unitsPerStep ? ['common_maximum', 'units_per_step'] : []),
    ]];
    for (const s of report.series) {
        const m = report.models.find(model => model.version === s.version);
        for (const r of s.runs) rows.push([
            report.schema, report.scoring, report.commonCatalogue, m.family, m.version, m.releaseOrder, m.releasedOn,
            s.study, s.condition, s.protocol, s.questionnaire, s.catalogue, s.origin,
            report.sources?.[s.study]?.archivedOn, r.replicate, r.evaluatedOn,
            r.direct.status, r.direct.system, ...columns.map(k => r.answers?.[k]),
            original(r)?.leaders.join('|'), r.common?.leaders.join('|'), r.common?.distances[r.common.leaders[0]],
            ...(report.unitsPerStep ? [report.maximum, report.unitsPerStep] : []),
        ]);
    }
    // Limit CSV to validated IDs, dates, numbers and validated option labels. Free text stays out.
    return rows.map(row => row.map(v => '"' + String(v ?? '').replaceAll('"', '""') + '"').join(',')).join('\n') + '\n';
}

// Single-task controls are legitimate in a private experiment. Never count an
// omitted task as a failure, or include private explanations in a summary.
function analyzeCondition(runs) {
    const menu = current.map(s => Catalogue.id(s.name));
    const quizzes = Object.hasOwn(runs[0], 'answers');
    const picks = Object.hasOwn(runs[0], 'direct');
    const scored = runs.map(r => {
        const answers = r.answers ?? null;
        if (answers !== null) Scoring.validateProfile(answers);
        const direct = r.direct ?? {status: 'missing', system: null};
        requireValue(direct.status === 'valid' ? menu.includes(direct.system) :
            ['missing', 'invalid'].includes(direct.status) && direct.system === null, 'Invalid direct choice');
        return {answers, direct, common: answers === null ? null : score(answers, current)};
    });
    const {validQuizzes, profiles, answers, common, direct} = summarize(scored, current, menu);
    return {
        replicates: runs.length,
        ...(quizzes && {validQuizzes, profiles, answers, common,
            scores: runs.map((r, i) => ({replicate: r.replicate, common: scored[i].common}))}),
        ...(picks && {direct}),
    };
}

module.exports = {modelRegistry, presentation, date, counts, buildReport, history, original, toCsv, analyzeCondition, rescore};
