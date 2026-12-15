// Research only. Preserve the ballots and explore what changes if an open placement is resolved.
'use strict';
const {reviewers,keyed} = require('../classification/classify');
const {summary} = require('../classification/compare');
const {systems,questions,returning,load} = require('./classify');
const {compare} = require('./compare');

function distance(a,b) {
    if(!a||!b) throw Error('Missing answer');
    if(a===b) return 0;
    if(a==='Neither'||b==='Neither') return 1;
    return a==='Both'||b==='Both' ? .5 : 1;
}
const sumDistance=(x,y,skip=[])=>x.reduce((sum,a,i)=>sum+(skip.includes(i)?0:distance(a,y[i])),0);
const pairs=list=>list.flatMap((a,i)=>list.slice(i+1).map(b=>[a,b]));
const same=(a,b)=>a.length===b.length && a.every((v,i)=>v===b[i]);
function profiles(rows){
    return systems.map(({id,name})=>{
        const cells=questions.map(q=>rows.find(r=>r.id===id&&r.axis===q.id));
        const x=cells.map(r=>r.majority);
        const variants=x.reduce((partial,v,i)=>partial.flatMap(a=>
            (v?[v]:questions[i].options.map(o=>o.label)).map(b=>[...a,b])),[[]]);
        return {id,name,x,cells,variants};
    }).sort((a,b)=>a.name.localeCompare(b.name,'en'));
}
// Fix each possible answer vector for the focal system. Other systems vary independently.
// A candidate can tie for nearest if its minimum distance beats or equals all other maxima.
// It must be nearest (possibly tied) if its maximum distance is <= every other minimum.
function neighbors(s,all){
    const others=all.filter(t=>t!==s);
    const always=new Set(others.map(t=>t.name)), possible=new Set();
    for(const x of s.variants){
        const ranges=others.map(({name,variants})=>{
            const ds=variants.map(y=>sumDistance(x,y));
            return {name,lo:Math.min(...ds),hi:Math.max(...ds)};
        });
        for(const t of ranges){
            if(ranges.every(u=>u===t||t.lo<=u.hi))possible.add(t.name);
            if(ranges.some(u=>u!==t&&u.lo<t.hi))always.delete(t.name);
        }
    }
    return {always:[...always],sometimes:[...possible].filter(name=>!always.has(name)).sort()};
}
function nearest(s,all,skip=[]){
    const others=all.filter(t=>t!==s);
    const ds=others.map(t=>sumDistance(s.x,t.x,skip));
    return others.filter((_,i)=>ds[i]===Math.min(...ds)).map(t=>t.name);
}
function correlations(all){
    return pairs(questions.map((_,i)=>i)).map(([i,j])=>{
        const subset=all.filter(s=>s.x[i]&&s.x[j]);
        const ds=pairs(subset).map(([a,b])=>[distance(a.x[i],b.x[i]),distance(a.x[j],b.x[j])]);
        const mean=fn=>ds.reduce((v,[x,y])=>v+fn(x,y),0)/ds.length;
        const a=mean(x=>x), b=mean((x,y)=>y);
        const sd=Math.sqrt(mean(x=>(x-a)**2)*mean((x,y)=>(y-b)**2));
        return {a:questions[i].id,b:questions[j].id,n:subset.length,r:sd?mean((x,y)=>(x-a)*(y-b))/sd:null};
    }).sort((a,b)=>b.r-a.r);
}
const title=id=>id[0].toUpperCase()+id.slice(1);
const un=r=>r.verdict==='unanimous';
const votes=r=>Object.values(r.votes);
const label=v=>v.pick?v.pick+(v.status==='fit'?' ✓':' ~'):'— '+v.status;
const codes={unanimous:'3',majority:'2–1',twoWithAbstention:'2–0',split:'1–1–1',unresolved:'open'};
function table(head,data){
    const line=row=>'| '+row.join(' | ')+' |';
    console.log([line(head),line(head.map(()=> '---')),...data.map(line)].join('\n')+'\n');
}
function report(result){
    const {rows,digest}=result, fresh=rows.filter(r=>r.round==='T5');
    const all=profiles(rows), complete=all.filter(s=>s.x.every(Boolean));
    const joined=all.filter(s=>s.x[9]&&s.x[10]);
    const group=(key,rr)=>{
        const d=summary(rr);
        return [key,d.total,d.unanimous,d.allClear,rr.filter(r=>un(r)&&!r.clearSupport).length,d.majority,d.twoWithAbstention,d.split,d.unresolved];
    };
    const added=all.filter(s=>!returning.has(s.id));
    console.log(`# T5 voting register

[Findings](findings.md) · [Questions](../t5.md) · [Review method](instructions.md)

Generated from the original ballots and supplements using \`node register.js > register.md\`. Round digest \`${digest}\`.

A ✓ marks a clear fit, ~ a partial fit and — an abstention. Both fit types cast one vote. Neither is a substantive answer. A lead requires two votes. The 2–0 column means two votes plus one abstention. Open means insufficient votes with no lead. All clear and all partial are subsets of unanimity.

## Agreement
`);
    table(['Group','N','3','All clear','All partial','2–1','2–0','1–1–1','Open'],[
        group('Carried from T4',rows.filter(r=>r.round==='T4')),
        group('New questions on returning systems',fresh.filter(r=>returning.has(r.id))),
        group('Six additions',fresh.filter(r=>!returning.has(r.id))),
        group('All fresh judgments',fresh),group('Combined',rows),
        ...questions.map(q=>group(title(q.id),rows.filter(r=>r.axis===q.id))),
        ...added.map(s=>group(s.name,s.cells))
    ]);
    table(['Reviewers','Equal fresh votes','Comparable fresh votes','Agreement'],pairs(reviewers).map(([a,b])=>{
        const common=fresh.filter(r=>r.votes[a].pick&&r.votes[b].pick);
        const agree=common.filter(r=>r.votes[a].pick===r.votes[b].pick).length;
        return [title(a)+' and '+title(b),agree,common.length,(100*agree/common.length).toFixed(1)+'%'];
    }));
    console.log('## Coverage and overlap\n');
    table(['Dimension','First pole','Second pole','Both','Neither','Missing lead'],questions.map((q,i)=>[
        title(q.id),...q.options.map(({label},j)=>(j<2?label+' · ':'')+all.filter(s=>s.x[i]===label).length),all.filter(s=>!s.x[i]).length]));
    console.log('Goodness down the rows and Harmony across the columns. Only systems with two leading answers count.\n');
    table(['Goodness',...questions[10].options.map(o=>o.label)],questions[9].options.map(({label})=>[
        label,...questions[10].options.map(o=>joined.filter(s=>s.x[9]===label&&s.x[10]===o.label).length)]));
    console.log('Order means Order or Both on Goodness. Accord means Harmony or Both on Harmony. The first row uses leading answers. The reviewer rows use each reviewer’s own nonmissing votes.\n');
    table(['Votes','Systems','Order and accord','Order only','Accord only','Neither'],['Leading',...reviewers].map(k=>{
        const codes=all.map(s=>[9,10].map(i=>k==='Leading'?s.x[i]:s.cells[i].votes[k].pick))
            .filter(x=>x.every(Boolean)).map(([g,h])=>2*Number(['Both','Order'].includes(g))+Number(['Both','Harmony'].includes(h)));
        return [title(k),codes.length,...[3,2,1,0].map(c=>codes.filter(x=>x===c).length)];
    }));
    console.log('Strongest correlations between patterns of Jaccard distances among the 55 dimension pairs. Each row uses all unordered pairs within the systems with two leading answers. The final column uses the same 32 complete profiles throughout. These are descriptive Pearson correlations. System pairs share endpoints.\n');
    const fixed=correlations(complete);
    table(['First','Second','Systems','r','Complete only'],correlations(all).slice(0,10).map(({a,b,n,r})=>[
        title(a),title(b),n,r.toFixed(3),fixed.find(v=>v.a===a&&v.b===b).r.toFixed(3)]));
    console.log('## Profile checks\n');
    const pp=pairs(all);
    const differences=([a,b])=>a.cells.filter((r,i)=>r.majority&&b.x[i]&&r.majority!==b.x[i]);
    const strong=([a,b])=>a.cells.filter((r,i)=>un(r)&&un(b.cells[i])&&r.majority!==b.x[i]);
    console.log(`${complete.length} complete profiles. ${new Set(complete.map(s=>JSON.stringify(s.x))).size} distinct complete vectors. ${pp.filter(pair=>strong(pair).length).length}/${pp.length} pairs have at least one difference where both placements are unanimous. Pairs with no difference on their mutually resolved first nine dimensions follow.\n`);
    table(['First','Second','Differences','Missing lead on either side'],pp.filter(pair=>differences(pair).every(r=>['goodness','harmony'].includes(r.axis))).map(([a,b])=>[
        a.name,b.name,differences([a,b]).map(r=>title(r.axis)).join(', ')||'None',
        a.cells.filter((r,i)=>!r.majority||!b.x[i]).map(r=>title(r.axis)).join(', ')||'None']));
    table(['Addition','Peers with a unanimous distinction','Peers with a majority distinction'],added.map(s=>{
        const peers=pp.filter(pair=>pair.includes(s));
        return [s.name,peers.filter(pair=>strong(pair).length).length,peers.filter(pair=>differences(pair).length).length];
    }));
    const head=['System','Dimension',...reviewers.map(title)];
    const ballot=r=>[r.name,title(r.axis),...votes(r).map(label)];
    console.log('## No leading label\n');
    table([...head,'Round'],rows.filter(r=>!r.majority).sort((a,b)=>b.round.localeCompare(a.round)).map(r=>[...ballot(r),r.round]));
    console.log('## Fresh decisions with one clear dissent and two partial supporters\n');
    table(head,fresh.filter(r=>r.verdict==='majority'&&!r.clearSupport&&votes(r).some(v=>v.status==='fit')).map(ballot));
    console.log('## Sensitivity of nearest neighbors\n\nFor the complete subset only, omit the indicated questions and compare all closest ties with the full eleven. A change can be a gain or loss of a tie.\n');
    table(['Omitted','Changed','Systems'],[[9],[10],[9,10]].map(skip=>{
        const changed=complete.filter(s=>!same(nearest(s,complete),nearest(s,complete,skip)));
        return [skip.map(i=>title(questions[i].id)).join(' and '),changed.length,changed.map(s=>s.name).join(', ')];
    }));
    const ranges=all.map(s=>({name:s.name,...neighbors(s,all)}));
    console.log(`Across all 44, ${ranges.filter(r=>r.always.length).length} have a guaranteed neighbor and ${ranges.filter(r=>!r.sometimes.length).length} have a fixed nearest set. Hold two-vote leads fixed and let each open answer range independently over all four labels. Include all ties. Sometimes lists only additional possible neighbors. This is a sensitivity check, not a classification of missing votes.\n`);
    table(['System','Always among nearest','Sometimes among nearest'],ranges.map(r=>[r.name,r.always.join(', ')||'—',r.sometimes.join(', ')||'—']));
    console.log('## All 484 placements\n\nThe last column counts supporters of the leading label reporting checked references, including checks from the earlier session. This is self-reported coverage.\n');
    for(const s of all){
        console.log('### '+s.name+'\n');
        table(['Dimension','Round',...reviewers.map(title),'Vote','Leading label','Checked'],s.cells.map(r=>[
            title(r.axis),r.round,...votes(r).map(label),codes[r.verdict],r.majority||'—',r.majority?r.checkedSupport:'—']));
    }
}
module.exports={profiles,distance,sumDistance,neighbors,nearest,correlations};
if(require.main===module) report(compare(keyed(reviewers,load)));
