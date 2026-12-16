// Offline packet. No dependency on previous reviews or experimental rankings.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const dimensions = require('../../../../data/v2/dimensions.json');
const systems = require('../../../../studies/v2/original/systems.json');
const explanations = require('../../../../studies/v2/original/explanations.json');
const protocol = 'T5-cornerstones-1';
const reviewers = ['codex','claude','gemini'];
const hash = x => createHash('sha256').update(JSON.stringify(x)).digest('hex');
const digest = hash([dimensions,systems,explanations]);
assert.equal(digest,'7a21397cef8987f2c4e38f180bfd0718566858d141d3d92c59aacac084d60956',
    'The input catalogue has changed. Use the original packet for this round.');
const axes = dimensions.map(d => d.id);

function file(id) {
    assert(reviewers.includes(id),'Choose codex, claude or gemini');
    return path.join(__dirname,'responses',id+'.json');
}

function order(items,id,section) {
    const key = item => hash([protocol,digest,id,section,item.id || item.value]);
    return [...items].sort((a,b)=>key(a).localeCompare(key(b),'en'));
}

function read(id,first,last) {
    assert(Number.isInteger(first) && Number.isInteger(last) &&
        first >= 1 && first <= last && last <= systems.length,'Use an inclusive range within 1–44');
    return order(systems,id,'systems').slice(first-1,last).map((s,i)=>{
        const lines = [`# ${first+i}. ${s.name} [${s.id}]`,s.description,'Reading · '+s.primary_source];
        for (const d of order(dimensions,id,s.id)) {
            const option = d.options.find(o=>o.value===s.profile[d.id]);
            const entry = explanations[s.id][d.id];
            assert.equal(entry.value,option.value);
            lines.push(`[${d.id}] ${d.question} → ${option.label} ${entry.why}`);
        }
        return lines.join('\n');
    }).join('\n\n');
}

function glossary(id) {
    return order(dimensions,id,'glossary').map(d=>[
        `[${d.id}] ${d.question}`,d.help,
        ...order(d.options,id,d.id).map(o=>o.profile_label+' · '+o.label)
    ].join('\n')).join('\n\n');
}

function template(id) {
    const rows = order(systems,id,'systems').map(s=>[s.id,{
        ranked:Array.from({length:3},()=>({dimension:'',why:''})),
        centralCount:null,fourth:null,concern:null
    }]);
    return {protocol,digest,reviewer:id,model:'',exposure:'',systems:Object.fromEntries(rows)};
}

function fields(obj,expected,label) {
    assert(obj && typeof obj==='object' && !Array.isArray(obj),label+' must be an object');
    assert.deepEqual(Object.keys(obj).sort(),[...expected].sort(),label+' has missing or extra fields');
}

function sentence(value,label) {
    assert(typeof value==='string' && value.trim() && value.trim().split(/\s+/).length<=25,
        label+' needs 1–25 words');
}

function validate(data,id) {
    fields(data,Object.keys(template(id)),'Response');
    assert.equal(data.protocol,protocol,'Incorrect protocol');
    assert.equal(data.digest,digest,'Incorrect catalogue digest');
    assert.equal(data.reviewer,id,'Wrong reviewer');
    for(const k of ['model','exposure']) assert(typeof data[k]==='string' && data[k].trim(),'Fill in '+k);
    fields(data.systems,systems.map(s=>s.id),'System list');
    let flagged=0, runnersUp=0;
    for(const {id:sid} of systems) {
        const row=data.systems[sid];
        fields(row,['ranked','centralCount','fourth','concern'],sid);
        assert(Array.isArray(row.ranked) && row.ranked.length===3,sid+' needs three ranked choices');
        const seen=new Set();
        for(const [i,pick] of row.ranked.entries()) {
            const label=sid+' rank '+(i+1);
            fields(pick,['dimension','why'],label);
            assert(axes.includes(pick.dimension) && !seen.has(pick.dimension),label+' needs a distinct dimension ID');
            seen.add(pick.dimension);
            sentence(pick.why,label+' reason');
        }
        assert(Number.isInteger(row.centralCount) && row.centralCount>=0 && row.centralCount<=3,
            sid+' needs centralCount from 0 to 3');
        if(row.centralCount<3) {
            sentence(row.concern,sid+' concern');
            flagged++;
        } else assert.equal(row.concern,null,sid+' concern must be null when all three qualify');
        if(row.fourth!==null) {
            assert(axes.includes(row.fourth) && !seen.has(row.fourth),sid+' fourth needs a different dimension ID or null');
            runnersUp++;
        }
    }
    return {reviewer:id,valid:true,systems:systems.length,ranked:systems.length*3,flagged,runnersUp};
}

function main([cmd,id,...args]) {
    if(cmd==='status' && !id) {
        for(const reviewer of reviewers) {
            if(!fs.existsSync(file(reviewer))) console.log(reviewer,'missing');
            else try {main(['check',reviewer]);}
            catch(error) {console.error(reviewer,error.message);process.exitCode=1;}
        }
        return;
    }
    const output=file(id);
    if(cmd==='read' && args.length===2) return console.log(read(id,Number(args[0]),Number(args[1])));
    assert(!args.length,'Unexpected arguments');
    if(cmd==='glossary') return console.log(glossary(id));
    if(cmd==='start') {
        if(fs.existsSync(output)) return console.log('Existing response preserved',output);
        fs.mkdirSync(path.dirname(output),{recursive:true});
        fs.writeFileSync(output,JSON.stringify(template(id),null,2)+'\n',{flag:'wx'});
        return console.log('Created',output);
    }
    if(cmd==='check') return console.log(JSON.stringify(validate(JSON.parse(fs.readFileSync(output,'utf8')),id)));
    throw Error('Use start ID, read ID FIRST LAST, glossary ID, check ID or status');
}
module.exports={reviewers,template,validate,read,glossary};
if(require.main===module) try {main(process.argv.slice(2));}
catch(error) {console.error(error.message);process.exitCode=1;}
