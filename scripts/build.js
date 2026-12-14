// Copy only intended public files. Never serve the checkout or the model tools.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist');
const {version} = require('../release.json');
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Invalid site version');
const generated = require('./ai-publication').publicFiles();
const files = [
    ...Object.keys(generated), 'css/ai-results.css',
    'js/catalogue.js', 'js/explore.js', 'js/compare.js', 'js/contribute.js',
    'index.html', 'compare.html', 'dimensions.html', 'explore.html', 'improve.html', 'contribute.html',
    'leaderboard.html', 'llm_results.html', 'map.html', 'quiz.html', 'css/style.css',
    'data/batch_results.json', 'data/dimensions.json', 'data/systems.json', 'data/systems_map.json', 'data/map-v1.3.json',
    'orbit.svg', 'js/emanation.js', 'js/share.js', 'js/counting.js', 'js/data-loader.js', 'js/distance-calc.js', 'js/firebase-config.js', 'js/ai-data.js', 'js/llm_results.js',
    'js/guide.js', 'js/map.js', 'js/quiz.js', 'js/stats.js', 'js/theme.js', 'js/utils.js'
];

// Use the same transformation for the development server and the Pages build.
function contents(file) {
    if (Object.hasOwn(generated, file)) return generated[file];
    const source = path.join(root, file);
    if (file.endsWith('.html') || file === 'js/contribute.js') {
        return fs.readFileSync(source, 'utf8').replaceAll('__SITE_VERSION__', version);
    }
    return fs.readFileSync(source);
}

if (process.argv.includes('--serve')) {
    const http = require('node:http');
    const port = process.argv.includes('--test') ? 8766 : 8765;
    const types = { '.svg':'image/svg+xml', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.csv': 'text/csv' };
    http.createServer((req, res) => {
        const file = req.url.split('?')[0].slice(1) || 'index.html';
        if (!files.includes(file)) return res.writeHead(404).end();
        res.setHeader('Content-Type', types[path.extname(file)] + '; charset=utf-8');
        if (file === 'js/firebase-config.js') return res.end('// Local preview has no live statistics.');
        try {
            res.end(contents(file));
        } catch {
            res.writeHead(404).end();
        }
    }).listen(port, '127.0.0.1', () => console.log('Preview at http://127.0.0.1:' + port));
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
