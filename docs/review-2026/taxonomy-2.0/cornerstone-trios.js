// Offline T5 analysis. No writes or live requests. First axis = prior unique pick.
'use strict';
const assert = require('node:assert/strict');
const dims = require('../../../data/v2/dimensions.json');
const systems = require('../../../studies/v2/original/systems.json');
const scoring = require('../../../js/scoring-v2')(dims);
const {series,models} = require('../../../scripts/ai-v2').originalReport();
const choices = {
    'abhidharma': 'harmony unity structure',
    'absolute-idealism': 'divinity unity harmony',
    'advaita-vedanta': 'unity ontology manifestation',
    'analytic-panpsychism': 'divinity ontology structure',
    'aristotelianism': 'purpose structure dynamics',
    'asharism-occasionalism': 'purpose character manifestation',
    'avicennism': 'structure modality manifestation',
    'holographic-monism': 'ontology manifestation structure',
    'cartesian-dualism': 'ontology unity structure',
    'taoism': 'harmony purpose goodness',
    'deism': 'divinity purpose character',
    'dialectical-materialism': 'harmony ontology dynamics',
    'dvaita-vedanta': 'unity character manifestation',
    'eleatic-monism': 'dynamics unity modality',
    'epicureanism': 'purpose ontology structure',
    'evolutionary-theism': 'purpose ontology character',
    'gnosticism': 'goodness character manifestation',
    'heracliteanism': 'goodness harmony structure',
    'hermeticism': 'character ontology divinity',
    'huayan': 'structure unity manifestation',
    'jainism': 'goodness unity ontology',
    'kashmir-shaivism': 'structure ontology manifestation',
    'lurianic-kabbalah': 'structure harmony divinity',
    'madhyamaka': 'dynamics manifestation structure',
    'metaphysical-pessimism': 'modality harmony manifestation',
    'monadology': 'modality unity harmony',
    'neo-confucianism': 'character structure goodness',
    'neoplatonism': 'character ontology manifestation',
    'new-materialism': 'dynamics ontology structure',
    'platonism': 'goodness dynamics manifestation',
    'process-philosophy': 'manifestation structure dynamics',
    'pure-land-buddhism': 'character goodness divinity',
    'samkhya': 'dynamics ontology unity',
    'sartrean-existentialism': 'modality purpose harmony',
    'scientific-materialism': 'ontology manifestation divinity',
    'spinozism': 'modality divinity ontology',
    'stoicism': 'divinity modality harmony',
    'subjective-idealism': 'ontology unity character',
    'classical-theism': 'manifestation purpose modality',
    'transcendental-empiricism': 'unity dynamics structure',
    'theistic-vedanta': 'unity manifestation divinity',
    'yogacara': 'manifestation ontology dynamics',
    'zero-ontology': 'manifestation unity structure',
    'zoroastrianism': 'harmony character modality',
};
const trios = systems.map(s => choices[s.id].split(' '));
const pair = (s,k) => k + '/' + s.profile[k];
const axes = dims.map(d=>d.id);
const corners = dims.flatMap(d=>d.options.map(o=>d.id+'/'+o.value));
const key = (s,keys)=>keys.map(k=>pair(s,k)).sort().join(';');
for (const row of trios) {
    assert.equal(row.length,3);
    assert.equal(new Set(row).size,3);
    assert.ok(row.every(k=>axes.includes(k)));
}
assert.equal(new Set(systems.map((s,i)=>key(s,trios[i]))).size,systems.length);
assert.deepEqual(systems.map((s,i)=>pair(s,trios[i][0])).sort(),[...corners].sort());

const dm=systems.findIndex(s=>s.id==='dialectical-materialism');
const name=i=>systems[i].name;
function winners(scores) {
    const best=Math.min(...scores);
    return scores.flatMap((x,i)=>x===best?[i]:[]);
}
// Extra weight as a fraction. Scale the whole distance by its denominator
// to preserve exact ties and compare unrounded means within each version.
function experiment(label,extra,denominator=1,{rows=trios,tiesOnly=false}={}) {
    const sets=[],means=[],directs=[];
    for(const version of series) {
        const sum=systems.map(()=>0);
        // No difference in total cornerstone distance can override even
        // one step of base distance under the tie-break rule.
        const factor=tiesOnly ? 6*version.runs.length+1 : denominator;
        for(const run of version.runs) {
            if(!run.common) continue;
            const scores=systems.map((s,i)=>{
                const steps=rows[i].reduce((n,k)=>n+scoring.dimensionDistance(k,s.profile[k],run.answers[k]),0);
                const score=factor*run.common.distances[s.id]+extra*steps;
                sum[i]+=score;
                return score;
            });
            const first=winners(scores);
            if(!extra) assert.deepEqual(first.map(i=>systems[i].id).sort(),[...run.common.leaders].sort());
            sets.push(first);
        }
        const mean=winners(sum);
        if(!extra) assert.deepEqual(mean.map(i=>systems[i].id).sort(),[...version.summary.common.meanLeaders].sort());
        means.push(mean);
        directs.push(winners(systems.map(s=>-version.summary.direct.counts[s.id])));
    }
    const agree=means.filter((mean,i)=>mean.some(j=>directs[i].includes(j))).length;
    return {label,sets,means,agree,directs};
}
const baseline=experiment('Equal weight',0);
const tie=experiment('Ties only',1,1,{tiesOnly:true});
const modest=experiment('1⅓×',1,3);
const middle=experiment('1.5×',1,2);
const strong=experiment('2×',1);
const tests=[baseline,experiment('Prior single · 2×',1,1,{rows:trios.map(r=>r.slice(0,1))}),
    tie,modest,middle,strong];
