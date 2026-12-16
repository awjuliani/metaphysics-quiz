// Offline analysis of the three local responses. Run from any directory.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {reviewers, validate} = require('./review');
const systems = require('../../../../studies/v2/original/systems.json');
const dims = require('../../../../data/v2/dimensions.json');
const scoring = require('../../../../js/scoring-v2')(dims);
const {models,series} = require('../../../../scripts/ai-v2').originalReport();
const axes = dims.map(d=>d.id);
const label = k=>dims.find(d=>d.id===k).label;
const text = (s,k)=>dims.find(d=>d.id===k).options.find(o=>o.value===s.profile[k]).profile_label;
const named = (s,k)=>label(k)+' · '+text(s,k);
const dossier = reviewers.map(id=>{
    const data = JSON.parse(fs.readFileSync(path.join(__dirname,'responses',id+'.json'),'utf8'));
    return {...data,stats:validate(data,id)};
});
const count = (list,f)=>list.filter(f).length;
const total = list=>list.reduce((a,b)=>a+b,0);
const overlap = (a,b)=>count(a,x=>b.includes(x));
const same = (a,b)=>a.length===b.length && overlap(a,b)===a.length;
const unique = list=>[...new Set(list)];
const pairs = [[0,1],[0,2],[1,2]];
function choose(list,n) {
    if(!n) return [[]];
    return list.flatMap((x,i)=>choose(list.slice(i+1),n-1).map(rest=>[x,...rest]));
}
// Read the actual displayed editorial draft. Check each stored label against T5.
const draft = fs.readFileSync(path.join(__dirname,'../cornerstone-trios.md'),'utf8')
    .split('## Editorial trios')[1].split('## AI comparison')[0].split('\n')
    .filter(l=>l.startsWith('| ')).slice(2).map(l=>l.slice(2,-2).split(' | '));
assert.equal(draft.length,systems.length);
const rows=systems.map((s,i)=>{
    assert.equal(draft[i][0],s.name);
    const old=draft[i].slice(1,4).map(a=>axes.find(k=>named(s,k)===a));
    assert(old.every(Boolean) && unique(old).length===3);
    const entries=dossier.map(d=>d.systems[s.id]);
    const picks=entries.map(e=>e.ranked.map(p=>p.dimension));
    const votes=k=>count(picks,p=>p.includes(k));
    const central=k=>count(entries,e=>e.ranked.slice(0,e.centralCount).some(p=>p.dimension===k));
    const first=k=>count(picks,p=>p[0]===k);
    const order=k=>total(picks.map(p=>p.includes(k)?3-p.indexOf(k):0));
    const sorted=[...axes].sort((a,b)=>votes(b)-votes(a)||order(b)-order(a));
    const majority=sorted.filter(k=>votes(k)>=2);
    const unanimous=sorted.filter(k=>votes(k)===3);
    const leading=sorted.find(k=>first(k)>=2);
    const threshold=votes(sorted[2]);
    const fixed=sorted.filter(k=>votes(k)>threshold);
    const options=choose(sorted.filter(k=>votes(k)===threshold),3-fixed.length).map(extra=>[...fixed,...extra]);
    assert(leading && options.every(row=>row.length===3 && unanimous.every(k=>row.includes(k))));
    return {s,i,old,entries,picks,votes,central,first,majority,unanimous,leading,options,sorted};
});
const all=rows.flatMap(r=>axes.map(k=>r.votes(k)));
assert.equal(total(all),396);
const clear=rows.filter(r=>r.options.length===1);
const open=rows.filter(r=>r.options.length>1);
assert(clear.every(r=>r.picks.some(p=>same(p,r.majority))));
const signature=(r,keys)=>keys.map(k=>k+'/'+r.s.profile[k]).sort().join('|');
const columns=dims.flatMap(d=>d.options.map(o=>d.id+'/'+o.value));
function matching(accept) {
    const found=new Map();
    function assign(r,seen) {
        for(const k of r.sorted) {
            const cell=signature(r,[k]);
            if(!accept(r,k)||seen.has(cell)) continue;
            seen.add(cell);
            if(!found.has(cell)||assign(found.get(cell),seen)) {
                found.set(cell,r);
                return true;
            }
        }
        return false;
    }
    for(const r of rows) assign(r,new Set());
    return found.size;
}

