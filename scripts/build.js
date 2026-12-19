// Copy only intended public files. Never serve the checkout or the model tools.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const {createHash} = require('node:crypto');
const rehearsal = process.argv.includes('--rehearse');
const out = path.join(root, rehearsal ? 'release-artifacts/rehearsal/site' : 'dist');
const {version, communityApi, archive: first} = require('../release.json');
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Invalid site version');
if (communityApi !== 'https://leaderboard-736259782868.us-central1.run.app/v2') throw new Error('Unexpected community endpoint');
// Local servers never target the hosted service. Only the Pages build uses it.
const serve = process.argv.includes('--serve');
const archiveOnly = process.argv.includes('--archive-v1');
const preview = serve && process.argv.includes('--community');
const api = preview ? 'http://127.0.0.1:8787/v1' : null;
const generated = require('./ai-publication').publicFiles();
Object.assign(generated, require('./catalogue-v1.9').publicCatalogue());
const files = [
    ...Object.keys(generated), 'css/ai-results.css',
    'js/catalogue.js', 'js/explore.js', 'js/compare.js', 'js/contribute.js',
    'index.html', 'compare.html', 'dimensions.html', 'explore.html', 'improve.html', 'contribute.html',
    'leaderboard.html', 'llm_results.html', 'map.html', 'quiz.html', 'css/style.css',
    'data/first-matches-v1.json', 'data/batch_results.json', 'data/dimensions.json', 'data/systems.json', 'data/systems_map.json', 'data/map-v1.3.json',
    'data/editorial-v1.9.json',
    'orbit.svg', 'js/emanation.js', 'js/share.js', 'js/counting.js', 'js/data-loader.js', 'js/distance-calc.js', 'js/firebase-config.js', 'js/ai-data.js', 'js/llm_results.js',
    'js/guide.js', 'js/community-client.js', 'js/map.js', 'js/quiz.js', 'js/stats.js', 'js/theme.js', 'js/utils.js'
];

// Use the same transformation for the development server and the Pages build.
function contents(file) {
    if (Object.hasOwn(generated, file)) return generated[file];
    const source = path.join(root, file);
    if (file.endsWith('.html') || file === 'js/contribute.js') {
        const text = fs.readFileSync(source, 'utf8').replaceAll('__SITE_VERSION__', first.version);
        return api && file.endsWith('.html')
            ? text.replace('</head>', '<meta name="community-api" content="' + api + '"></head>')
            : text;
    }
    return fs.readFileSync(source);
}

const archive = require('./archive-v1');
function readSnapshot() {
    return process.env.QUIZ_V1_SNAPSHOT && archive.snapshot(fs.readFileSync(process.env.QUIZ_V1_SNAPSHOT));
}

if (archiveOnly) {
    const frozen = readSnapshot();
    if (!frozen) throw Error('Set QUIZ_V1_SNAPSHOT to the final v1 public leaderboard JSON');
    const dest = path.join(root, 'release-artifacts/v2/v1');
    for (const file of files) {
        const target = path.join(dest, file);
        fs.mkdirSync(path.dirname(target), {recursive:true});
        fs.writeFileSync(target, file.endsWith('.html') ? archive.page(contents(file), '../', true) : contents(file));
    }
    fs.writeFileSync(path.join(dest, 'data/final-board.json'), frozen);
    console.log('First edition staged at ' + dest);
    return;
}

