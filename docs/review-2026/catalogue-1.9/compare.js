// Run with Node 20+. Only writes the local comparison report. Never imports the live service.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {dimensions, systems, reviewers} = require('./input');
const check = require('./check');
const {hash, readBundles} = require('../../../scripts/ai-publication');
const scoring = require('../../../js/distance-calc');
const Catalogue = require('../../../js/catalogue');

const raw = fs.readFileSync(path.join(__dirname, '../../../data/systems.json'));
assert.equal(hash(raw), '137c28b96cfb78f80a324adfe8db7bd1a5badb5e02580c3239cab64001aba4c9');
const baseline = JSON.parse(raw);
const entries = new Map(baseline.map(s => [Catalogue.id(s.name), s]));
const reports = reviewers.map(id => {
    const bytes = fs.readFileSync(path.join(__dirname, 'responses', id + '.json'));
    const report = JSON.parse(bytes);
    const {reviewer, unchecked} = check(report);
    assert.equal(id, reviewer);
    return {...report, unchecked, digest:hash(bytes), byId:new Map(report.systems.map(s => [s.id, s]))};
});
const count = (rows, predicate) => rows.filter(predicate).length;
const votes = (items, value) => count(items, item => item === value);
const majority = items => items.find(item => item && votes(items, item) >= 2) || null;
const pick = row => ['fit','partial'].includes(row.status) ? row.pick : null;
const fields = ['name','description','primary_source'];
const cells = [], editorial = [];
for (const {id} of [...systems].sort((a,b) => a.id.localeCompare(b.id))) {
    const entriesForId = reports.map(r => r.byId.get(id));
    const {name, profile} = entries.get(id);
    for (const {id:axis, label} of dimensions) {
        const rows = entriesForId.map(s => s.dimensions[axis]);
        const choices = rows.map(pick);
        const winner = majority(choices);
        const fits = count(rows, r => r.status === 'fit' && r.pick === winner);
        const n = winner ? votes(choices,winner) : 0;
        const gap = count(rows,r => r.status === 'gap') >= 2;
        cells.push({id,name,axis,label,old:profile[axis],rows,choices,winner,fits,n,gap});
    }
    for (const field of fields) {
        const rows = entriesForId.map(s => s.editorial[field]);
        const actions = rows.map(r => r.action === 'uncertain' ? null : r.action);
        const winner = majority(actions);
        editorial.push({id,name,field,old:entries.get(id)[field],rows,winner,n:winner ? votes(actions,winner) : 0});
    }
}
assert.equal(cells.length,320);
assert.equal(editorial.length,120);
const changes = cells.filter(c => c.n && c.old !== c.winner);
const show = r => pick(r) ? r.pick + (r.status === 'partial' ? '*' : '')
    : r.status === 'disputed' ? 'Disputed (' + r.pick + ' / ' + r.alternative + ')' : r.status;
const pct = (n,total) => (100*n/total).toFixed(1) + '%';

// Encode each possible response once. All costs come from the site's actual scorer.
const encode = p => dimensions.reduce((v,d,i) => v | (d.options.findIndex(o => o.value === p[d.id]) << (i*2)),0);
function leaders(catalogue) {
    scoring.validateCatalogue(dimensions, catalogue);
    const costs = catalogue.map(s => dimensions.map(d => d.options.map(o =>
        scoring.dimensionDistance(d.id, o.value, s.profile[d.id]))));
    const results = [];
    for (let p=0; p<4**dimensions.length; p++) {
        let best = Infinity, winners = [];
        for (let j=0; j<costs.length; j++) {
            let distance = 0;
            for (let i=0; i<dimensions.length; i++) distance += costs[j][i][(p >> (2*i)) & 3];
            if (distance < best) { best = distance; winners = [j]; }
            else if (distance === best) winners.push(j);
        }
        results.push(winners.join(','));
    }
    // Check the lookup against the unmodified ranking code on a deterministic sample.
    for (let p=0; p<results.length; p+=251) {
        const response = Object.fromEntries(dimensions.map((d,i) => [d.id,d.options[(p >> (2*i)) & 3].value]));
        const top = scoring.rank(response,catalogue)[0].matches.map(m => catalogue.indexOf(m.system));
        assert.equal(results[p], top.sort((a,b) => a-b).join(','));
    }
    return results;
}