// Each combination keeps every vote above the third-place cutoff.
// No scores, runner-ups or ties in rank order enter the selection.
const combinations = open.reduce((sets,r)=>sets.flatMap(set=>r.options.map((_,j)=>[...set,j])),[[]]);
const dm=systems.findIndex(s=>s.id==='dialectical-materialism');
const name=i=>systems[i].name;
const model=v=>models.find(m=>m.version===v.version).label;
const valid=v=>v.runs.filter(run=>run.common);
const quizzes=series.flatMap(valid);
function best(costs) {
    const min=Math.min(...costs);
    return costs.flatMap((x,i)=>x===min?[i]:[]);
}
const distance=(q,r,trio)=>3*q.common.distances[r.s.id]+total(trio.map(k=>
    scoring.dimensionDistance(k,r.s.profile[k],q.answers[k])));
function costs(runs) {
    const sum=(r,trio)=>total(runs.map(q=>distance(q,r,trio)));
    const base=rows.map(r=>total(runs.map(q=>q.common.distances[r.s.id])));
    return {base:best(base),old:best(rows.map(r=>sum(r,r.old))),
        options:rows.map(r=>r.options.map(trio=>sum(r,trio)))};
}
// Cache the best of the 37 fixed systems, then compare the seven variable ones.
function scan(data) {
    const {base,options}=data;
    const fixed=options.map(a=>a.length===1?a[0]:Infinity);
    const win=best(fixed), low=fixed[win[0]];
    const changes=[],ties=[],lost=[],dmFirst=[],outcomes=new Map();
    for(const combo of combinations) {
        let min=low, first=win;
        for(let j=0;j<open.length;j++) {
            const i=open[j].i;
            const v=options[i][combo[j]];
            if(v<min) {min=v;first=[i];}
            else if(v===min) first=[...first,i];
        }
        const id=first.join(',');
        if(!outcomes.has(id)) outcomes.set(id,first);
        changes.push(+!same(first,base));
        ties.push(+(first.length>1));
        lost.push(+!overlap(first,base));
        dmFirst.push(+first.includes(dm));
    }
    return {changes,ties,lost,dmFirst,outcomes:[...outcomes.values()]};
}
const means=series.map(v=>{
    const data=costs(valid(v));
    assert(same(data.base.map(i=>systems[i].id),v.summary.common.meanLeaders));
    return {...data,...scan(data),v,direct:best(rows.map(r=>-v.summary.direct.counts[r.s.id]))};
});
const totals=Object.fromEntries(['changes','ties','lost','dmFirst'].map(k=>[k,combinations.map(()=>0)]));
let varying=0;
for(const q of quizzes) {
    const data=costs([q]);
    assert(same(data.base.map(i=>systems[i].id),q.common.leaders));
    const result=scan(data);
    if(result.outcomes.length>1) varying++;
    for(const k of Object.keys(totals)) result[k].forEach((n,j)=>totals[k][j]+=n);
}
const range=a=>unique(a).length===1?String(a[0]):Math.min(...a)+'–'+Math.max(...a);
const meanRange=k=>range(combinations.map((_,j)=>total(means.map(m=>m[k][j]))));
const names=list=>list.map(name).join(' + ');
const log=console.log;
function table(head,body) {
    for(const row of [head,head.map(()=>'---'),...body]) log('| '+row.join(' | ')+' |');
    log('');
}

