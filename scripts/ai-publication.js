// The public builder can only see selected, digest-pinned files. No journal access.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {archiveReport, archiveFiles, versions: historical} = require('./ai-archive');
const {id, current} = require('../js/catalogue');
const {catalogue} = require('./catalogue-v1.9');
const {rescore} = require('./ai-report');
const {protocolOf} = require('../js/ai-data');
const systems = require('../data/systems.json');
const menu = new Set(systems.map(s => id(s.name)));

const directory = path.join(__dirname, '../studies/published');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const validId = value => typeof value === 'string' && /^[a-z0-9][a-z0-9.-]*$/.test(value);

function fields(object, names) {
    assert.deepEqual(Object.keys(object).sort(), names.split(' ').sort(), 'Unexpected publication fields');
}

function readBundles(folder = directory) {
    const entries = JSON.parse(fs.readFileSync(path.join(folder, 'manifest.json')));
    return entries.map(({study, sha256}) => {
        assert.ok(validId(study), 'Invalid published study ID');
        const file = path.join(folder, study + '.json');
        assert.ok(fs.lstatSync(file).isFile(), 'Expected a regular publication file');
        const bytes = fs.readFileSync(file);
        assert.equal(hash(bytes), sha256, 'Study differs from its reviewed digest');
        const bundle = JSON.parse(bytes);
        assert.equal(bundle.study, study);
        return bundle;
    });
}

function validateSeries(s, bundle, v2) {
    fields(s, 'study condition version revision protocol questionnaire catalogue origin runs collection');
    assert.equal(s.study, bundle.study);
    assert.equal(s.condition, bundle.condition);
    assert.equal(s.protocol, v2 ? 'revised-2' : s.condition + '-1');
    assert.equal(s.questionnaire, v2 ? 'v2' : 'v1');
    if (v2) assert.ok(['v2-44','v2-44-nahua'].includes(s.catalogue));
    else assert.equal(s.catalogue, 'v1-40');
    assert.equal(s.origin, 'recorded');
    const method = s.collection;
    const promptOnly = v2 && method.responseFormat === 'prompt-only';
    fields(method, 'provider maxTokens maxAttempts sampling' + (promptOnly ? ' responseFormat' : ''));
    assert.equal(method.sampling, 'provider-default');
    assert.ok(typeof method.provider === 'string' && /^[a-zA-Z0-9./_-]+$/.test(method.provider));
    assert.ok(Number.isInteger(method.maxTokens) && method.maxTokens > 0 && method.maxTokens <= 65536);
    assert.ok(Number.isInteger(method.maxAttempts) && method.maxAttempts > 0 && method.maxAttempts <= 5);
    assert.equal(s.runs.length, bundle.replicates);
    s.runs.forEach((r, i) => {
        fields(r, 'replicate evaluatedOn answers direct order exampleSystem');
        fields(r.order, 'dimensions options direct');
        assert.deepEqual(Object.keys(r.order.options).sort(), [...r.order.dimensions].sort());
        assert.equal(r.replicate, i + 1);
        if (s.condition === 'revised') assert.equal(r.exampleSystem, null);
        else assert.ok(menu.has(r.exampleSystem));
        if (s.condition === 'reference') assert.equal(r.exampleSystem, 'platonism');
        const quoted = Object.hasOwn(r.direct, 'explanation');
        fields(r.direct, quoted ? 'status system explanation' : 'status system');
        if (quoted) {
            assert.equal(r.direct.status, 'valid');
            assert.ok(typeof r.direct.explanation === 'string' && r.direct.explanation.trim());
        }
    });
}

function validateBundles(bundles, v2 = false) {
    const models = new Map();
    const series = [];
    const studies = new Set();
    for (const bundle of bundles) {
        fields(bundle, 'schema study mode condition models series replicates');
        assert.equal(bundle.schema, v2 ? 2 : 1);
        if (v2) {
            assert.equal(bundle.condition, 'revised');
            assert.equal(bundle.replicates, 20);
        }
        assert.equal(bundle.mode, 'live', 'Cannot publish a simulation');
        assert.ok(['reference', 'randomized', 'revised'].includes(bundle.condition), 'Experimental condition');
        assert.ok(validId(bundle.study) && bundle.study !== 'manifest' && !studies.has(bundle.study), 'Duplicate or invalid study ID');
        studies.add(bundle.study);
        assert.ok(Number.isSafeInteger(bundle.replicates) && bundle.replicates > 0);
        assert.ok(bundle.series.length && bundle.series.length === bundle.models.length);
        const versions = new Set();
        for (const model of bundle.models) {
            fields(model, 'version family model label releaseOrder releasedOn');
            assert.ok(!versions.has(model.version) && !model.model.startsWith('example/'));
            versions.add(model.version);
            if (models.has(model.version)) assert.deepEqual(model, models.get(model.version));
            models.set(model.version, model);
        }
        for (const s of bundle.series) {
            validateSeries(s, bundle, v2);
            assert.ok(versions.delete(s.version), 'Unexpected model version');
            if (s.revision !== null) assert.equal(s.revision, models.get(s.version).model);
            series.push(s);
        }
    }
    return {models, series};
}

function publicReport(bundles = readBundles()) {
    if (!bundles.length) return archiveReport();
    const {models, series} = validateBundles(bundles);
    // An archived version may be evaluated again, but its identity cannot change.
    for (const model of historical) {
        if (models.has(model.version)) assert.deepEqual(models.get(model.version), model);
        models.delete(model.version);
    }
    const report = archiveReport({models: [...models.values()], series});
    const byKey = new Map(series.map(s => [[s.study, s.condition, s.version].join('/'), s]));
    for (const s of report.series) {
        if (s.origin !== 'recorded') continue;
        const approved = byKey.get(s.key);
        s.collection = approved.collection;
        for (const r of s.runs) {
            const source = approved.runs[r.replicate - 1];
            r.exampleSystem = source.exampleSystem;
            if (source.direct.explanation) r.direct.explanation = source.direct.explanation;
        }
    }
    return report;
}

function exportsFor(report, prefix) {
    const files = archiveFiles(report, prefix);
    for (const protocol of ['revised', 'original']) {
        const series = report.series.filter(s => protocolOf(s) === protocol);
        const versions = new Set(series.map(s => s.version));
        const subset = {...report, series, models: report.models.filter(m => versions.has(m.version))};
        if (protocol === 'revised') {
            delete subset.sources;
            delete subset.archiveVerification;
        }
        Object.assign(files, archiveFiles(subset, prefix + '-' + protocol));
    }
    return files;
}

function currentReport(report = publicReport()) {
    return rescore(report, catalogue(), current.catalogue);
}

function publicFiles(report = publicReport()) {
    // The six earlier files must remain byte-identical for downloads and cached clients.
    return {...exportsFor(report, 'ai-v1'), ...exportsFor(currentReport(report), 'ai-v1.9')};
}

if (require.main === module) {
    const report = publicReport();
    const files = publicFiles(report);
    const out = path.join(__dirname, '../release-artifacts/ai-v1');
    fs.mkdirSync(out, {recursive: true});
    fs.writeFileSync(path.join(out, 'report.json'), files['data/ai-v1.json']);
    fs.writeFileSync(path.join(out, 'runs.csv'), files['data/ai-v1.csv']);
    for (const [file, bytes] of Object.entries(files)) {
        fs.writeFileSync(path.join(out, path.basename(file)), bytes);
    }
    console.log('Verified archive:', report.archiveVerification);
    console.log('Wrote report.json and runs.csv under', out);
}

module.exports = {validateBundles, readBundles, publicReport, currentReport, publicFiles, hash};