function impact() {
    const {catalogue, changes: placements} = require('../../../scripts/catalogue-v1.9');
    const shortlist = changes.filter(c => c.n === 3 && c.fits >= 1);
    const active = shortlist.filter(c => !(c.id === 'huayan' && c.axis === 'topology'));
    assert.deepEqual(catalogue(placements), catalogue(active.map(c => ({
        id: c.id, axis: c.axis, from: c.old, to: c.winner,
    }))), 'Catalogue must match the reviewed shortlist with Huayan retained at Emanationism');
    const original = leaders(baseline);
    const runs = readBundles().filter(b => b.condition === 'revised').flatMap(b => b.series)
        .flatMap(s => s.runs).filter(r => r.answers).map(r => {
            scoring.validateProfile(r.answers);
            return encode(r.answers);
        });
    assert.equal(runs.length,380);
    const neighbors = (s, all) => scoring.rank(s.profile,all.filter(t => t !== s))[0].matches.map(m => m.system.name).join('|');
    return [
        ['Published', []],
        ['Epicureanism alone',changes.filter(c => c.id==='epicureanism')],
        ['Three clear fits',changes.filter(c => c.fits===3)],
        ['Two checked reviewers both say fit',changes.filter(c => c.rows.slice(0,2).every(r => r.status==='fit' && r.pick===c.winner))],
        ['At least two clear fits',changes.filter(c => c.fits>=2)],
        ['v1.9 · five approved placements',active],
        ['Original shortlist · including Huayan',shortlist],
        ...shortlist.map(c => [Catalogue.resolve(c.id) + ' alone', [c]]),
        ['Unanimous except Epicureanism',changes.filter(c => c.n===3 && c.id!=='epicureanism')],
        ['All unanimous picks',changes.filter(c => c.n===3)],
        ['All majority picks',changes],
    ].map(([label, proposals]) => {
        const next = structuredClone(baseline);
        for (const c of proposals) next[baseline.indexOf(entries.get(c.id))].profile[c.axis] = c.winner;
        const trial = proposals.length ? leaders(next) : original;
        const changed = count(trial,(w,p) => original[p] !== w);
        const disjoint = count(trial,(w,p) => original[p] !== w && !w.split(',').some(i => original[p].split(',').includes(i)));
        const moved = count(next,(s,i) => neighbors(s,next) !== neighbors(baseline[i],baseline));
        const collisions = next.flatMap((s,i) => next.slice(i+1)
            .filter(t => !scoring.compare(s.profile,t.profile).distance).map(t => s.name+' + '+t.name));
        const epicurus = next.findIndex(s => s.name === 'Epicureanism');
        return [label, proposals.length, changed, pct(changed,trial.length), disjoint, count(trial,w => w.includes(',')),
            moved, count(runs,p => original[p] !== trial[p]), count(runs,p => trial[p].split(',').includes(String(epicurus))),
            collisions.join(', ') || '—'];
    });
}

