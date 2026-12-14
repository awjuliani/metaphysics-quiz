const {test} = require('node:test');
const assert = require('node:assert/strict');
const {publicReport} = require('../scripts/ai-publication');
const {profileSimilarity} = require('../js/ai-data');
const scoring = require('../js/distance-calc');
const dimensions = require('../data/dimensions.json');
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

test('revised GPT history has matched presentations and excludes the private replication', () => {
    const gpt = report.series.filter(s => s.version.startsWith('gpt-') && s.origin === 'recorded');
    assert.deepEqual(gpt.map(s => s.version), ['gpt-5.1','gpt-5.2','gpt-5.4','gpt-5.5']);
    assert.equal(report.series.filter(s => s.version === 'gpt-5.1').length, 2);
    for (const series of gpt) {
        assert.equal(series.protocol,'revised-1');
        assert.equal(series.runs.length,20);
        assert.equal(series.summary.direct.valid,20);
        assert.equal(series.summary.validQuizzes,20);
        assert.deepEqual(series.runs.map(r => r.order), gpt[0].runs.map(r => r.order));
        assert.ok(series.runs.every(r => r.direct.explanation && r.exampleSystem === null));
    }
});

test('family representatives use release order, include singletons and break repeats by date', () => {
    const {representatives} = require('../js/ai-data');
    const items = report.series.filter(s => s.condition === 'revised').map(series => ({
        series, model: report.models.find(m => m.version === series.version)
    }));
    const latest = representatives(items.reverse());
    assert.deepEqual(latest.map(e => e.model.version).sort(), [
        'claude-opus-4.8','deepseek-chat-v3.1','gemini-3.1-pro-preview','gpt-5.5','grok-4.20',
        'mistral-large-2512','qwen3.7-max',
    ]);
    const repeat = structuredClone(items[0]);
    repeat.series.runs[0].evaluatedOn = '2030-01-01';
    assert.equal(representatives([repeat,items[0]])[0],repeat);
});
