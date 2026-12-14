const {test} = require('node:test');
const assert = require('node:assert/strict');
const {publicReport} = require('../scripts/ai-publication');
const {profileSimilarity} = require('../js/ai-data');
const scoring = require('../js/distance-calc');
const dimensions = require('../data/dimensions.json');
const {original, revised} = require('./roster');
const report = publicReport();

function entry(s) {
    return {
        total: s.summary.validQuizzes,
        answers: dimensions.map(dim => ({
            dim, values: dim.options.map(o => o.value), counts: s.summary.answers[dim.id],
        })),
        profiles: s.runs.filter(r => r.answers).map(r => r.answers),
    };
}

test('every matrix value equals the mean across all eligible pairs of complete runs', () => {
    const entries = report.series.map(entry);
    for (const a of entries) {
        for (const b of entries) {
            let sum = 0, pairs = 0;
            a.profiles.forEach((x, i) => b.profiles.forEach((y, j) => {
                if (a === b && i >= j) return;
                sum += scoring.compare(x, y).percentage;
                pairs++;
            }));
            const result = profileSimilarity(a, b, scoring);
            assert.equal(result.pairs, pairs);
            assert.ok(Math.abs(result.similarity - sum / pairs) < 1e-10);
        }
    }
});

test('one run cannot measure consistency and a missing profile has no similarity', () => {
    const full = entry(report.series[0]);
    const single = {
        total: 1,
        answers: full.answers.map(({dim, values}) => ({
            dim, values, counts: Object.fromEntries(values.map(v => [v, Number(v === full.profiles[0][dim.id])])),
        })),
    };
    const empty = {total:0};
    for (const [a,b] of [[single,single], [empty,empty], [full,empty], [empty,single]]) {
        assert.equal(profileSimilarity(a,b,scoring), null);
    }
    assert.equal(profileSimilarity(single,full,scoring).pairs, full.total);
    assert.equal(profileSimilarity(single,{...single},scoring).similarity, 100);
});

test('every revised evaluation shares the same 20 presentations and excludes private studies', () => {
    const studies = report.series.filter(s => s.condition === 'revised');
    const gpt = studies.filter(s => s.version.startsWith('gpt-'));
    assert.deepEqual(gpt.map(s => s.version), revised.histories.gpt.map(v => 'gpt-' + v));
    assert.equal(report.series.filter(s => s.version === 'gpt-5.1').length, 2);
    for (const series of studies) {
        assert.equal(series.protocol,'revised-1');
        assert.equal(series.runs.length,20);
        assert.deepEqual(series.runs.map(r => r.order), gpt[0].runs.map(r => r.order));
        assert.ok(series.runs.every(r => r.exampleSystem === null));
    }
    for (const series of gpt) {
        assert.equal(series.summary.direct.valid,20);
        assert.equal(series.summary.validQuizzes,20);
        assert.ok(series.runs.every(r => r.direct.explanation));
    }
});

test('family representatives use release order, include singletons and break repeats by date', () => {
    const {representatives} = require('../js/ai-data');
    const items = report.series.filter(s => s.condition === 'revised').map(series => ({
        series, model: report.models.find(m => m.version === series.version)
    }));
    const latest = representatives(items.reverse());
    assert.deepEqual(latest.map(e => e.model.version).sort(), revised.representatives.map(([id]) => id).sort());
    const repeat = structuredClone(items[0]);
    repeat.series.runs[0].evaluatedOn = '2030-01-01';
    assert.equal(representatives([repeat,items[0]])[0],repeat);
});

test('published summaries reconcile every answer, score, tie and direct count with individual runs', () => {
    for (const [condition, expected] of [['historical', original], ['revised', revised]]) {
        const group = report.series.filter(s => s.condition === condition);
        const runs = group.flatMap(s => s.runs);
        assert.equal(group.length, expected.models);
        assert.equal(runs.length, expected.runs);
        assert.equal(runs.filter(r => r.direct.status === 'valid').length, expected.picks);
        assert.equal(runs.filter(r => r.direct.explanation).length, expected.quotes);
    }
    for (const {key, runs, summary} of report.series) {
        const quizzes = runs.filter(r => r.answers);
        const picks = runs.filter(r => r.direct.status === 'valid');
        assert.equal(summary.validQuizzes, quizzes.length, key);
        assert.equal(summary.direct.valid, picks.length, key);
        for (const dim of dimensions) {
            for (const {value} of dim.options) {
                assert.equal(summary.answers[dim.id][value],
                    quizzes.filter(r => r.answers[dim.id] === value).length, key + ' ' + value);
            }
        }
        const menu = Object.keys((quizzes[0].original || quizzes[0].common).distances);
        assert.deepEqual(summary.direct.counts, Object.fromEntries(menu.map(system =>
            [system, picks.filter(r => r.direct.system === system).length])), key);
        for (const mode of quizzes[0].original ? ['common', 'original'] : ['common']) {
            const rows = summary[mode].systems;
            assert.deepEqual(rows.map(r => r.system).sort(), Object.keys(quizzes[0][mode].distances).sort());
            for (const row of rows) {
                const label = [key, mode, row.system].join(' ');
                const values = quizzes.map(r => 100 - r[mode].distances[row.system] * 6.25);
                const mean = values.reduce((a,b) => a+b) / values.length;
                const variance = values.reduce((sum,x) => sum + (x - mean) ** 2, 0) / values.length;
                assert.ok(Math.abs(row.mean - mean) < 1e-10, label);
                assert.ok(Math.abs(row.deviation - Math.sqrt(variance)) < 1e-10, label);
                assert.equal(row.first, quizzes.filter(r => r[mode].leaders.includes(row.system)).length, label);
            }
        }
    }
});
