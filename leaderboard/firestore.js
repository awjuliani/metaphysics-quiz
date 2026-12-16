'use strict';

// All paths are constructed by the service. The emulator can only target a
// loopback demo project. Cloud Run uses its own service identity, never a key.
const {edition, current} = require('../scripts/community');
const second = require('../js/community-v2');

function firestore(env = process.env) {
    const emulator = env.FIRESTORE_EMULATOR_HOST;
    const project = emulator ? 'demo-metaphysics-quiz' : env.LEADERBOARD_PROJECT;
    if (emulator ? !/^127\.0\.0\.1:\d{1,5}$/.test(emulator) :
        !env.K_SERVICE || !project || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project)) {
        throw new Error('Expected a loopback Firestore emulator or a configured Cloud Run project');
    }
    const host = emulator ? 'http://' + emulator : 'https://firestore.googleapis.com';
    // Managed backups restore to a new database. Only the operator can select it.
    const database = env.LEADERBOARD_DATABASE ?? '(default)';
    if (database !== '(default)' && !/^[a-z][a-z0-9-]{2,61}[a-z0-9]$/.test(database)) {
        throw new Error('Invalid leaderboard database');
    }
    const root = 'projects/' + project + '/databases/' + database + '/documents';
    const url = host + '/v1/' + root;
    let token, refreshAt = 0;

    async function authorization() {
        if (emulator) return 'Bearer owner';
        if (Date.now() >= refreshAt) {
            const response = await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token', {
                headers: {'Metadata-Flavor':'Google'}, signal: AbortSignal.timeout(3000), redirect:'error',
            });
            if (!response.ok) throw new Error('Service identity unavailable');
            const info = await response.json();
            if (!info.access_token || !Number.isFinite(info.expires_in)) throw new Error('Invalid service identity');
            token = info.access_token;
            refreshAt = Date.now() + (info.expires_in - 60) * 1000;
        }
        return 'Bearer ' + token;
    }

    async function request(suffix, body) {
        return fetch(url + suffix, {
            headers: {Authorization: await authorization(), 'Content-Type':'application/json'},
            method: body ? 'POST' : 'GET', body: body && JSON.stringify(body),
            signal: AbortSignal.timeout(5000), redirect:'error',
        });
    }

    // Each bounded document holds one JSON value. No queries or field indexes needed.
    function path(key, series = edition.series) {
        if (![edition.series, current.series, second.series].includes(series) ||
            !/^(totals|snapshot|receipts\/items\/[a-f0-9]{64}|research\/blocks\/\d{4}-\d\d)$/.test(key)) {
            throw new Error('Unknown community document');
        }
        return '/' + series + '/' + key;
    }

    async function read(key, series = edition.series) {
        const response = await request(path(key, series));
        const doc = await response.json();
        if (response.status === 404 && doc.error?.status === 'NOT_FOUND') return {key, series, value:null};
        if (!response.ok || !doc.updateTime) throw new Error('Community read failed');
        return {key, series, value:JSON.parse(doc.fields.payload.stringValue), version:doc.updateTime};
    }

    // Atomically compare every version read and apply every write, or none.
    async function commit(changes) {
        const writes = changes.map(({key, series, version, value}) => ({
            update: {name: root + path(key, series), fields: {payload: {stringValue: JSON.stringify(value)}}},
            currentDocument: version ? {updateTime:version} : {exists:false},
        }));
        const response = await request(':commit', {writes});
        const result = await response.json();
        if (response.ok && result.writeResults?.length === changes.length) return true;
        if (['ABORTED','FAILED_PRECONDITION','ALREADY_EXISTS'].includes(result.error?.status)) return false;
        throw new Error('Community commit failed');
    }

    return {read, commit};
}

module.exports = {firestore};
