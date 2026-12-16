// Loopback illustration only. Never read a journal or add mock runs to the publication manifest.
'use strict';
const {execFileSync} = require('node:child_process');
const systems = require('../data/v2/systems.json');
const {build} = require('./ai-v2');

function example() {
    const {schedule,catalogue} = JSON.parse(execFileSync(process.execPath, ['run-python.js', 'plan_study.py',
        '../studies/v2/preview.json', '--json'], {cwd:__dirname, encoding:'utf8'}));
    const models = ['Atlas 1','Atlas 2','Lyra 1','Orion 1'].map(label => {
        const [family, number] = label.toLowerCase().split(' ');
        const version = family + '-' + number;
        return {family, version, model:'example/' + version, label, releaseOrder:Number(number), releasedOn:null};
    });
    const series = models.map(({version}, i) => {
        const target = systems.find(s => s.id === ['platonism','aristotelianism','spinozism','deism'][i]);
        const runs = schedule.map(({order, replicate}) => {
            const answers = {...target.profile};
            for (const key of order.dimensions.slice(0, 3 + replicate % 5)) answers[key] = order.options[key][i];
            const system = replicate % 3 === 0 ? order.direct[i] : target.id;
            const explanation = 'Sample explanation for a simulated choice of ' + systems.find(s => s.id === system).name + '.';
            return {replicate, order, answers, evaluatedOn:'2026-12-15', exampleSystem:null,
                direct:{status:'valid',system,explanation}};
        });
        return {study:'v2-example', condition:'revised', version, revision:null, protocol:'revised-2',
            questionnaire:'v2', catalogue, origin:'simulation', runs};
    });
    return {...build(models, series), simulation:true};
}

module.exports = {example};