if (serve) {
    const http = require('node:http');
    const secondEdition = process.argv.includes('--v2');
    const v2 = (secondEdition || process.argv.includes('--test')) && require('./preview-v2').preview;
    const port = secondEdition ? 8768 : preview ? 8767 : process.argv.includes('--test') ? 8766 : 8765;
    const localBoard = v2 && require('../leaderboard/preview').preview(port);
    const frozen = v2 && readSnapshot();
    const types = { '.svg':'image/svg+xml', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.csv': 'text/csv',
        '.txt': 'text/plain', '.xml': 'application/xml' };
    const site = http.createServer((req, res) => {
        const route = req.url.split('?')[0].slice(1);
        if (v2 && /^v2\/(leaderboard|contributions|resolve)$/.test(route)) return localBoard(req, res);
        if (v2 && ['v1','v2'].includes(route)) return res.writeHead(302, {Location: '/' + route + '/' + req.url.slice(route.length+1)}).end();
        const second = v2 && route.startsWith('v2/');
        const archived = v2 && route.startsWith('v1/');
        const file = (second || archived ? route.slice(3) : route) || 'index.html';
        if (archived && frozen && file === 'data/final-board.json') {
            res.setHeader('Content-Type','application/json');
            return res.end(frozen);
        }
        if (!(second ? v2.files : files).includes(file)) return res.writeHead(404).end();
        res.setHeader('Content-Type', file.endsWith('.jpg') ? 'image/jpeg' : types[path.extname(file)] + '; charset=utf-8');
        try {
            if (archived && file.endsWith('.html')) {
                return res.end(archive.page(contents(file), '../v2/', !!frozen));
            }
            res.end(second ? v2.contents(file) : contents(file));
        } catch {
            res.writeHead(404).end();
        }
    });
    const listen = () => site.listen(port, '127.0.0.1', () => console.log('Preview at http://127.0.0.1:' + port + (secondEdition ? '/v2/' : '/')));
    if (preview) require('../leaderboard/emulator').preview().then(listen);
    else listen();
    return;
}

// A working-tree rehearsal never supplies the public snapshot or writes dist/.
const v2 = require('./preview-v2');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function finalBoard() {
    if (rehearsal) return archive.snapshot(JSON.stringify(require('./release/board').rehearsalBoard()));
    if (!/^[0-9a-f]{64}$/.test(first.snapshotSha256)) {
        throw Error('Pin the final v1 leaderboard before publishing. For offline checks use npm run release:rehearse.');
    }
    const bytes = fs.readFileSync(path.join(root, 'data/final-board-v1.json'));
    return archive.pinnedSnapshot(bytes, first.snapshotSha256);
}
const board = finalBoard();
const payload = new Map();
for (const file of v2.files) payload.set(file, v2.contents(file));
for (const file of files) {
    const data = contents(file);
    payload.set('v1/' + file, file.endsWith('.html') ? archive.page(data, '../', true) : data);
    // Existing public data citations still resolve. The new UI only reads ai-v2.
    if (file.startsWith('data/ai-v1')) payload.set(file, data);
}
payload.set('v1/data/final-board.json', board);

// Packaging replays this exact allowlist from HEAD and compares every byte.
if (process.argv.includes('--checksums')) {
    console.log(JSON.stringify(Object.fromEntries([...payload].map(([file, data]) => [file, hash(data)]))));
    return;
}
const allowed = new Set(payload.keys());
for (const file of payload.keys()) {
    for (let dir = path.dirname(file); dir !== '.'; dir = path.dirname(dir)) allowed.add(dir);
}
fs.mkdirSync(out, {recursive: true});
if (fs.lstatSync(out).isSymbolicLink()) throw Error('Unexpected output symlink');
for (const file of fs.readdirSync(out, {recursive: true})) {
    const stat = fs.lstatSync(path.join(out, file));
    if (!allowed.has(file) || (payload.has(file) ? !stat.isFile() || stat.nlink !== 1 : !stat.isDirectory())) {
        throw new Error(`Unexpected item in ${out}: ${file}. Use a clean build directory.`);
    }
}
for (const [file, data] of payload) {
    const target = path.join(out, file);
    fs.mkdirSync(path.dirname(target), {recursive: true});
    fs.writeFileSync(target, data);
}
console.log(`${payload.size} public files in ${out}${rehearsal ? ' (rehearsal only)' : ''}`);
