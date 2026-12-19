const {test} = require('node:test');
const assert = require('node:assert/strict');
const {analyze, published, checkStudyCopy} = require('../scripts/ai-v2');
const {review, prepare} = require('../scripts/ai-review');
const {publicReport} = require('../scripts/ai-publication');
const {example} = require('../scripts/preview-ai-v2');
const ai = require('../js/ai-data');
const community = require('../leaderboard/second');
const dimensions = require('../data/v2/dimensions.json');
const systems = require('../data/v2/systems.json');
const scoring = require('../js/scoring-v2')(dimensions);
const demo = example();

test('only reader examples and short summaries may differ from the frozen v2 study', () => {
    const questions = structuredClone(dimensions);
    const catalog = structuredClone(systems);
    questions[0].options[0].example = 'Another illustration.';
    catalog[0].summary = 'A different introduction.';
    checkStudyCopy(questions, catalog);

    questions[0].options[0].label += ' Changed answer.';
    assert.throws(() => checkStudyCopy(questions, systems), /questionnaire/);
    catalog[0].profile.ontology = 'Matter';
    assert.throws(() => checkStudyCopy(dimensions, catalog), /catalog/);
});

test('the second-edition study files reproduce the reviewed sample offline', () => {
    const report = published();
    const runs = report.series.flatMap(s => s.runs);
    assert.equal(report.models.length, 30);
    assert.equal(new Set(report.models.map(m => m.family)).size, 7);
    assert.equal(runs.length, 600);
    assert.equal(runs.filter(r => r.answers).length, 595);
    assert.equal(runs.filter(r => r.direct.status === 'valid').length, 591);
    assert.equal(runs.filter(r => r.direct.explanation).length, 591);
    for (const s of report.series) {
        assert.equal(s.origin, 'recorded');
        assert.equal(s.summary.validQuizzes, s.runs.filter(r => r.common).length);
        assert.equal(s.summary.direct.valid, s.runs.filter(r => r.direct.status === 'valid').length);
    }
});

test('lineage keeps each leader and fills five places by peak similarity, including ties', () => {
    const entry = scores => ({
        total: 1, common: new Map(Object.entries(scores).map(([id, mean]) => [id, {mean, distanceSum:100-mean}])),
    });
    const a = entry({a:95,b:92,c:90,d:88,e:87,f:88,g:22});
    const b = entry({a:66,b:44,c:47,d:20,e:87,f:40,g:89});
    // g wins only the second version. Both d and f outrank the steadier e by peak.
    const gap = {total:0, common:new Map()};
    assert.deepEqual([...ai.lineageSystems([a,gap,b])], ['a','b','c','g','d','f']);
    assert.deepEqual([...ai.lineageSystems([gap])], []);
    assert.equal(ai.lineageSystems([entry({a:95,b:92,c:90,d:88,e:87,f:86})]).size,5);
    assert.equal(ai.lineageSystems([entry({a:95,b:95,c:95,d:95,e:95,f:95,g:88})]).size,6);
});

test('AI and human aggregates agree across 44 systems, including full match credit on ties', () => {
    const runs = demo.series.flatMap(s => s.runs);
    const state = community.empty();
    for (const run of runs) community.add(state,run.answers,run.evaluatedOn);
    const {common,validQuizzes} = analyze(runs);
    assert.ok(common.tiedRuns > 0);
    assert.equal(validQuizzes,80);
    for (const row of community.project(state).rows) {
        const score = common.systems.find(s=>s.system===row.id);
        assert.equal(score.first,row.matches);
        assert.equal(score.matchedBits,row.matchedBits);
        assert.equal(score.distanceSum,80*72-row.overallBits);
        assert.equal(score.mean,100*row.overallBits/(80*72));
    }
    const onlyPick = analyze([{...runs[0],answers:null}]);
    assert.equal(onlyPick.common,null);
    assert.equal(onlyPick.direct.valid,1);
    assert.throws(()=>analyze([{...runs[0],answers:{}}]));
});

