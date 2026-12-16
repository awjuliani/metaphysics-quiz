// Only the loopback development server mounts this edition. Never inherit the
// v1 contribution endpoint, study exports or archive data in the new quiz.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
let projection, aiFiles;
const files = [
    'index.html', 'quiz.html', 'improve.html', 'dimensions.html', 'explore.html',
    'map.html', 'compare.html', 'contribute.html', 'orbit.svg', 'css/style.css', 'css/v2.css',
    'js/theme.js', 'js/emanation.js', 'js/data-loader.js', 'js/catalogue.js', 'js/scoring-v2.js',
    'js/utils.js', 'js/quiz.js', 'js/share.js', 'js/guide.js', 'js/explore.js', 'js/compare.js',
    'js/contribute.js', 'js/map.js', 'data/v2/dimensions.json', 'data/v2/systems.json',
    'data/v2/explanations.json', 'data/v2/cornerstones.json', 'data/v2/map.json', 'leaderboard.html', 'js/leaderboard.js',
    'llm_results.html', 'css/ai-results.css', 'js/ai-data.js', 'js/llm_results.js', 'js/perspectives.js',
    'data/ai-v2.json', 'data/ai-v2.csv',
    'js/community-client.js', 'js/community-v2.js', 'data/example-board.json'
];
const templates = new Set(['llm_results.html', 'js/perspectives.js', 'improve.html', 'quiz.html', 'js/guide.js', 'leaderboard.html', 'js/leaderboard.js']);

function contents(file) {
    if (!files.includes(file)) throw new Error('Unknown preview path');
    if (file === 'data/ai-v2.json' || file === 'data/ai-v2.csv') {
        if (!aiFiles) {
            const report = require('./ai-v2').published();
            const preview = report.series.length ? report : require('./preview-ai-v2').example();
            aiFiles = require('./ai-archive').archiveFiles(preview, 'ai-v2');
        }
        return aiFiles[file];
    }
    if (file === 'data/example-board.json') return JSON.stringify(require('../leaderboard/preview').example());
    if (file === 'data/v2/map.json') {
        projection ??= require('./map-v2').project();
        const {systems, points, display, links} = projection;
        return JSON.stringify({
            // The site camera uses a 180-unit span with positive y pointing up.
            points: Object.fromEntries(systems.map(({id}, i) => [id, [180 * points[i][0], -180 * points[i][1]]])),
            links: links.map(({from, to, mutual}) => [systems[from].id, systems[to].id, mutual]),
            display
        });
    }
    const source = path.join(root, templates.has(file) ? 'v2' : '', file);
    if (!file.endsWith('.html') && file !== 'js/contribute.js') return fs.readFileSync(source);
    let template = fs.readFileSync(source, 'utf8');
    if (file === 'quiz.html' || file === 'leaderboard.html') {
        template = template.replace('</head>', '<meta name="community-api" content="."></head>');
    }
    if (file === 'leaderboard.html') {
        template = template.replace('</head>', '<meta name="example-board" content="data/example-board.json"></head>');
    }
    if (file === 'map.html') {
        template = template.replace(/<details class="map-notes reading">[\s\S]*?<\/details>/,
            fs.readFileSync(path.join(root, 'v2/map-notes.html'), 'utf8'));
    }
    return template
        .replaceAll('__SITE_VERSION__', '2.0-preview')
        .replace('<html lang="en">', '<html lang="en" data-edition="v2">')
        .replace('</head>', '<link rel="stylesheet" href="css/v2.css" /></head>')
        .replace('js/distance-calc.js', 'js/scoring-v2.js')
        .replace('<title>Systems ·', '<title>Catalog ·')
        .replace('<h1>Metaphysical systems</h1>', '<h1>Metaphysical systems catalog</h1>')
        .replace('>Browse systems</a>', '>Browse catalog</a>')
        .replaceAll('the catalogue', 'the catalog')
        .replace('The catalogue could not load', 'The catalog could not load')
        .replaceAll('eight questions', 'eleven questions')
        .replaceAll('40 philosophical systems', '44 philosophical systems')
        .replace('class="dimension-count">8<', 'class="dimension-count">11<')
        .replace('class="system-count">40<', 'class="system-count">44<')
        .replace('Eight answers', 'Eleven answers')
        .replace('Eight dimensions', 'Eleven dimensions')
        .replace('the eight dimensions', 'the eleven dimensions');
}

module.exports = {files, contents};