function generate() {
    const lines = [];
    const add = (...s) => lines.push(...s,'');
    const table = (columns,rows) => {
        const row = a => '| ' + a.map(v => String(v).replaceAll('|','&#124;').replaceAll('*','\\*')).join(' | ') + ' |';
        add(row(columns),row(columns.map(() => '---')),...rows.map(row));
    };
    add('# Catalogue comparison · v1.8.0', '', '[Interpretation and editorial decisions](findings.md) · [Protocol](instructions.md) · [Method](README.md)',
        '', 'All 440 decisions are listed below. These are raw preferences. Scope and evidence can override an apparent majority. An asterisk means partial. Disputed pairs, gaps and unknowns cast no vote. A clear fit is the reviewer’s own assessment.');
    add('## Placements','', 'Each row counts systems. “Fits only” counts majorities after discarding partial picks. The gap column is a subset of open.');
    const totals = (label,cs) => [label,...[true,false].flatMap(same => [3,2].map(n => count(cs,c => c.n===n && (c.old===c.winner)===same))),
        count(cs,c=>!c.n),count(cs,c=>c.gap),count(cs,c=>c.fits>=2 && c.old===c.winner),count(cs,c=>c.fits>=2 && c.old!==c.winner)];
    table(['Dimension','Current 3','Current 2','Other 3','Other 2','Open','Gap ≥2','Fits only current','Fits only other'],
        [...dimensions.map(d => totals(d.label,cells.filter(c=>c.axis===d.id))),totals('All',cells)]);
    add('## Reviewer agreement','', 'The numerator counts matching option names, including partials. The denominator counts cells where both chose one option. Exclusions use the following priority to avoid double counting. First exclude either gap, then either disputed, then either unknown. The last column counts matches on an alternative to the catalogue.');
    const pairs = [[0,1],[0,2],[1,2]];
    table(['Pair','Same / eligible','Agreement','Gap','Dispute','Unknown','Same alternative'],pairs.map(([i,j]) => {
        const eligible = cells.filter(c => c.choices[i] && c.choices[j]);
        const matching = eligible.filter(c => c.choices[i]===c.choices[j]);
        const excluded = cells.filter(c => !c.choices[i] || !c.choices[j]).map(c =>
            ['gap','disputed','unknown'].find(status => [i,j].some(k=>c.rows[k].status===status)));
        return [reviewers[i]+' × '+reviewers[j],matching.length+' / '+eligible.length,pct(matching.length,eligible.length),
            ...['gap','disputed','unknown'].map(s => votes(excluded,s)),count(matching,c => c.choices[i]!==c.old)];
    }));
    table(['Reviewer','Fit','Partial','Gap','Disputed','Unknown','Current / picks','Without checked citation (of 440)'],
        reports.map((r,i) => [r.reviewer,...['fit','partial','gap','disputed','unknown'].map(s => count(cells,c=>c.rows[i].status===s)),
            count(cells,c=>c.choices[i]===c.old)+' / '+count(cells,c=>c.choices[i]),r.unchecked]));
    add('## Editorial actions','', 'Action agreement does not establish agreement on the wording, defect or replacement. Uncertain casts no vote.');
    table(['Field','Keep 3','Keep 2','Revise 3','Revise 2','Open'],fields.map(field=>{
        const rows = editorial.filter(c=>c.field===field);
        return [field,...['keep','revise'].flatMap(act=>[3,2].map(n=>count(rows,c=>c.winner===act && c.n===n))),count(rows,c=>!c.n)];
    }));
    add('## Sensitivity to changing placements','', 'Each row independently substitutes only the indicated answers in memory. Each of the 65,536 possible profiles counts once. Changed means any difference in the top set, including adding or losing a tie. Disjoint means no original leader remains. Ties counts all tied profiles in that scenario. Neighbors counts systems whose closest other systems changed, including ties. AI counts top sets changed in the 380 archived revised runs. These are hypothetical rescores, with no estimate of human frequency. The two checked reviewers here are Codex and Claude.');
    add('The Epicureanism column counts revised AI runs where that system appears among the nearest, alone or tied. Identical profiles will always receive the same score. Different scenarios can offset one another.');
    table(['Scenario','Edits','Changed','Share','Disjoint','Ties','Neighbors / 40','AI / 380','Epicureanism / 380','Identical profiles'],impact());
    add('## All proposed alternatives','', 'Sorted by clear fits, then total votes. The table counts votes even where readings differ. See the notes for those cautions.');
    table(['System','Dimension','Published','Alternative','Votes','Clear fits','Other view'],
        [...changes].sort((a,b)=>b.fits-a.fits||b.n-a.n).map(c=>{
            const third = c.choices.findIndex(v=>v!==c.winner);
            return [c.name,c.label,c.old,c.winner,c.n,c.fits,third<0?'—':reviewers[third]+' · '+show(c.rows[third])];
        }));
    add('## Full register','', 'The final column shows the count of supporting reviewers. A gap majority is a question for the taxonomy. The other open decisions have no majority disposition. Full proposed prose, scope and cited passages remain in the original responses.');
    for (const {id} of [...systems].sort((a,b)=>a.id.localeCompare(b.id))) {
        const system = entries.get(id);
        add('### '+system.name,'',system.description,'','Recommended reading · '+system.primary_source);
        const rows = cells.filter(c=>c.id===id).map(c=>[c.label,c.old,...c.rows.map(show),c.n?(c.winner===c.old?'Current':'→ '+c.winner)+' ×'+c.n:c.gap?'Gap ×'+count(c.rows,r=>r.status==='gap'):'Open']);
        for (const c of editorial.filter(c=>c.id===id)) rows.push([c.field,'Above',...c.rows.map(r=>r.action==='revise' && c.field!=='description'?r.replacement:r.action),c.n?c.winner+' ×'+c.n:'Open']);
        table(['Field','Published','Codex','Claude','Gemini','Result'],rows);
    }
    add('## Input fingerprints','', 'SHA-256 over the original bytes. The input reports stay local. Run `node compare.js` in this folder to rebuild this report from the same files.');
    for (const r of reports) add('- '+r.model+' · '+r.date+' · `'+r.digest+'`');
    fs.writeFileSync(path.join(__dirname,'comparison.md'),lines.join('\n'));
}
if (require.main === module) generate();
module.exports = {cells, editorial, reports};
