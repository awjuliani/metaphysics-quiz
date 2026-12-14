const {test} = require('node:test');
const assert = require('node:assert/strict');
const {archiveReport} = require('../scripts/ai-archive');
const {buildReport, original, history, toCsv} = require('../scripts/ai-report');
const dimensions = require('../data/dimensions.json');
const systems = require('../data/systems.json');
const {id} = require('../js/catalogue');

const archive = archiveReport();
const opus = history(archive, 'claude-opus');
const latest = opus[1].series[0];

// A mock final export from a collector. The private fields deliberately exercise the allowlist.
function simulation() {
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
    return {models: [opus[1]], series: [series]};
}

test('the archive reconciles both catalogues and all independent denominators', () => {
    assert.deepEqual(archive.archiveVerification, {runs: 160, valid: 155, tied: 43, changed: 13, checked: 5560});
    assert.deepEqual(archive.series.map(s => s.summary.direct.valid), [17, 18, 20, 20, 20, 20, 20, 20]);
    for (const s of archive.series) {
        const {summary} = s;
        const size = s.catalogue === 'v1-34' ? 34 : 40;
        assert.equal(summary.validQuizzes, 20);
        assert.equal(summary.direct.valid + summary.direct.missing, 20);
        assert.equal(Object.keys(summary.direct.counts).length, size);
        assert.equal(s.protocol, null);
        for (const run of s.runs) {
            assert.equal(run.order, null);
            assert.equal(run.evaluatedOn, null);
            assert.equal(Object.keys(original(run).distances).length, size);
            assert.equal(Object.keys(run.common.distances).length, 40);
            assert.equal(run.direct.status === 'valid', Boolean(run.direct.explanation));
        }
        for (const counts of Object.values(summary.answers)) {
            assert.equal(Object.values(counts).length, 4);
            assert.equal(Object.values(counts).reduce((a,b) => a+b), 20);
        }
        for (const view of [original(summary), summary.common]) {
            assert.ok(Math.abs(view.systems.reduce((a,b) => a+b.credit, 0) - 20) < 1e-10);
            assert.equal(view.systems.reduce((a,b) => a+b.soleFirst, 0), 20 - view.tiedRuns);
        }
    }
    assert.equal(archive.series.filter(s => s.summary.original).length, 7);
    assert.equal(archive.series[0].summary.direct.counts['sartrean-existentialism'], undefined);
});

test('exact mean ties, dispersion and first-place appearances are independent', () => {
    const qwen = archive.series.find(s => s.version === 'qwen3-max').summary.common;
    assert.deepEqual(qwen.meanLeaders, ['holographic-monism', 'transcendental-empiricism']);
    assert.equal(qwen.systems[0].mean, 76.5625);
    const {common} = latest.summary;
    const best = common.systems[0];
    assert.equal(best.system, 'transcendental-empiricism');
    assert.equal(best.mean, 76.25);
    assert.ok(Math.abs(best.deviation - 6.4347688381) < 1e-9);
    assert.equal(best.first, 1);
    assert.equal(common.systems.find(r => r.system === 'evolutionary-theism').first, 7);
});

test('family history preserves version order, dates and breaks in collection methods', () => {
    assert.deepEqual(opus.map(m => m.version), ['claude-opus-4.5', 'claude-opus-4.6']);
    assert.deepEqual(opus.map(m => m.releasedOn), [null, null]);
    assert.deepEqual(opus.map(m => m.series[0].questionnaire), ['v1-early', 'v1']);
    assert.deepEqual(opus.map(m => m.series[0].catalogue), ['v1-34', 'v1-40']);
    assert.deepEqual(opus.map(m => m.series[0].summary.answers.divinity.Panentheism), [20, 11]);
    assert.deepEqual(opus.map(m => m.series[0].summary.direct.counts['process-philosophy']), [20, 20]);
    assert.equal(archive.sources[latest.study].archivedOn, '2026-02-05');
    assert.equal(history(archive, 'gpt').length, 1);
});