// Separate editorial illustration. These calls are made from the recorded
// arguments. They do not enter the vote counts or the exhaustive comparison.
const decisions={
    'abhidharma':['unity','dynamics','manifestation'],
    'absolute-idealism':['ontology','harmony','structure'],
    'avicennism':['manifestation','modality','divinity'],
    'deism':['character','divinity','manifestation'],
    'kashmir-shaivism':['ontology','manifestation','unity'],
    'neo-confucianism':['manifestation','unity','goodness'],
    'zoroastrianism':['harmony','goodness','unity']
};
assert.deepEqual(open.map(r=>r.s.id).sort(),Object.keys(decisions).sort());
const resolved=rows.map(r=>decisions[r.s.id]||r.majority);
assert(rows.every(r=>r.options.some(choice=>same(choice,resolved[r.i]))));
const candidate=resolved.map((a,i)=>systems[i].id==='stoicism'?['divinity','modality','goodness']:a);
assert.equal(unique(rows.map(r=>signature(r,candidate[r.i]))).length,44);
const selection=(r,keys)=>keys.map(k=>named(r.s,k)+' ('+r.votes(k)+')').join(' / ');
function evaluate(list) {
    const first=quizzes.map(q=>best(rows.map(r=>distance(q,r,list[r.i]))));
    const winners=means.map(m=>best(rows.map(r=>total(valid(m.v).map(q=>distance(q,r,list[r.i]))))));
    const stats=[count(winners,a=>a.includes(dm)),count(winners,(a,i)=>overlap(a,means[i].direct)>0),
        count(first,a=>a.includes(dm)),count(first,a=>a.length>1),
        count(first,(a,i)=>!same(a.map(j=>systems[j].id),quizzes[i].common.leaders)),
        count(first,(a,i)=>!overlap(a.map(j=>systems[j].id),quizzes[i].common.leaders))];
    return {first,winners,stats};
}
const proposed=evaluate(candidate);
const distinctOf=criteria=>unique(rows.flatMap(r=>axes.filter(k=>criteria(r,k)).map(k=>signature(r,[k])))).length;
const trios=rows.map(r=>r.picks);
const reviewerLabels=['Codex','Claude','Gemini'];
const colliding=[];
for(const r of rows) for(const t of rows.slice(r.i+1)) {
    for(const a of r.options) for(const b of t.options) if(signature(r,a)===signature(t,b))
        colliding.push([r.s.name,t.s.name,a.map(k=>named(r.s,k)).join(' / ')]);
}
const sameFirst=rows.filter(r=>r.first(r.leading)===3);
const exact=rows.filter(r=>r.unanimous.length===3);
const identical=rows.filter(r=>r.picks.every(p=>p.join()===r.picks[0].join()));
const countsByPair=pairs.map(([a,b])=>{
    const shared=trios.map(t=>overlap(t[a],t[b]));
    // Expected shared axes if one reviewer's 44 complete trios are shuffled
    // across the roster, keeping the reviewer's frequency of each axis fixed.
    const expected=total(axes.map(k=>count(trios,t=>t[a].includes(k))*count(trios,t=>t[b].includes(k))))/rows.length**2;
    return {pair:reviewerLabels[a]+' / '+reviewerLabels[b],shared,expected,
        first:count(trios,t=>t[a][0]===t[b][0])};
});
const common=total(countsByPair.map(p=>total(p.shared)))/(3*rows.length);
const chance=total(countsByPair.map(p=>p.expected))/3;
const majorityStable=count(rows,r=>same(r.majority,axes.filter(k=>r.central(k)>=2)));
const possible=means.map(m=>m.outcomes.map(names).join(' **or** '));
const risks=means.filter(m=>m.outcomes.length>1);
const agreeInAll=count(means,m=>m.outcomes.every(o=>overlap(o,m.direct)>0));
const agreeInSome=count(means,m=>m.outcomes.some(o=>overlap(o,m.direct)>0));
assert.equal(agreeInAll,agreeInSome,'Compute simultaneous direct overlaps if they vary.');
const variants=combinations.map(c=>rows.map(r=>r.options.length===1?r.options[0]:r.options[c[open.indexOf(r)]]));
const oldSlots=variants.map(list=>total(rows.map(r=>overlap(list[r.i],r.old))));
const oldSame=variants.map(list=>count(rows,r=>same(list[r.i],r.old)));
const distinct=variants.map(list=>unique(rows.map(r=>signature(r,list[r.i]))).length);
const abbreviation=k=>({ontology:'On',unity:'Un',structure:'St',manifestation:'Ma',dynamics:'Dy',modality:'Mo',
    purpose:'Pu',divinity:'Di',character:'Ch',goodness:'Go',harmony:'Ha'})[k];

