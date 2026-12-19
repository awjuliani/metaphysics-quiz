// The local preview and public build share the same second-edition templates.
const release = require('../release.json');
const search = require('./search');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
let projection, aiFiles;
const files = [
    ...search.pages, 'robots.txt', 'sitemap.xml', 'orbit.svg', 'social-preview.jpg', 'css/style.css', 'css/v2.css',
    'js/theme.js', 'js/emanation.js', 'js/data-loader.js', 'js/catalogue.js', 'js/scoring-v2.js',
    'js/utils.js', 'js/quiz.js', 'js/share.js', 'js/share-portrait.js', 'js/guide.js', 'js/explore.js', 'js/compare.js',
    'js/contribute.js', 'js/map.js', 'data/v2/dimensions.json', 'data/v2/systems.json',
    'data/v2/explanations.json', 'data/v2/cornerstones.json', 'data/v2/map.json', 'js/leaderboard.js',
    'css/ai-results.css', 'js/ai-data.js', 'js/llm_results.js', 'js/perspectives.js',
    'data/ai-v2.json', 'data/ai-v2.csv',
    'js/community-client.js', 'js/community-v2.js'
];
const previewFiles = [...files, 'js/preview-board.js', 'data/example-board.json'];
const templates = new Set(['social-preview.jpg', 'js/preview-board.js', 'llm_results.html', 'js/perspectives.js', 'improve.html', 'quiz.html', 'js/guide.js', 'leaderboard.html', 'js/leaderboard.js']);

function contents(file, preview = false) {
    if (!(preview ? previewFiles : files).includes(file)) throw new Error('Unknown second-edition file');
    const version = preview ? '2.0-preview' : release.version;
    if (file === 'robots.txt') return search.robots;
    if (file === 'sitemap.xml') return search.sitemap;
    if (file === 'data/ai-v2.json' || file === 'data/ai-v2.csv') {
        if (!aiFiles) {
            const report = require('./ai-v2').published();
            if (report.simulation || report.models.length !== 27 || report.series.length !== 27 ||
                report.scoring !== 'v2-cornerstones') throw Error('Incomplete second-edition studies');
            aiFiles = require('./ai-archive').archiveFiles(report, 'ai-v2');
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
    if (!file.endsWith('.html') && !['js/contribute.js','js/theme.js','js/utils.js'].includes(file)) return fs.readFileSync(source);
    let template = fs.readFileSync(source, 'utf8');
    if (preview && (file === 'js/theme.js' || file === 'js/utils.js')) {
        template = template.replace("'v1/", "'../v1/").replace('Second edition', 'Second edition preview');
    }
    if (!preview) {
        template = template.replaceAll('../v1/', 'v1/')
            .replace(/^[ \t]*<p data-preview-only .*<\/p>\n/gm, '')
            .replace(/href="(data\/ai-v2\.(?:csv|json))" download/g, 'href="$1?v=' + version + '" download');
    }
    if (file === 'quiz.html' || file === 'leaderboard.html') {
        const api = preview ? '.' : release.communityApi;
        template = template.replace('</head>', '<meta name="community-api" content="' + api + '"></head>');
    }
    if (preview && file === 'leaderboard.html') {
        template = template.replace('</head>', '<meta name="example-board" content="data/example-board.json"></head>')
            .replace('<script src="js/leaderboard.js', '<script src="js/preview-board.js"></script><script src="js/leaderboard.js');
    }
    if (file === 'index.html') {
        // Replace the archived homepage's description and social tags with the v2 image tags.
        template = template.replace(/<meta\s+name="description"[^>]*>\s*(?:<meta property="og:[^>]+>\s*)*<meta name="twitter:card"[^>]*>/,
            fs.readFileSync(path.join(root, 'v2/social-meta.html'), 'utf8').trim());
    }
    if (file.endsWith('.html')) {
        template = template.replace(/<title>.*?<\/title>/, () => search.metadata(file));
    }
    if (file === 'map.html') {
        template = template.replace(/<details class="map-notes reading">[\s\S]*?<\/details>/,
            fs.readFileSync(path.join(root, 'v2/map-notes.html'), 'utf8'));
    }
    return template
        .replaceAll('__SITE_VERSION__', version)
        .replace('<html lang="en">', '<html lang="en" data-edition="v2">')
        .replace('</head>', '<link rel="stylesheet" href="css/v2.css?v=' + version + '" /></head>')
        .replace('js/distance-calc.js', 'js/scoring-v2.js')
        .replaceAll('href="index.html"', 'href="./"')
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

module.exports = {files, contents, preview: {files: previewFiles, contents: file => contents(file, true)}};
