// Reconstruct the frozen public archive offline. Never read the API key or write into data/.
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Catalogue = require('../js/catalogue');
const Scoring = require('../js/distance-calc');
const baseline = require('../docs/review-2026/v1-baseline.json');
const {buildReport, original, toCsv} = require('./ai-report');

const root = path.resolve(__dirname, '..');
const sources = {
    'archive-34': {
        revision: baseline.archive_revision, archivedOn: '2025-12-09',
        questionnaire: 'v1-early', catalogue: 'v1-34',
    },
    'archive-40': {
        revision: baseline.revision, archivedOn: '2026-02-05',
        questionnaire: 'v1', catalogue: 'v1-40',
    },
};

// Family membership and chronology are editorial metadata, never parsed from a model name.
const versions = [
    ['deepseek/deepseek-chat-v3.1', 'deepseek-chat-v3.1', 'deepseek-chat', 'DeepSeek Chat V3.1', 1],
    ['x-ai/grok-4.1-fast', 'grok-4.1-fast', 'grok-fast', 'Grok 4.1 Fast', 1],
    ['qwen/qwen3-max', 'qwen3-max', 'qwen-max', 'Qwen3 Max', 1],
    ['mistralai/mistral-large-2512', 'mistral-large-2512', 'mistral-large', 'Mistral Large 2512', 1],
    ['anthropic/claude-opus-4.5', 'claude-opus-4.5', 'claude-opus', 'Claude Opus 4.5', 1],
    ['openai/gpt-5.1', 'gpt-5.1', 'gpt', 'GPT-5.1', 1],
    ['google/gemini-3-pro-preview', 'gemini-3-pro-preview', 'gemini-pro', 'Gemini 3 Pro Preview', 1],
    ['anthropic/claude-opus-4.6', 'claude-opus-4.6', 'claude-opus', 'Claude Opus 4.6', 2],
].map(([model, version, family, label, releaseOrder]) =>
    ({model, version, family, label, releaseOrder, releasedOn: null}));

function readArchive() {
    for (const file of ['data/batch_results.json', 'data/dimensions.json', 'data/systems.json']) {
        const bytes = fs.readFileSync(path.join(root, file));
        assert.equal(createHash('sha256').update(bytes).digest('hex'), baseline.sha256[file], file + ' changed');
    }
    const archive = require('../data/batch_results.json');
    const earlySystems = JSON.parse(execFileSync('git',
        ['show', baseline.archive_revision + ':data/systems.json'], {cwd: root}));
    const recovered = JSON.parse(execFileSync(process.execPath,
        ['scripts/run-python.js', 'docs/review-2026/audit.py', '--runs'], {cwd: root}));
    assert.equal(archive.length, versions.length);
    assert.equal(recovered.length, 160);
    const series = versions.map(({model, version}) => {
        const rows = recovered.filter(row => row.model === model);
        assert.equal(rows.length, 20, model);
        const study = Object.keys(sources).find(key => sources[key].revision === rows[0].reference_commit);
        const source = sources[study];
        assert.ok(source, 'Unrecognized archive snapshot');
        const runs = rows.map(row => {
            assert.equal(row.reference_commit, source.revision);
            return {
                replicate: row.run, evaluatedOn: null, order: null, answers: row.inferred_answers,
                direct: row.stated === null ? {status: 'missing', system: null} :
                    {status: 'valid', system: Catalogue.id(row.stated)},
            };
        });
        return {
            study, condition: 'historical', version, revision: null, protocol: null,
            origin: 'reconstructed', questionnaire: source.questionnaire, catalogue: source.catalogue, runs,
        };
    });
    return {input: {models: versions, series}, earlySystems, archive, recovered};
}

function verifyArchive(report, archive, recovered) {
    let checked = 0;
    let changed = 0;
    let tied = 0;
    let valid = 0;
    for (const series of report.series) {
        if (series.origin !== 'reconstructed') continue;
        const {model} = report.models.find(m => m.version === series.version);
        const batch = archive.find(b => b.model === model);
        const rows = recovered.filter(row => row.model === model);
        valid += series.summary.direct.valid;
        for (const run of series.runs) {
            const i = run.replicate - 1;
            const row = rows[i];
            const detail = batch.run_details[i];
            const source = original(run);
            assert.equal(detail.run, run.replicate);
            assert.equal(detail.stated_commitment, row.stated);
            // Carry over only the explanations that already belong to the frozen public file.
            run.direct.explanation = detail.stated_explanation;
            assert.deepEqual(source.leaders.map(Catalogue.resolve).sort(), row.original_joint_leaders);
            assert.deepEqual(run.common.leaders.map(Catalogue.resolve).sort(), row.leaders_40);
            assert.equal(run.common.distances[run.common.leaders[0]], row.distance_40);
            if (source.leaders.length > 1) tied++;
            if (row.original_joint_leaders.join('|') !== row.leaders_40.join('|')) changed++;
            for (const [system, distance] of Object.entries(source.distances)) {
                const stored = batch.per_system_runs[Catalogue.resolve(system)][i];
                // The archived percentages used Python rounding. Each identifies a unique v1 distance.
                assert.equal(Scoring.similarity(distance), Scoring.summarize([stored], 1).mean);
                checked++;
            }
        }
    }
    const totals = {runs: recovered.length, valid, tied, changed, checked};
    assert.deepEqual(totals, {runs: 160, valid: 155, tied: 43, changed: 13, checked: 5560});
    return totals;
}

function archiveReport({models = [], series = []} = {}) {
    const {input, earlySystems, archive, recovered} = readArchive();
    for (const entry of series) {
        assert.equal(entry.origin, 'recorded');
        assert.ok(!Object.hasOwn(sources, entry.study), 'Reserved archive study ID');
    }
    const report = buildReport({
        models: [...input.models, ...models],
        series: [...input.series, ...series],
    }, earlySystems);
    report.sources = sources;
    report.archiveVerification = verifyArchive(report, archive, recovered);
    return report;
}

function archiveFiles(report = archiveReport()) {
    return {
        'data/ai-v1.json': JSON.stringify(report) + '\n',
        'data/ai-v1.csv': toCsv(report),
    };
}

if (require.main === module) {
    const report = archiveReport();
    const files = archiveFiles(report);
    const directory = path.join(root, 'release-artifacts/ai-v1');
    fs.mkdirSync(directory, {recursive: true});
    fs.writeFileSync(path.join(directory, 'report.json'), files['data/ai-v1.json']);
    fs.writeFileSync(path.join(directory, 'runs.csv'), files['data/ai-v1.csv']);
    console.log('Verified archive:', report.archiveVerification);
    console.log('Wrote report.json and runs.csv under', directory);
}

module.exports = {archiveReport, archiveFiles};
