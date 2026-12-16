// Private offline analysis. Only prepare() may construct a publication candidate.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {analyzeCondition} = require('./ai-report');
const second = require('./ai-v2');
const {archiveFiles} = require('./ai-archive');
const {hash, publicReport, readBundles} = require('./ai-publication');

const pretty = data => JSON.stringify(data, null, 2) + '\n';
const quoteKey = r => [r.version, r.condition, r.replicate].join('/');

function direct(run) {
    if (run.direct) return {status: 'valid', system: run.direct.system};
    const {status} = run.steps.find(s => s.task === 'direct');
    return {status: ['invalid', 'incomplete'].includes(status) ? 'invalid' : 'missing', system: null};
}

function review(snapshot, registry) {
    const analysis = [];
    const v2 = snapshot.questionnaire === 'v2';
    if (!v2) assert.equal(snapshot.catalogue, 'v1-40');
    const analyze = v2 ? runs => second.analyze(runs, snapshot.catalogue) : analyzeCondition;
    const blockers = [];
    if (v2 && (snapshot.replicates !== 20 || snapshot.base !== 'revised')) blockers.push('Nonstandard v2 sample');
    if (snapshot.study.toLowerCase() === 'manifest') blockers.push('Reserved publication filename');
    if (snapshot.mode !== 'live') blockers.push('Simulation');
    if (Object.keys(snapshot.experiments).length || Object.keys(snapshot.conditions).length !== 1 ||
        !['reference', 'randomized', 'revised'].includes(snapshot.base)) blockers.push('Experimental study');
    if (snapshot.completed !== snapshot.planned) blockers.push('Unfinished requests');
    const models = snapshot.models.map(({version, model}) => {
        const known = registry.find(m => m.version === version);
        if (known && known.model !== model) blockers.push('Conflicting model ID for ' + version);
        if (model.toLowerCase().startsWith('example/')) blockers.push('Placeholder model');
        for (const condition of Object.keys(snapshot.conditions)) {
            const runs = snapshot.runs.filter(r => r.version === version && r.condition === condition);
            assert.equal(runs.length, snapshot.replicates);
            const inputs = runs.map(r => Object.hasOwn(r, 'direct') ? {...r, direct: direct(r)} : r);
            analysis.push({version, condition, ...analyze(inputs)});
        }
        return known ?? {version, model, family: '', label: '', releaseOrder: null, releasedOn: null};
    });
    const quotes = {};
    for (const r of snapshot.runs) {
        if (r.direct) quotes[quoteKey(r)] = {
            system: r.direct.system, explanation: r.direct.explanation, decision: 'pending',
        };
    }
    const reviewHash = hash(JSON.stringify({schema: 1, snapshot, analysis, models, quotes}));
    const decisions = {reviewHash, approved: false, models, quotes};
    return {reviewHash, blockers, analysis, snapshot, decisions};
}