function report({label,sets,means,agree}) {
    return [label,means.filter(r=>r.includes(dm)).length,sets.filter(r=>r.includes(dm)).length,
        means.filter((r,i)=>r.join()!==baseline.means[i].join()).length,
        sets.filter((r,i)=>r.join()!==baseline.sets[i].join()).length,
        sets.filter((r,i)=>r.every(j=>!baseline.sets[i].includes(j))).length,sets.filter(r=>r.length>1).length,agree];
}
function table(head,body) {
    for(const row of [head,head.map(()=>'---'),...body]) console.log('| '+row.join(' | ')+' |');
    console.log('');
}
function title(i,k) {
    const d=dims.find(d=>d.id===k);
    return d.label+' · '+d.options.find(o=>o.value===systems[i].profile[k]).profile_label;
}
function matches(s,row) {
    return systems.filter(t=>row.every(k=>t.profile[k]===s.profile[k])).length;
}
function canIdentify(s,n,start=0,row=[]) {
    if(row.length===n) return matches(s,row)===1;
    for(let i=start;i<axes.length;i++) if(canIdentify(s,n,i+1,[...row,axes[i]])) return true;
    return false;
}
const needFour=systems.filter(s=>!canIdentify(s,3));
assert.ok(needFour.every(s=>canIdentify(s,4)));
console.log('## Editorial trios\n');
console.log('All three answers carry equal weight within the trio. The first column of answers preserves the earlier one-to-one assignment. The last column counts full catalogue profiles sharing these three answers, including the system itself.\n');
table(['System','Previous pick','Second answer','Third answer','Profiles'],systems.map((s,i)=>
    [s.name,...trios[i].map(k=>title(i,k)),matches(s,trios[i])]));
console.log('All 44 selected combinations are distinct. '+systems.filter((s,i)=>matches(s,trios[i])===1).length+
    ' of these trios identify their system uniquely across the full profiles. Checking all 165 possible triples per profile, only '+
    needFour.map(s=>s.name).join(' and ')+' need a fourth answer for unique identification.\n');
console.log('## AI comparison\n');
console.log('DM stands for Dialectical Materialism. Leads include ties. Changed counts any difference in the winner set from equal weighting. Disjoint counts quizzes where no original winner remains. Direct agreement counts versions where a mean leader is also a most frequent direct selection.\n');
table(['Rule','DM mean leads','DM firsts','Changed means','Changed quizzes','Disjoint','Tied quizzes','Direct agreement'],tests.map(report));
console.log('### Mean leaders by version\n');
table(['Version','Equal weight','1⅓×','1.5×','2×','Most selected directly'],series.map((v,i)=>[models.find(m=>m.version===v.version).label,
    ...[baseline,modest,middle,strong].map(t=>t.means[i].map(name).join(' + ')),baseline.directs[i].map(name).join(' + ')]).sort((a,b)=>a[0].localeCompare(b[0],'en',{numeric:true})));

console.log('### Sensitivity around 1.5×\n');
const below=experiment('1.49×',49,100);
const above=experiment('1.51×',51,100);
function transitions(t) {
    const count=(before,after)=>baseline.sets.filter((r,i)=>before(r)&&after(t.sets[i])).length;
    const one=r=>r.length===1, many=r=>r.length>1;
    const lost=baseline.sets.filter((r,i)=>t.sets[i].every(x=>!r.includes(x))).length;
    return [t.label,count(many,one),count(one,many),t.sets.filter(many).length,lost];
}
table(['Weight','Ties resolved','Sole wins becoming ties','Total ties','No former winner remains'],
    [modest,below,middle,above,strong].map(transitions));

const sm=systems.findIndex(s=>s.id==='scientific-materialism');
const caught=middle.sets.filter((r,i)=>baseline.sets[i].length===1 && baseline.sets[i][0]===dm &&
    r.includes(dm) && r.includes(sm));
console.log('At 1.5×, Scientific Materialism joins a formerly sole Dialectical Materialism winner in ' +
    caught.length+' quizzes, including '+caught.filter(r=>r.length>2).length+' three-way tie.\n');
console.log('### All possible quiz profiles\n');
console.log('Each of the 4¹¹ possible answer patterns counts once. These figures describe the geometry of the scoring rule. They do not estimate the distribution of human responses.\n');
// Each T5 axis uses all four binary codes. A mask picks the six bits of
// the three designated axes for each system. XOR counts differing steps.
const codes=systems.map(s=>parseInt(axes.map(k=>scoring.code(k,s.profile[k])).join(''),2));
const masks=trios.map(row=>parseInt(axes.map(k=>row.includes(k)?'11':'00').join(''),2));
const limit=4**axes.length;
const bits=new Uint8Array(limit);
for(let i=1;i<limit;i++) bits[i]=bits[i>>1]+(i&1);
function allTies(label,base,extra) {
    let ties=0;
    for(let p=0;p<limit;p++) {
        let best=Infinity,tied=false;
        for(let j=0;j<codes.length;j++) {
            const diff=p^codes[j];
            const value=base*bits[diff]+extra*bits[diff&masks[j]];
            if(value<best) {best=value; tied=false;}
            else if(value===best) tied=true;
        }
        if(tied) ties++;
    }
    return [label,ties.toLocaleString('en-US'),(100*ties/limit).toFixed(2)+'%'];
}
table(['Weight','Profiles with tied leaders','Share'],[
    allTies('Equal weight',1,0),allTies('1⅓×',3,1),allTies('1.49×',100,49),
    allTies('1.5×',2,1),allTies('1.51×',100,51),allTies('2×',1,1)
]);
