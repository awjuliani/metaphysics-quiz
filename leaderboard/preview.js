// Loopback preview only. Exercise the real request and receipt paths without credentials.
'use strict';
const {service} = require('./service');
const {handler} = require('./http');
const second = require('./second');

function memoryStore() {
    const docs = new Map();
    const path = ({key,series}) => series + '/' + key;
    return {
        async read(key, series) {
            const doc = docs.get(path({key,series}));
            return {key,series,value:doc ? structuredClone(doc.value) : null,version:doc?.version};
        },
        async commit(changes) {
            if (changes.some(c => docs.get(path(c))?.version !== c.version)) return false;
            for (const c of changes) docs.set(path(c), {version:(c.version || 0)+1,value:structuredClone(c.value)});
            return true;
        },
    };
}

function preview(port) {
    const api = service({store:memoryStore(), v2Enabled:true});
    return handler({v2:api.v2}, 'http://127.0.0.1:' + port);
}

// Read-only illustration, disconnected from the local submission store.
function example() {
    const dimensions = require('../data/v2/dimensions.json');
    const systems = require('../data/v2/systems.json');
    let seed = 37;
    const random = n => Math.floor(((seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 2**32) * n);
    const state = second.empty();
    for (let i = 0; i < 420; i++) {
        const start = systems[random(systems.length)];
        const answers = {...start.profile};
        for (const dim of dimensions) if (random(10) < 5) answers[dim.id] = dim.options[random(4)].value;
        second.add(state,answers,'2026-12-15',i % 3 === 0 ? start.id : undefined);
    }
    return second.project(state);
}
module.exports = {memoryStore, preview, example};