function prepare(reviewed, decisions, existing) {
    const {blockers, decisions: template, snapshot} = reviewed;
    assert.ok(!blockers.length, 'Private study only: ' + blockers.join(', '));
    assert.equal(decisions.reviewHash, reviewed.reviewHash, 'Stale review. Recheck the journal and quotes.');
    assert.equal(decisions.approved, true, 'Study approval required');
    assert.equal(decisions.models.length, template.models.length);
    for (const [i, expected] of template.models.entries()) {
        const model = decisions.models[i];
        assert.equal(model.version, expected.version);
        assert.equal(model.model, expected.model);
        if (expected.label) assert.deepEqual(model, expected, 'Existing model metadata changed');
    }
    assert.deepEqual(Object.keys(decisions.quotes).sort(), Object.keys(template.quotes).sort(),
        'Expected one quote decision per valid pick');
    const {study, base: condition, replicates, policy, questionnaire, catalogue} = snapshot;
    const series = snapshot.models.map(({version, revision}) => {
        const runs = snapshot.runs.filter(r => r.version === version).map(r => {
            assert.equal(r.condition, condition);
            assert.deepEqual(r.steps.map(s => s.task), ['direct', 'quiz']);
            const dates = r.steps.map(s => new Date(s.ended).toISOString().slice(0, 10)).sort();
            const pick = direct(r);
            if (r.direct) {
                const {decision, ...quote} = decisions.quotes[quoteKey(r)];
                assert.deepEqual(quote, r.direct, 'Quotation or attribution changed');
                assert.ok(['include', 'withhold'].includes(decision), 'Pending quote ' + quoteKey(r));
                if (decision === 'include') pick.explanation = r.direct.explanation;
            }
            return {replicate: r.replicate, evaluatedOn: dates.at(-1), order: r.order,
                answers: r.answers, direct: pick, exampleSystem: r.exampleSystem};
        });
        const collection = {provider: policy.routes[version].provider, maxTokens: policy.maxTokens,
            maxAttempts: policy.maxAttempts, sampling: 'provider-default'};
        if (policy.routes[version].responseFormat === 'prompt-only') collection.responseFormat = 'prompt-only';
        return {study, condition, version, revision, protocol: snapshot.conditions[condition].protocol,
            questionnaire, catalogue, origin: 'recorded', collection, runs};
    });
    const v2 = questionnaire === 'v2';
    const bundle = {schema: v2 ? 2 : 1, mode: snapshot.mode, study, condition, replicates, models: decisions.models, series};
    const report = (v2 ? second.published : publicReport)([...existing, bundle]);
    for (const s of report.series.filter(s => s.study === study)) {
        const stats = reviewed.analysis.find(a => a.version === s.version);
        const {scores, version, condition: arm, ...summary} = stats;
        const {original, ...publishedSummary} = s.summary;
        assert.deepEqual(summary, v2 ? publishedSummary : s.summary, 'Private and public summaries differ');
        assert.deepEqual(scores.map(r => r.common), s.runs.map(r => r.common), 'Scoring drift');
    }
    return {bundle, files: archiveFiles(report, v2 ? 'ai-v2' : 'ai-v1')};
}

function writeReview({snapshot, decisions}, root = path.resolve(__dirname, '..')) {
    const v2 = snapshot.questionnaire === 'v2';
    const existing = readBundles(v2 ? second.folder : undefined);
    const reviewed = review(snapshot, (v2 ? second.published : publicReport)(existing).models);
    const dir = path.join(root, '.ai-studies/reviews', snapshot.mode, snapshot.study, reviewed.reviewHash);
    if (decisions === undefined) {
        fs.mkdirSync(dir, {recursive: true, mode: 0o700});
        const {decisions: template, ...details} = reviewed;
        for (const [name, data] of [['review', details], ['decisions', template]]) {
            const file = path.join(dir, name + '.json');
            if (!fs.existsSync(file)) fs.writeFileSync(file, pretty(data), {flag: 'wx', mode: 0o600});
        }
        for (const a of reviewed.analysis) {
            const quiz = a.validQuizzes === undefined ? '' : ' · valid quizzes ' + a.validQuizzes;
            const picks = a.direct ? ' · direct picks ' + a.direct.valid : '';
            console.log(a.version + ' / ' + a.condition + ' · replicates ' + a.replicates + quiz + picks);
        }
        if (reviewed.blockers.length) console.log('Private analysis only · ' + reviewed.blockers.join(' · '));
        console.log('Private review and decisions:', dir);
        return;
    }
    const {bundle, files} = prepare(reviewed, decisions, existing);
    const bytes = pretty(bundle);
    const sha256 = hash(bytes);
    const candidate = hash(JSON.stringify([sha256, ...Object.values(files).map(hash)]));
    const out = path.join(root, 'release-artifacts/ai-candidates', candidate);
    fs.mkdirSync(out, {recursive: true});
    for (const [file, contents] of Object.entries({[bundle.study + '.json']: bytes, ...files})) {
        const dest = path.join(out, file);
        fs.mkdirSync(path.dirname(dest), {recursive: true});
        if (fs.existsSync(dest)) assert.equal(hash(fs.readFileSync(dest)), hash(contents), 'Candidate changed');
        else fs.writeFileSync(dest, contents, {flag: 'wx'});
        console.log(file, hash(contents));
    }
    console.log('Local candidate:', out);
    console.log('Manifest entry:', JSON.stringify({study: bundle.study, sha256}));
}

if (require.main === module) {
    try {
        writeReview(JSON.parse(fs.readFileSync(0, 'utf8')));
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}

module.exports = {review, prepare, writeReview};