log('# Cornerstone review · voting register\n');
log('[Interpretation and recommendations](findings.md) · [All votes](#individual-ballots) · [Draft comparison](#draft-comparison) · [Scoring](#scoring) · [Illustrative-trio table](#illustrative-trios)\n');
log('Generated with `node compare.js` after validating all three local responses. The catalogue fixes one answer per system and dimension. Numbers in parentheses count top-three selections. Fourth choices receive no votes.\n');
table(['Reviewer','Reported model','Systems','Votes','Weak third','Close fourth'],dossier.map(({model,stats},i)=>
    [reviewerLabels[i],model,stats.systems,stats.ranked,stats.flagged,stats.runnersUp]));
log('## Agreement\n');
log(sameFirst.length+' unanimous first choices. '+(rows.length-sameFirst.length)+' two-vote first choices. '+exact.length+' identical sets. '+identical.length+' identical orders.\n');
log('Identical order · '+identical.map(r=>r.s.name).join(', ')+'.\n');
log('Identical set · '+exact.map(r=>r.s.name).join(', ')+'.\n');
table(['Pair','Shared slots / 132','Mean shared / 3','Expected if shuffled','Same first','Same trio'],
    countsByPair.map(p=>[p.pair,total(p.shared),(total(p.shared)/44).toFixed(3),p.expected.toFixed(3),p.first,count(p.shared,x=>x===3)]));
log('Average overlap '+common.toFixed(3)+' per pair. Uniform random expectation '+(9/11).toFixed(3)+'. Shuffling whole ballots across systems while preserving each reviewer’s dimension frequencies gives '+chance.toFixed(3)+'. These are descriptive benchmarks.\n');
table(['Number','Systems with this many unanimous choices','Systems with this many majority choices'],[0,1,2,3,4].map(n=>
    [n,count(rows,r=>r.unanimous.length===n),count(rows,r=>r.majority.length===n)]));
table(['Dimension','Votes','Majority first','3 votes','2 votes','1 vote','0 votes'],axes.map(k=>
    [label(k),total(rows.map(r=>r.votes(k))),count(rows,r=>r.leading===k),...[3,2,1,0].map(n=>count(rows,r=>r.votes(k)===n))]));
log('## Weak fits\n');
log('Removing selections outside each reviewer’s centralCount leaves '+majorityStable+' of 44 majority sets unchanged.\n');
table(['System','Reviewer','Flagged choice','Concern'],rows.flatMap(r=>r.entries.flatMap((e,j)=>e.concern?
    [[r.s.name,reviewerLabels[j],r.picks[j].slice(e.centralCount).map(label).join(', '),e.concern]]:[])));
log('## Individual ballots\n');
log(axes.map(k=>abbreviation(k)+' = '+label(k)).join(' · ')+'. The optional fourth appears after the slash. The first three positions are ranked. The last column gives each majority pick with its vote count.\n');
table(['System','Codex','Claude','Gemini','First by majority','All with at least two votes'],rows.map(r=>[
    r.s.name,...r.picks.map((p,i)=>p.map(abbreviation).join(' › ')+(r.entries[i].fourth?' / '+abbreviation(r.entries[i].fourth):'')),
    label(r.leading)+' ('+r.first(r.leading)+')',selection(r,r.majority)]));
log('## Draft comparison\n');
log('The first item of each previous trio was its designated representative. '+count(rows,r=>r.old[0]===r.leading)+' of 44 representatives also won first place by majority.\n');
table(['Votes','All 484 cells','Draft 132','Prior representatives','Draft additions'],[3,2,1,0].map(n=>[n,count(all,x=>x===n),
    total(rows.map(r=>count(r.old,k=>r.votes(k)===n))),count(rows,r=>r.votes(r.old[0])===n),
    total(rows.map(r=>count(r.old.slice(1),k=>r.votes(k)===n)))]));
