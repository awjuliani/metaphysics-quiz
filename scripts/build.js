// Copy only intended public files. Never serve the checkout or the model tools.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist');
const {version, communityApi} = require('../release.json');
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Invalid site version');
if (communityApi !== 'https://leaderboard-736259782868.us-central1.run.app/v1') throw new Error('Unexpected community endpoint');
// Local servers never target the hosted service. Only the Pages build uses it.
const serve = process.argv.includes('--serve');
const preview = serve && process.argv.includes('--community');
const api = serve ? (preview ? 'http://127.0.0.1:8787/v1' : null) : communityApi;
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
        const text = fs.readFileSync(source, 'utf8').replaceAll('__SITE_VERSION__', version);
        return api && file.endsWith('.html')
            ? text.replace('</head>', '<meta name="community-api" content="' + api + '"></head>')
            : text;
    }
    return fs.readFileSync(source);
}

if (serve) {
    const http = require('node:http');
    const secondEdition = process.argv.includes('--v2');
    const v2 = (secondEdition || process.argv.includes('--test')) && require('./preview-v2');
    const port = secondEdition ? 8768 : preview ? 8767 : process.argv.includes('--test') ? 8766 : 8765;
    const types = { '.svg':'image/svg+xml', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.csv': 'text/csv' };
    const site = http.createServer((req, res) => {
        const route = req.url.split('?')[0].slice(1);
        if (v2 && route === 'v2') return res.writeHead(302, {Location: '/v2/'}).end();
        const second = v2 && route.startsWith('v2/');
        const file = (second ? route.slice(3) : route) || 'index.html';
        if (!(second ? v2.files : files).includes(file)) return res.writeHead(404).end();
        res.setHeader('Content-Type', types[path.extname(file)] + '; charset=utf-8');
        try {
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

fs.mkdirSync(out, {recursive: true});
for (const file of fs.readdirSync(out, {recursive: true})) {
    if (!['css', 'data', 'js', ...files].includes(file) || fs.lstatSync(path.join(out, file)).isSymbolicLink()) {
        throw new Error(`Unexpected item in dist: ${file}. Use a clean build directory.`);
    }
}
for (const file of files) {
    const target = path.join(out, file);
    fs.mkdirSync(path.dirname(target), {recursive: true});
    fs.writeFileSync(target, contents(file));
}
