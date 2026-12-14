// Copy only intended public files. Never serve the checkout or the model tools.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist');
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

if (process.argv.includes('--serve')) {
    const http = require('node:http');
    const types = { '.svg':'image/svg+xml', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.csv': 'text/csv' };
    http.createServer((req, res) => {
        const file = req.url.split('?')[0].slice(1) || 'index.html';
        if (!files.includes(file)) return res.writeHead(404).end();
        res.setHeader('Content-Type', types[path.extname(file)] + '; charset=utf-8');
        if (Object.hasOwn(generated, file)) return res.end(generated[file]);
        if (file === 'js/firebase-config.js') return res.end('// Local preview has no live statistics.');
        fs.readFile(path.join(root, file), (error, data) => {
            if (error) return res.writeHead(404).end();
            res.end(data);
        });
    }).listen(8765, '127.0.0.1', () => console.log('Preview at http://127.0.0.1:8765'));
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
    if (Object.hasOwn(generated, file)) fs.writeFileSync(target, generated[file]);
    else fs.copyFileSync(path.join(root, file), target);
}