test('the same recorded and reconstructed answers give identical scores, ties and summaries', () => {
    const input = simulation();
    input.series[0].runs.reverse();
    const report = buildReport(input);
    const [s] = report.series;
    assert.equal(s.origin, 'recorded');
    assert.equal(latest.origin, 'reconstructed');
    assert.deepEqual(s.runs.map(r => r.common), latest.runs.map(r => r.common));
    assert.deepEqual(s.summary, latest.summary);
    assert.deepEqual(s.runs[0].order, input.series[0].runs[0].order);
    assert.ok(!JSON.stringify(report).includes('PRIVATE'));
    assert.ok(!toCsv(report).includes('PRIVATE'));
});

test('a third version and repeat studies appear without pooling results or relying on date sorting', () => {
    const input = simulation();
    const [base] = input.series;
    input.models = [{...opus[1], version: 'mock-third', model: 'test/third', releaseOrder: 3,
        label: 'Test version', releasedOn: '2026-12-12'}];
    input.series.push({...base, version: 'mock-third'}, {...base, study: 'repeat'},
        {...base, condition: 'alternate', protocol: 'alternate-1'});
    const combined = archiveReport(input);
    assert.deepEqual(combined.archiveVerification, archive.archiveVerification);
    assert.deepEqual(combined.series.slice(0, 8), archive.series);
    assert.equal(toCsv(combined).trimEnd().split('\n').length, 241);
    const timeline = history(combined, 'claude-opus');
    assert.deepEqual(timeline.map(v => v.series.length), [1, 4, 1]);
    assert.equal(timeline[0].version, 'claude-opus-4.5');
    assert.equal(timeline[2].version, 'mock-third');
    assert.equal(timeline[2].releasedOn, '2026-12-12');
    assert.equal(timeline[2].series[0].runs[0].direct.explanation, undefined);
    assert.ok(timeline[1].series.every(s => s.summary.validQuizzes === 20));
    assert.ok(!JSON.stringify(archive).includes('mock-third'));
});

test('missing quiz and direct responses do not invalidate the other request', () => {
    const input = simulation();
    const s = input.series[0];
    s.runs = s.runs.slice(0, 3);
    s.runs[0].answers = null;
    s.runs[1].direct = {status: 'invalid', system: null};
    s.runs[2].direct = {status: 'missing', system: null};
    const {summary} = buildReport(input).series[0];
    assert.equal(summary.validQuizzes, 2);
    assert.equal(summary.direct.valid, 1);
    assert.equal(summary.direct.invalid, 1);
    assert.equal(summary.direct.missing, 1);
    assert.equal(summary.direct.counts['process-philosophy'], 1);
    s.runs.length = 1;
    const failure = buildReport(input);
    assert.equal(failure.series[0].summary.common, null);
    assert.equal(failure.series[0].summary.direct.valid, 1);
    assert.ok(!toCsv(failure).includes('undefined'));
});

test('invalid or duplicated records fail before publication', () => {
    for (const [mutate, message] of [
        [s => s.runs.push(s.runs[0]), /Duplicate replicate/],
        [s => {s.runs[0].answers = {};}, /profile/],
        [s => {s.runs[0].answers.divinity = 'invalid';}, /option/],
        [s => {s.runs[0].direct.system = 'unknown';}, /direct/],
        [s => {s.runs[0].order.direct.pop();}, /order/],
        [s => {s.runs[0].order.options.divinity.fill('Naturalist');}, /order/],
        [s => {s.runs[0].evaluatedOn = '2026-02-30';}, /date/],
        [s => {s.questionnaire = 'v2';}, /questionnaire/],
        [s => {s.catalogue = 'v2';}, /catalogue/],
    ]) {
        const input = simulation();
        mutate(input.series[0]);
        assert.throws(() => buildReport(input), message);
    }
    const input = simulation();
    input.series.push(input.series[0]);
    assert.throws(() => buildReport(input), /duplicate series/);
});

test('CSV has one row per replicate with separate results and no unreviewed text', () => {
    const csv = toCsv(archive);
    const [header,...rows] = csv.trimEnd().split('\n');
    assert.equal(rows.length, 160);
    assert.match(header, /"original_leaders","common_leaders","common_distance"/);
    assert.equal(rows.filter(row => row.includes('"missing",""')).length, 5);
    assert.ok(rows.every(row => row.includes('"reconstructed"')));
    assert.ok(rows.every(row => row.split(',').length === header.split(',').length));
    assert.ok(!csv.includes(latest.runs[0].direct.explanation));
});