test('cornerstone replay agrees with community answer frequencies and preserves the recorded menus', () => {
    const {series, commonCatalogue} = published();
    const trios = require('../data/v2/cornerstones.json');
    for (const {runs, catalogue, summary} of series) {
        const weighted = analyze(runs, catalogue, commonCatalogue, 'cornerstones');
        assert.deepEqual(weighted.direct, summary.direct);
        assert.deepEqual(weighted.answers, summary.answers);
        const state = community.empty();
        assert.deepEqual(weighted.common, summary.common);
        for (const {answers, evaluatedOn} of runs) {
            if (answers) community.add(state, answers, evaluatedOn);
        }
        const totals = new Map(community.project(state).rows.map(row => [row.id, row]));
        for (const {id, profile} of systems) {
            let overall = 0;
            for (const d of dimensions) for (const option of d.options) {
                const steps = scoring.dimensionDistance(d.id, profile[d.id], option.value);
                const weight = Object.hasOwn(trios[id], d.id) ? 4 : 3;
                overall += state.frequencies[d.id][option.code] * (2 - steps) * weight;
            }
            const row = weighted.common.systems.find(r => r.system === id);
            assert.equal(row.distanceSum, state.total * 72 - overall);
            assert.equal(row.mean, 100 * overall / (state.total * 72));
            assert.equal(row.first, totals.get(id).matches);
            assert.equal(row.matchedBits, totals.get(id).matchedBits);
            assert.equal(totals.get(id).overallBits, overall);
        }
    }
    assert.throws(() => analyze([], 'v2-44', 'v2-44', 'cornerstones'));
});

test('second-edition matrices agree with direct pairwise distances, including within-version pairs', () => {
    global.Catalogue = require('../js/catalogue');
    Catalogue.useSecondEdition(systems);
    const entries = ai.prepare(demo,dimensions,systems,true);
    assert.throws(()=>ai.prepare(demo,dimensions,systems));
    assert.throws(()=>ai.prepare({...demo,scoring:'v1'},dimensions,systems,true));
    assert.equal(ai.representatives(entries).length,3);
    assert.equal(ai.families(entries).size,1);
    for (const a of entries) for (const b of entries) {
        const result = ai.profileSimilarity(a,b,scoring);
        let pairs=0, sum=0;
        for (const x of a.series.runs) for (const y of b.series.runs) {
            if (a===b && x.replicate>=y.replicate) continue;
            pairs++;
            sum+=scoring.compare(x.answers,y.answers).percentage;
        }
        assert.equal(result.pairs,pairs);
        assert.ok(Math.abs(result.similarity-sum/pairs)<1e-10);
    }
});

