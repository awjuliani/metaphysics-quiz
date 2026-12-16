'use strict';
const {createServer} = require('node:http');
const {readFileSync} = require('node:fs');
const {firestore} = require('./firestore');
const {service, reviewedPolicy} = require('./service');
const {enumerate} = require('../scripts/community');

// Keep the original Pages origin working for open tabs during the move.
const siteOrigins = Object.freeze(['https://metaphysicsquiz.com', 'https://awjuliani.github.io']);

function handler(api, origin, maxPosts = 60) {
    const allowed = new Set(Array.isArray(origin) ? origin : [origin]);
    for (const site of allowed) {
        if (new URL(site).origin !== site) throw new Error('Expected an exact site origin');
    }
    // A small burst limit per process before database access. The shared daily
    // limit in the transaction applies across processes and restarts.
    let minute = -1, posts = 0;
    return async (req, res) => {
        const reply = (code, data) => {
            res.writeHead(code, {'Content-Type':'application/json', 'Cache-Control':'no-store',
                'X-Content-Type-Options':'nosniff'});
            res.end(JSON.stringify(data));
        };
        const status = (code, status) => reply(code, {status});
        const path = /^\/(v1|v2)\/(resolve|leaderboard|contributions)$/.exec(req.url);
        if (!path) return status(404,'unknown');
        const target = path[1] === 'v2' ? api.v2 : api;
        if (!target) return status(404,'unknown');
        const resolve = path[2] === 'resolve';
        const read = path[2] === 'leaderboard';
        res.setHeader('Vary','Origin');
        if (allowed.has(req.headers.origin)) {
            res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
        } else if (!read || req.headers.origin) return status(403,'forbidden');
        if (req.method === 'OPTIONS') {
            res.writeHead(204, {'Access-Control-Allow-Methods':read ? 'GET' : 'POST',
                'Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600'});
            return res.end();
        }
        if (req.method !== (read ? 'GET' : 'POST')) return status(405,'method');
        try {
            if (read) return reply(200, await target.leaderboard());
            const current = Math.floor(Date.now()/60000);
            if (current !== minute) { minute = current; posts = 0; }
            if (++posts > maxPosts) return status(429,'limited');
            if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
                return status(415,'invalid');
            }
            const chunks = [];
            let size = 0;
            for await (const chunk of req) {
                size += chunk.length;
                if (size > 2048) return status(413,'invalid');
                chunks.push(chunk);
            }
            let body;
            try { body = JSON.parse(Buffer.concat(chunks).toString()); }
            catch { return status(400,'invalid'); }
            const outcome = await target.submit(body, resolve);
            const codes = {accepted:200, cancelled:200, invalid:400, paused:503, limited:429, busy:503};
            return status(codes[outcome], outcome);
        } catch {
            // A timeout can happen after a commit. Clients retain their receipt.
            return status(503,'unavailable');
        }
    };
}

function server(api, origin, maxPosts) {
    return createServer({requestTimeout:10000, headersTimeout:10000}, handler(api, origin, maxPosts));
}

// Reuse the immutable set of attainable winning combinations across service instances.
let currentGroups;
function configuredService(env, groups = enumerate(), now) {
    currentGroups ??= enumerate(require('../scripts/catalogue-v1.9').catalogue());
    const file = env.LEADERBOARD_ESTIMATE_FILE;
    const checksum = env.LEADERBOARD_ESTIMATE_SHA256;
    if ((file !== undefined || checksum !== undefined) && (!file || !checksum)) {
        throw new Error('An estimate requires both a file and its checksum');
    }
    const policy = file ? reviewedPolicy(readFileSync(file), checksum) : undefined;
    return service({store:firestore(env), groups, currentGroups, policy, now, enabled:env.LEADERBOARD_WRITES === 'enabled',
        v2Enabled:env.LEADERBOARD_WRITES === 'v2',
        dailyLimit:Number(env.LEADERBOARD_DAILY_LIMIT ?? 500)});
}

if (require.main === module) {
    const env = process.env;
    const local = !!env.FIRESTORE_EMULATOR_HOST;
    const origin = local ? 'http://127.0.0.1:8767' : siteOrigins;
    const api = configuredService(env);
    server(api, origin).listen(Number(env.PORT || 8787), local ? '127.0.0.1' : '0.0.0.0');
}

module.exports = {server, handler, configuredService, siteOrigins};