log('Among the '+clear.length+' systems with exactly three majorities, '+[3,2,1,0].map(n=>count(clear,r=>overlap(r.old,r.majority)===n)+' keep '+n).join(', ')+'. Over all vote-respecting completions, '+range(oldSlots)+' draft slots and '+range(oldSame)+' complete draft trios survive.\n');
table(['System','Prior representative','Second','Third'],rows.map(r=>[r.s.name,...r.old.map(k=>label(k)+' ('+r.votes(k)+')')]));
log('## Representation and uniqueness\n');
table(['Eligible representatives','Different corners available','Maximum one-to-one matches'],[
    ['Majority first only',(r,k)=>r.leading===k],['Unanimous top three',(r,k)=>r.votes(k)===3],
    ['Majority top three',(r,k)=>r.votes(k)>=2],['Any top three',(r,k)=>r.votes(k)>0],
    ['Including fourths',(r,k)=>r.votes(k)>0||r.entries.some(e=>e.fourth===k)],['Any catalogue answer',()=>true]
].map(([name,f])=>[name,distinctOf(f),matching(f)]));
log('No top-three support anywhere · '+columns.filter(c=>!rows.some(r=>r.sorted.some(k=>r.votes(k)>0 && signature(r,[k])===c))).join(', ')+'.\n');
log('There are '+range(distinct)+' distinct selected trios depending on the seven open choices. All possible pairs sharing a selected trio appear below.\n');
table(['System','System','Shared trio'],colliding);
log('## Scoring\n');
log('There are '+combinations.length+' combinations across the seven open systems. Keep every vote above the third-place cutoff, fill from ties at the cutoff and ignore fourths. No uniqueness constraint or score-based selection applies in this range. Every current winner set is checked against the v2 source. The 1⅓× test minimizes 3D + C using integer totals.\n');
log('Across completions, '+varying+' of '+quizzes.length+' individual winner sets vary, as do '+risks.map(m=>model(m.v)).join(' and ')+'. Relative to equal weighting, '+meanRange('changes')+' mean leaders change, including ties. '+meanRange('ties')+' versions have a tied mean.\n');
table(['Rule','DM mean leads','Direct overlap','DM firsts','Tied quizzes','Changed quizzes','No shared winner'],[
    ['Equal weight',...evaluate(rows.map(()=>[])).stats],['Earlier trios',...evaluate(rows.map(r=>r.old)).stats],
    ['All vote-respecting trios',meanRange('dmFirst'),range([agreeInAll,agreeInSome]),range(totals.dmFirst),range(totals.ties),range(totals.changes),range(totals.lost)],
    ['Illustrative trios',...proposed.stats]
]);
log('DM means Dialectical Materialism. Firsts include shared wins. Direct overlap counts versions with a mean leader among the most frequent direct picks. Changed and no shared winner compare individual quizzes with equal weighting. A plus joins co-leaders. “Or” separates possible outcomes.\n');
table(['Version','Equal weight','Earlier trios','All vote-respecting trios','Illustrative trios','Most direct'],means.map((m,i)=>[
    model(m.v),names(m.base),names(m.old),possible[i],names(proposed.winners[i]),names(m.direct)]).sort((a,b)=>a[0].localeCompare(b[0],'en',{numeric:true})));
log('## Illustrative trios\n');
log('For discussion only. A dagger marks a decision among tied candidates. A double dagger marks one deliberate departure from a majority trio for uniqueness. The order within each trio has no scoring effect.\n');
table(['System','Three answers and their votes'],rows.map(r=>[r.s.name+(r.s.id==='stoicism'?' ‡':r.options.length>1?' †':''),selection(r,candidate[r.i])]));
log('[Return to the review findings](findings.md)');