test('v2 candidates require live review, keep selections independent and omit withheld explanations', () => {
    const model = {...demo.models[0],model:'fixture/atlas'};
    const {version} = model;
    const runs = demo.series[0].runs.map((r,i)=>({
        condition:'revised', version, replicate:r.replicate, order:r.order, exampleSystem:null,
        answers:i===1 ? null : r.answers, direct:i===0 ? null : {system:r.direct.system,explanation:'quote-'+i+'!'},
        steps:[{task:'direct',ended:r.evaluatedOn,status:i===0?'invalid':'valid'},
            {task:'quiz',ended:r.evaluatedOn,status:i===1?'invalid':'valid'}],
    }));
    const snapshot = {study:'test-v2',questionnaire:'v2',catalogue:demo.commonCatalogue,base:'revised',
        conditions:{revised:{protocol:'revised-2'}},experiments:{},replicates:20,completed:40,planned:40,
        runs,models:[{version,model:model.model,revision:null}],
        policy:{routes:{[version]:{provider:'test',responseFormat:'prompt-only'}},maxTokens:8192,maxAttempts:2}};
    const simulated = review({...snapshot,mode:'simulation'},[model]);
    assert.throws(()=>prepare(simulated,simulated.decisions,[]),/Simulation/);
    const result = review({...snapshot,mode:'live'},[model]);
    const decisions = structuredClone(result.decisions);
    decisions.approved = true;
    for (const quote of Object.values(decisions.quotes)) quote.decision='withhold';
    decisions.quotes[version+'/revised/2'].decision='include';
    const {bundle,files} = prepare(result,decisions,[]);
    const report = published([bundle]);
    assert.deepEqual(Object.keys(files),['data/ai-v2.json','data/ai-v2.csv']);
    assert.deepEqual(JSON.parse(files['data/ai-v2.json']),report);
    assert.doesNotMatch(files['data/ai-v2.json'],/quote-2!|policy|attempts|reviewHash/);
    assert.match(files['data/ai-v2.json'],/quote-1!/);
    assert.match(files['data/ai-v2.csv'],/"goodness","harmony"/);
    assert.match(files['data/ai-v2.csv'],/"common_distance","common_maximum","units_per_step"/);
    assert.match(files['data/ai-v2.csv'],/"v2-cornerstones".*,"72","3"/);
    assert.equal(files['data/ai-v2.csv'].trim().split('\n').length,21);
    const series = report.series[0];
    assert.equal(series.collection.responseFormat,'prompt-only');
    const altered = structuredClone(bundle);
    altered.series[0].collection.responseFormat = 'unknown';
    assert.throws(()=>published([altered]));
    assert.equal(series.summary.validQuizzes,19);
    assert.equal(series.summary.direct.valid,19);
    assert.equal(series.summary.direct.invalid,1);
    assert.equal(series.runs[1].common,null);
    assert.ok(series.runs[0].common);
    assert.throws(()=>publicReport([bundle]));
    assert.throws(()=>published([{...bundle,mode:'simulation'}]));
    assert.throws(()=>published([{...bundle,schema:1}]));
    bundle.series[0].runs[0].order.direct.pop();
    assert.throws(()=>published([bundle]));
});

test('Nahua receives quiz scores without inventing direct choices on the original menu', () => {
    const {originalReport} = require('../scripts/ai-v2');
    const report = published(), archived = originalReport();
    const matcher = scoring.forQuiz(systems, require('../data/v2/cornerstones.json'));
    assert.equal(report.scoring,'v2-cornerstones');
    assert.equal(archived.scoring,'v2-hamming');
    assert.equal(report.series.reduce((n,s)=>n+s.summary.common.tiedRuns,0),72);
    const nahua = systems.find(s=>s.id==='nahua-process-metaphysics');
    global.Catalogue = require('../js/catalogue');
    Catalogue.useSecondEdition(systems);
    const entries = ai.prepare(report,dimensions,systems,true);
    assert.equal(report.commonCatalogue,community.catalogue);
    assert.equal(archived.commonCatalogue,'v2-44');
    for (const original of archived.series) {
        const entry=entries.find(e=>e.series.key===original.key);
        assert.equal(entry.directCounts.has(nahua.id),false);
        assert.equal(entry.directCounts.get('zero-ontology'),0);
        assert.deepEqual(entry.series.summary.direct,original.summary.direct);
        assert.deepEqual(entry.series.summary.original,original.summary.common);
        for (const [i,r] of entry.series.runs.entries()) {
            assert.deepEqual(r.order,original.runs[i].order);
            assert.deepEqual(r.direct,original.runs[i].direct);
            assert.deepEqual(r.original,original.runs[i].common);
            if (!r.common) continue;
            assert(!Object.hasOwn(r.common.distances,'zero-ontology'));
            assert.equal(r.common.distances[nahua.id],matcher.match(r.answers,nahua.id).distance);
        }
    }
    const old=published([require('../studies/v2/published/v2-pilot-1.json')]);
    const next=structuredClone(demo.series[0]);
    assert(Object.hasOwn(next.summary.direct.counts,nahua.id));
    assert(next.runs.every(r=>r.order.direct.includes(nahua.id)));
    old.series[0].catalogue=report.commonCatalogue;
    assert.throws(()=>ai.prepare(old,dimensions,systems,true));
});
