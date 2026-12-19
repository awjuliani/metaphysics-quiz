const {test, expect, checkRelationColumn, checkDistanceShading} = require('./browser');
const questions = require('../data/v2/dimensions.json');
const systems = require('../data/v2/systems.json');
const notes = require('../data/v2/explanations.json');
const scoring = require('../js/scoring-v2')(questions);
const quiz = scoring.forQuiz(systems, require('../data/v2/cornerstones.json'));
const thomism = systems.find(s => s.id === 'classical-theism');

test.beforeEach(async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
});

async function answerQuiz(page, answers) {
    for (const q of questions) {
        await expect(page.locator('#question-text')).toHaveText(q.question);
        await expect(page.locator('#dimension-label .dimension-icon')).toHaveAttribute('data-dimension', q.id);
        await page.locator('[data-value="' + answers[q.id] + '"]').click();
        await page.locator('#next-btn').click();
    }
}

async function checkDimensionIcons(container) {
    const icons = container.locator('.dimension-icon[aria-hidden="true"]:visible');
    await expect(icons).toHaveCount(questions.length);
    const marks = await icons.evaluateAll(nodes => nodes.map(node => ({
        id: node.dataset.dimension,
        drawing: node.innerHTML,
    })));
    expect(marks.map(mark => mark.id)).toEqual(questions.map(q => q.id));
    expect(new Set(marks.map(mark => mark.drawing)).size).toBe(questions.length);
}

test('one v2 quiz keeps selections, order and progress independent of optional help', async ({page}) => {
    await page.setViewportSize({width:390, height:844});
    await page.goto('/v2/quiz.html');
    await expect(page.locator('#commitment-select option')).toHaveCount(45);
    await expect(page.locator('meta[name="community-api"]')).toHaveAttribute('content','.');
    await expect(page.locator('[data-mode]')).toHaveCount(0);
    await page.locator('#participation input').uncheck();
    await page.locator('#commitment-select').selectOption('evolutionary-theism');
    await page.locator('#confirm-commitment-btn').click();
    const labels = page.locator('.answer label');
    const order = await labels.allTextContents();
    expect(order).toHaveLength(4);
    await page.locator('#help-toggle').press('Enter');
    await expect(page.locator('#question-help')).toHaveText(questions[0].help);
    const example = page.locator('.answer:has([data-value="Matter"])');
    await example.locator('button').press('Space');
    await expect(example.locator('p')).toHaveText(questions[0].options[0].example);
    await expect(page.locator('#next-btn')).toBeDisabled();
    await page.locator('[data-value="Mind"]').click();
    await example.locator('button').click();
    await expect(page.locator('[data-value="Mind"] input')).toBeChecked();
    await expect(page.locator('#progress-bar .done')).toHaveCount(1);
    await page.locator('#next-btn').click();
    await expect(page.locator('#question-help')).toBeHidden();
    await page.locator('#back-btn').click();
    await expect(page.locator('#dimension-label .dimension-icon')).toHaveAttribute('data-dimension', 'ontology');
    expect(await labels.allTextContents()).toEqual(order);
    await expect(page.locator('[data-value="Mind"] input')).toBeChecked();
    await page.setViewportSize({width:1250, height:850});
    await answerQuiz(page, thomism.profile);
    await expect(page.locator('#result-name')).toHaveText('Thomism');
    await expect(page.locator('#result-score')).toHaveText('100% similarity');
    await checkDimensionIcons(page.locator('#result-breakdown'));
    await expect(page.locator('#share-text')).toContainText('Second edition');
    await page.locator('#result-breakdown summary').first().click();
    await expect(page.locator('#result-breakdown details[open]')).toContainText('Shared answer');
    await expect(page.locator('#result-breakdown .reason').first()).toHaveText(notes[thomism.id].ontology.why);
    await page.locator('#show-commitment-btn').click();
    await expect(page.locator('#result-distance')).toHaveText('Distance 1 of 24');
    await expect(page.locator('#result-breakdown .position-relation').first()).toContainText('Adjacent');
    await checkRelationColumn(page, '#result-breakdown', 11);
});

test('v2 share colors and formats change the PNG independently of the page and text', async ({page}) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'share', {value: undefined}));
    await page.setViewportSize({width: 320, height: 820});
    await page.goto('/v2/quiz.html');
    await page.locator('#participation input').uncheck();
    await page.locator('#skip-commitment-btn').click();
    await answerQuiz(page, systems.find(s => s.id === 'nahua-process-metaphysics').profile);
    const canvas = page.locator('#share-banner');
    const text = await page.locator('#share-text').innerText();
    const theme = await page.locator('html').getAttribute('class');
    const snapshot = () => canvas.evaluate(c => ({
        size: [c.width, c.height],
        light: c.getContext('2d').getImageData(0, 0, 1, 1).data[0] > 200,
        pageWidth: document.documentElement.scrollWidth,
    }));
    await expect(canvas).toBeVisible();
    await expect(page.locator('#share-image')).toBeHidden();
    await page.getByText('How to read your mandala').click();
    await expect(page.locator('.mandala-guide p').first()).toContainText('clockwise');
    await expect(page.locator('.mandala-guide a')).toHaveAttribute('href', 'dimensions.html');
    expect(await snapshot()).toEqual({size: [1200, 1500], light: false, pageWidth: 320});
    for (const [palette, format] of [['light', 'portrait'], ['light', 'story'], ['dark', 'story']]) {
        await page.locator('[data-palette="' + palette + '"]').click();
        await page.locator('[data-format="' + format + '"]').click();
        expect(await snapshot()).toEqual({
            size: format === 'story' ? [1080, 1920] : [1200, 1500], light: palette === 'light', pageWidth: 320,
        });
        await expect(page.locator('#share-text')).toHaveText(text);
        expect(await page.locator('html').getAttribute('class')).toBe(theme);
    }
    await page.locator('[data-palette="light"]').click();
    const pending = page.waitForEvent('download');
    await page.locator('#share-download').click();
    const download = await pending;
    expect(download.suggestedFilename()).toMatch(/story-light\.png$/);
    const bytes = await require('node:fs/promises').readFile(await download.path());
    expect(bytes.toString('base64')).toBe(await canvas.evaluate(c => c.toDataURL().split(',')[1]));
});

test('native image sharing uses only the current PNG and leaves download available', async ({page, baseURL}) => {
    await page.addInitScript(() => {
        Object.defineProperties(navigator, {
            canShare: {value: ({files}) => !window.blocked && files.length === 1 && files[0].type === 'image/png'},
            share: {value: async data => {
                if (window.failure) throw new DOMException('Share failed', window.failure);
                window.activeAtShare = navigator.userActivation.isActive;
                window.shared = data;
            }},
            clipboard: {value: {writeText: async text => { window.copied = text; }}},
        });
    });
    await page.setViewportSize({width: 320, height: 844});
    await page.goto('/v2/quiz.html?private=1#private');
    await page.locator('#participation input').uncheck();
    await page.locator('#commitment-select').selectOption('evolutionary-theism');
    await page.locator('#confirm-commitment-btn').click();
    await answerQuiz(page, thomism.profile);
    const share = page.getByRole('button', {name: 'Share image'});
    await expect(share).toBeEnabled();
    await page.locator('#show-commitment-btn').click();
    await page.locator('#share-selected').check();
    await page.locator('[data-format="story"]').click();
    await share.click();
    expect(await page.evaluate(() => window.shared.files[0].name)).toContain('commitment-evolutionary-theism');
    await page.locator('#share-selected').uncheck();
    await page.locator('[data-palette="light"]').click();
    await share.click();
    expect(await page.evaluate(() => window.activeAtShare)).toBe(true);
    const result = await page.evaluate(async () => {
        const [file] = window.shared.files;
        const reader = new FileReader();
        await new Promise(resolve => {
            reader.onloadend = resolve;
            reader.readAsDataURL(file);
        });
        const current = reader.result === document.querySelector('#share-banner').toDataURL();
        return {keys: Object.keys(window.shared), name: file.name, current};
    });
    expect(result).toEqual({keys: ['files'], name: 'metaphysics-closest-classical-theism-100-story-light.png', current: true});
    await page.locator('#share-copy').click();
    expect(await page.evaluate(() => window.copied)).toBe(await page.locator('#share-text').innerText() + ' ' + baseURL + '/v2/');
    await page.evaluate(() => { window.failure = 'AbortError'; });
    await share.click();
    await expect(page.locator('#share-status')).toBeEmpty();
    await page.evaluate(() => { window.failure = 'NotAllowedError'; });
    await share.click();
    await expect(page.locator('#share-status')).toContainText('Download');
    await page.evaluate(() => { window.blocked = true; });
    await page.locator('[data-format="portrait"]').click();
    await expect(share).toBeHidden();
    await expect(page.locator('#share-download')).toBeEnabled();
});

test('search metadata and the sitemap describe only the ten current pages before JavaScript runs', async ({page, request}) => {
    const home = 'https://metaphysicsquiz.com/';
    const paths = ['', 'quiz.html', 'explore.html', 'dimensions.html', 'map.html', 'compare.html',
        'llm_results.html', 'leaderboard.html', 'improve.html', 'contribute.html'];
    const robots = await request.get('/v2/robots.txt');
    expect(robots.headers()['content-type']).toContain('text/plain');
    expect((await robots.text()).trim()).toBe('User-agent: *\nAllow: /\n\nSitemap: ' + home + 'sitemap.xml');
    const sitemap = await request.get('/v2/sitemap.xml');
    expect(sitemap.headers()['content-type']).toContain('application/xml');
    const urls = await page.evaluate(xml => {
        const doc = new DOMParser().parseFromString(xml, 'application/xml');
        if (doc.documentElement.namespaceURI !== 'http://www.sitemaps.org/schemas/sitemap/0.9') return [];
        return Array.from(doc.querySelectorAll('urlset > url > loc'), el => el.textContent);
    }, await sitemap.text());
    expect(urls.sort()).toEqual(paths.map(path => home + path).sort());
    const descriptions = new Set();
    for (const path of paths) {
        const response = await request.get('/v2/' + (path || 'index.html') + '?utm_source=test');
        expect(response.ok()).toBeTruthy();
        const head = await page.evaluate(html => {
            const {head} = new DOMParser().parseFromString(html, 'text/html');
            const content = selector => Array.from(head.querySelectorAll(selector), node => node.content);
            return {
                titles: Array.from(head.querySelectorAll('title'), node => node.textContent),
                descriptions: content('meta[name="description"]'),
                robots: content('meta[name="robots"]'),
                canonical: Array.from(head.querySelectorAll('link[rel="canonical"]'), node => node.getAttribute('href')),
                social: content('meta[property="og:url"]'),
                schema: Array.from(head.querySelectorAll('script[type="application/ld+json"]'), node => JSON.parse(node.textContent)),
            };
        }, await response.text());
        expect(head.titles).toEqual([expect.stringMatching(/^.+ \| .+$/)]);
        expect(head.descriptions).toEqual([expect.stringMatching(/\S/)]);
        descriptions.add(head.descriptions[0]);
        expect(head.robots).toEqual([]);
        expect(head.canonical).toEqual([home + path]);
        expect(head.social).toEqual(head.canonical);
        if (!path || path === 'quiz.html') {
            expect(head.schema).toEqual([expect.objectContaining({
                '@context': 'https://schema.org', '@type': path ? 'Quiz' : 'WebSite', url: home + path,
                author: {'@type': 'Person', name: 'Arthur Juliani'}, description: head.descriptions[0],
            })]);
        }
    }
    expect(descriptions.size).toBe(paths.length);
});

test('homepage link previews use a public image independent of quiz results', async ({page}) => {
    await page.goto('/v2/');
    await expect(page).toHaveTitle('What’s Your Metaphysics? | Quiz, Catalog & Map');
    await expect(page.locator('header .brand')).toHaveAttribute('href', './');
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://metaphysicsquiz.com/');
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
    for (const attr of ['property="og:image"', 'name="twitter:image"']) {
        await expect(page.locator('meta[' + attr + ']')).toHaveAttribute('content', 'https://metaphysicsquiz.com/social-preview.jpg');
    }
    expect(await page.evaluate(async () => {
        const image = new Image();
        image.src = 'social-preview.jpg';
        await image.decode();
        return [image.naturalWidth, image.naturalHeight];
    })).toEqual([1200, 630]);
    await page.goto('/v1/');
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(0);
});

test('share stars stay on the guide’s upright corners around all eleven petals', async ({page}) => {
    await page.goto('/v2/quiz.html');
    await expect(page.locator('#skip-commitment-btn')).toBeVisible();
    const mismatches = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const result = {title: 'Huayan', summary: 'A sample result.', pct: 88, role: 'closest'};
        const errors = [];
        for (const code of Object.keys(positionCorners)) {
            const answers = dimensions.map(({id}) => ({id, code}));
            drawSharePortrait(canvas, result, answers, 'portrait', 'dark');
            // Read the bright center of the star at the expected corner of each square.
            const [dx, dy] = positionCorners[code].map(p => (p - 20) * 39 / 15);
            answers.forEach(({id}, i) => {
                const angle = i * 2 * Math.PI / answers.length;
                const x = 600 + 1.59 * (184 * Math.sin(angle) + dx);
                const y = 719 + 1.59 * (-184 * Math.cos(angle) + dy);
                const [r, g, b] = ctx.getImageData(x, y, 1, 1).data;
                if (r < 248 || g < 245 || b > 226) errors.push({id, code});
            });
        }
        return errors;
    });
    expect(mismatches).toEqual([]);
});

test('v2 handles all nine leaders on a narrow screen', async ({page}) => {
    await page.setViewportSize({width:320, height:820});
    await page.goto('/v2/quiz.html');
    await page.locator('#participation input').uncheck();
    await page.locator('#skip-commitment-btn').click();
    await answerQuiz(page, {
        ontology:'Mind', unity:'Many', structure:'Things', manifestation:'Both', dynamics:'Becoming',
        modality:'Necessity', purpose:'Intrinsic nature', divinity:'Both', character:'Both', goodness:'Foundation', harmony:'Neither'
    });
    const choices = page.locator('#result-choices button');
    await expect(choices).toHaveCount(9);
    const calculation = page.locator('#result-calculation');
    await calculation.locator('summary').click();
    await expect(calculation.locator('dd')).toHaveText(['7', '+ ⅓', '7⅓ of 24']);
    const marked = page.locator('#result-breakdown .axis-name:has(.cornerstone-star)');
    await expect(marked).toHaveText(['Structure', 'Dynamics', 'Purpose']);
    await choices.last().click();
    await expect(calculation.locator('details')).toHaveAttribute('open', '');
    await expect(marked).toHaveText(['Ontology', 'Unity', 'Manifestation']);
    await expect(page.locator('#result-name')).toHaveText(await choices.last().textContent());
    await expect(page.locator('#share-text')).toContainText('9 systems tied');
    await page.locator('[data-palette="light"]').click();
    await expect(page.locator('#share-banner')).toBeVisible();
    await expect(page.locator('#share-text')).toContainText('9 systems tied');
    await page.locator('#share-selected').check();
    await page.locator('[data-format="story"]').click();
    await expect(page.locator('#share-text')).toContainText('One of 9 tied');
    await expect(page.locator('[data-palette="light"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#result-breakdown .reason')).toHaveCount(11);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    // The last leader (Yogacara) has no opposite answer in this tie.
    await choices.filter({hasText:'Cartesian Dualism'}).click();
    await checkDistanceShading(page, ['Exact', 'Adjacent', 'Opposite']);
});

test('Purpose keeps its scoring keys and shows the revised names across the site', async ({page}) => {
    await page.setViewportSize({width:320, height:844});
    const deism = systems.find(s => s.id === 'deism');
    expect(deism.profile.purpose).toBe('Design');
    await page.goto('/v2/quiz.html');
    await page.locator('#participation input').uncheck();
    await page.locator('#skip-commitment-btn').click();
    await answerQuiz(page, deism.profile);
    await expect(page.locator('#result-name')).toHaveText('Deism');
    const result = page.locator('#result-breakdown summary').filter({hasText:'Purpose'});
    await expect(result.locator('strong')).toHaveText('Guiding intention');

    const names = ['Guiding intention', 'Inner purpose'];
    await page.goto('/v2/compare.html?a=deism&b=aristotelianism');
    const row = page.locator('.comparison-row').filter({hasText:'What gives natural processes a purpose'});
    await expect(row.locator('.pair-preview strong')).toHaveText(names);
    await row.locator('summary').click();
    await expect(row.locator('h3')).toHaveText(names);
    await page.goto('/v2/improve.html#guide-purpose');
    await expect(page.locator('#guide-purpose dt')).toHaveText([...names, 'Both', 'Neither']);
    await page.goto('/v2/dimensions.html#purpose');
    await expect(page.locator('#purpose .position-name')).toHaveText([
        ...names, 'Both guiding intention and inner purpose', 'Neither guiding intention nor inner purpose'
    ]);
    await page.goto('/v2/contribute.html?system=deism&dimension=purpose#classification');
    await expect(page.locator('#current-position')).toContainText('Deism · Purpose · Guiding intention');
});

test('dimensions show examples and name both sides of each Both and Neither position', async ({page}) => {
    await page.goto('/v2/dimensions.html');
    await checkDimensionIcons(page.locator('#dimension-nav'));
    await checkDimensionIcons(page.locator('.dimension-header'));
    const options = questions.flatMap(d => d.options);
    await expect(page.locator('.position-name')).toHaveText(options.map(o =>
        ['Both','Neither'].includes(o.value) ? o.profile_label : o.short_label ?? o.value));
    await expect(page.locator('.position-example:visible')).toHaveText(options.map(o => 'Example · ' + o.example));
    const cards = page.locator('.position-card');
    for (const width of [1280, 768, 390, 320]) {
        await page.setViewportSize({width,height:850});
        const links = page.locator('#dimension-nav a');
        expect(await links.evaluateAll(nodes => nodes.every(link =>
            link.clientHeight >= 44 && link.scrollWidth <= link.clientWidth))).toBe(true);
        const layout = await cards.evaluateAll(nodes => nodes.map(card => ({
            end:card.querySelector('.position-example').getBoundingClientRect().bottom,
            start:card.querySelector('.position-systems-label').getBoundingClientRect().top,
        })));
        for (const {end,start} of layout) expect(start - end).toBeGreaterThanOrEqual(24);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
});

test('Catalog stays under Systems and uses the existing profile URLs', async ({page}) => {
    await page.goto('/v2/');
    await page.locator('main').getByRole('link', {name: 'Browse catalog', exact: true}).click();
    await expect(page).toHaveURL(/\/v2\/explore\.html$/);
    await expect(page).toHaveTitle('Catalog | 44 Metaphysical Systems');
    await expect(page.locator('h1')).toHaveText('Metaphysical systems catalog');
    await expect(page.locator('header .wide[aria-current]')).toHaveText('Systems');
    await page.setViewportSize({width: 390, height: 844});
    await page.locator('#menu').click();
    for (const nav of ['#menu-links', 'footer nav']) {
        await expect(page.locator(nav + ' [aria-label="Systems"] a[aria-current="page"]')).toHaveText('Browse catalog');
    }
    await page.goto('/v2/improve.html');
    await expect(page.locator('main a[href="explore.html"]')).toHaveText(['Browse catalog', 'Browse catalog']);
});

test('v2 profiles spell out all four positions without opening the explanations', async ({page}) => {
    await page.goto('/v2/explore.html');
    const positions = page.locator('.placement summary strong');
    await expect(positions).toHaveCount(484);
    await expect(page.locator('#aristotelianism .placement strong').first()).toHaveText('Both mind and matter');
    await expect(page.locator('#madhyamaka .placement strong').first()).toHaveText('Neither mind nor matter');
    const labels = await positions.allTextContents();
    expect(labels.every(text => text.trim() && !/^(Both|Neither|undefined)$/.test(text))).toBe(true);
    expect(new Set(labels)).toEqual(new Set(questions.flatMap(d => d.options.map(o => o.profile_label))));
    for (const width of [1280, 768, 390, 320]) {
        await page.setViewportSize({width, height: 850});
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
});

test('v2 catalogue, comparison and correction links preserve placement notes', async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto('/v2/explore.html#thomism');
    await expect(page.locator('.placement')).toHaveCount(484);
    await expect(page).toHaveURL(/#classical-theism$/);
    const first = page.locator('#classical-theism .placement').first();
    await first.locator('summary').click();
    await expect(first.locator('p')).toHaveText(notes[thomism.id].ontology.why);
    await first.locator('a').click();
    await expect(page.locator('.position-example')).toHaveCount(44);
    await page.goto('/v2/compare.html?a=classical-theism&b=evolutionary-theism&differences=1');
    await expect(page.locator('.comparison-row')).toHaveCount(1);
    await expect(page.locator('.comparison-row .reason').first()).toHaveText(notes[thomism.id].ontology.why);
    await page.locator('#differences-only').uncheck();
    await checkRelationColumn(page, '.comparison-row', 11);
    await checkDimensionIcons(page.locator('#comparison-results'));
    await page.goto('/v2/contribute.html?system=classical-theism&dimension=ontology#classification');
    await expect(page.locator('#current-statement .reason')).toHaveText(notes[thomism.id].ontology.why);
    await expect(page.locator('#current-position')).toContainText('v2.0-preview');
});

test('v2 comparisons keep the same distance shading when filtered and expanded', async ({page}) => {
    await page.goto('/v2/compare.html?a=deism&b=advaita-vedanta');
    const rows = page.locator('.comparison-row');
    await expect(rows).toHaveCount(11);
    await checkDistanceShading(page, ['Exact', 'Adjacent', 'Opposite'], '.comparison-row');
    const colors = () => rows.evaluateAll(items => items
        .filter(row => row.dataset.distance !== '0')
        .map(row => getComputedStyle(row).backgroundColor));
    const before = await colors();
    await page.locator('#differences-only').check();
    await expect(page.locator('.comparison-row[open]')).toHaveCount(before.length);
    expect(await colors()).toEqual(before);
    await checkRelationColumn(page, '.comparison-row', before.length);
});

test('How it works lists each page once and direct links still reach scoring', async ({page}) => {
    await page.goto('/v2/improve.html#scoring');
    await expect(page.locator('#scoring')).toBeInViewport();
    await expect(page.locator('header .wide[aria-current]')).toHaveText('How it works');
    await page.setViewportSize({width: 390, height: 844});
    await page.locator('#menu').click();
    for (const nav of ['#menu-links', 'footer nav']) {
        const links = page.locator(nav + ' [aria-label="How it works"] a');
        await expect(links).toHaveText(['Overview', 'Dimensions']);
        await expect(links.first()).toHaveAttribute('aria-current', 'page');
        await expect(links.first()).toHaveAttribute('href', 'improve.html');
        await expect(links.last()).toHaveAttribute('href', 'dimensions.html');
    }
});

test('v2 guide scores all four corners using the v1.9 square', async ({page}) => {
    await page.setViewportSize({width:320,height:840});
    await page.goto('/v2/');
    await expect(page.locator('.system-count')).toHaveText('44');
    await page.goto('/v2/improve.html');
    await expect(page.locator('#guide-dimensions details')).toHaveCount(11);
    await expect(page.locator('#guide-profile dd')).toHaveCount(11);
    await expect(page.locator('#trial-score')).toHaveText('96% similarity');
    await expect(page.locator('#trial-core-score')).toHaveText('94% similarity');
    await expect(page.locator('#trial-core-name .cornerstone-star')).toHaveCount(1);
    await expect(page.locator('#trial-name .cornerstone-star')).toHaveCount(0);
    for (const [value, score, relation] of [['Mind',100,'Exact'],['Neither',96,'Adjacent'],['Matter',92,'Opposite'],['Both',96,'Adjacent']]) {
        await page.locator('[name="trial"][value="'+value+'"]').check();
        await expect(page.locator('#trial-score')).toHaveText(score+'% similarity');
        await expect(page.locator('#trial-relation')).toContainText(relation);
        const core = {Exact:100, Adjacent:94, Opposite:89}[relation];
        await expect(page.locator('#trial-core-score')).toHaveText(core+'% similarity');
    }
    await page.locator('[name="trial"][value="Matter"]').check();
    await page.locator('#restore-example').click();
    await expect(page.locator('#trial-core-distance')).toHaveText('Distance 1⅓ of 24');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('v2 keeps archived profiles reachable and isolates first edition data', async ({page}) => {
    for (const path of ['explore.html#animism', 'map.html?system=animism', 'compare.html?a=animism&b=deism']) {
        await page.goto('/v2/' + path);
        await expect(page.locator('#archive-notice a')).toHaveAttribute('href', '../v1/explore.html#animism');
    }
    await page.locator('#archive-notice a').click();
    await expect(page.locator('#animism h2')).toHaveText('Animism');
    for (const path of ['js/firebase-config.js', 'data/systems.json', 'data/ai-v1.json']) {
        expect((await page.request.get('/v2/' + path)).status()).toBe(404);
    }
});

test('the map introduces a system before its neighbors and links to the full profile', async ({page}) => {
    await page.goto('/v2/map.html?system=huayan');
    const summary = page.locator('#map-summary');
    await expect(summary).toBeVisible();
    await expect(summary).toHaveText(systems.find(s => s.id === 'huayan').summary);
    await page.locator('#map-detail li button').first().click();
    const selected = systems.find(s => s.id === new URL(page.url()).searchParams.get('system'));
    await expect(page.locator('#map-detail h2 + #map-summary')).toBeVisible();
    await expect(summary).toHaveText(selected.summary);
    await page.locator('#map-profile').click();
    await expect(page.locator('#' + selected.id + ' .system-description')).toHaveText(selected.description);
});

test('a map selection keeps the introduction in view on a short phone screen', async ({page}) => {
    await page.goto('/v2/map.html');
    for (const [width, height] of [[320, 568], [390, 844], [1280, 900]]) {
        await page.setViewportSize({width, height});
        await page.locator('#locate').fill('Analytic Panpsychism');
        await page.locator('#locate').press('Enter');
        await expect(page.locator('#map-summary')).toBeInViewport({ratio: 1});
        await expect(page.locator('.system-node.anchor')).toBeInViewport();
        await page.locator('#zoom-reset').click();
    }
});

for (const width of [320, 390, 1280]) {
    test('v2 map shows every tied nearest neighbor on selection at '+width+'px', async ({page}) => {
        await page.setViewportSize({width,height:860});
        await page.goto('/v2/map.html');
        const nodes = page.locator('.system-node');
        await expect(nodes).toHaveCount(44);
        await expect(page.locator('.map-edge')).toHaveCount(38);
        await expect(page.locator('.map-edge:visible')).toHaveCount(38);
        const views = await nodes.evaluateAll(nodes => nodes.map(node => {
            node.click();
            const summary = document.getElementById('map-summary');
            return {
                name: node.textContent,
                summary: summary.getClientRects().length ? summary.textContent : null,
                labels: [...document.querySelectorAll('.neighbor span')].filter(
                    s => getComputedStyle(s).visibility === 'visible'
                ).map(s => s.textContent).sort(),
                links: document.querySelectorAll('.map-edge.highlighted').length,
            };
        }));
        for (const view of views) {
            const selected = systems.find(s => s.name === view.name);
            expect(view.summary).toBe(selected.summary);
            expect(view.summary.length).toBeLessThan(selected.description.length);
            const nearest = quiz.rankPeers(selected.id, systems)[0].matches;
            expect(view.labels, view.name).toEqual(nearest.map(m => m.system.name).sort());
            expect(view.links).toBe(nearest.length);
        }
    });
}

test('Nahua replaces Zero Ontology across the current quiz, catalog, map and AI scores', async ({page}) => {
    const nahua = systems.find(s=>s.id==='nahua-process-metaphysics');
    await page.setViewportSize({width: 390, height: 844});
    await page.goto('/v2/quiz.html');
    await page.locator('#participation input').uncheck();
    await expect(page.locator('option[value="zero-ontology"]')).toHaveCount(0);
    await page.locator('#commitment-select').selectOption(nahua.id);
    await page.locator('#confirm-commitment-btn').click();
    await answerQuiz(page,nahua.profile);
    await expect(page.locator('#result-name')).toHaveText(nahua.name);
    await expect(page.locator('#result-score')).toHaveText('100% similarity');
    await page.goto('/v2/explore.html#zero-ontology');
    await expect(page.locator('#archive-notice a')).toHaveAttribute('href','../v1/explore.html#zero-ontology');
    await page.locator('#system-search').fill('Mexica');
    const card = page.locator('#'+nahua.id);
    await expect(card).toBeVisible();
    await expect(card.locator('.placement')).toHaveCount(11);
    await card.locator('a[href^="map.html"]').click();
    await expect(page.locator('#map-summary')).toHaveText(nahua.summary);
    await expect(page.locator('#map-detail li button')).toContainText('Heracliteanism');
    await page.goto('/v2/llm_results.html?model=gpt-5.5&view=scores&sort=direct');
    const row = page.locator('tbody #'+nahua.id);
    await expect(row.locator('td').last()).toContainText('Not offered');
    await expect(row.locator('td').first()).toHaveText('—');
    await expect(page.locator('#community-table tbody tr').last()).toHaveId(nahua.id);
    await page.locator('#sort-direction').click();
    await expect(page.locator('#community-table tbody tr').last()).toHaveId(nahua.id);
    await expect(page.locator('tbody #zero-ontology')).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
});

test('the map and comparison agree on fractional distances in both directions', async ({page}) => {
    for (const [id,other] of [['new-materialism','scientific-materialism'],['scientific-materialism','new-materialism']]) {
        await page.goto('/v2/map.html?system='+id);
        await expect(page.locator('#map-score')).toHaveText('95% similar · 1⅙ steps apart');
        await page.locator('#map-detail li a[href*="'+other+'"]').click();
        await expect(page.locator('.similarity-score')).toHaveText('95% Similar');
        await expect(page.locator('#comparison-distance')).toContainText('Distance 1⅙ of 24');
        const calculation = page.locator('.score-explanation');
        await calculation.locator('summary').click();
        await expect(calculation.locator('dd')).toHaveText(['1', '+ ⅙', '1⅙ of 24']);
        const row = page.locator('.comparison-row').filter({hasText:'Dynamics'});
        await expect(row.locator('.pair-preview .system-label:has(.cornerstone-star)')).toHaveText('New Materialism');
        await row.locator('summary').click();
        await expect(row.locator('.statements .system-label:has(.cornerstone-star)')).toHaveText('New Materialism');
        await page.locator('#differences-only').check();
        await expect(calculation).toHaveAttribute('open','');
    }
});

test('a quiz commitment uses the target system’s cornerstones and shows thirds', async ({page}) => {
    await page.goto('/v2/quiz.html');
    await page.locator('#participation input').uncheck();
    await page.locator('#commitment-select').selectOption('new-materialism');
    await page.locator('#confirm-commitment-btn').click();
    await answerQuiz(page, systems.find(s => s.id === 'scientific-materialism').profile);
    await expect(page.locator('#result-name')).toHaveText('Scientific Materialism');
    await page.locator('#show-commitment-btn').click();
    await expect(page.locator('#result-score')).toHaveText('94% similarity');
    await expect(page.locator('#result-distance')).toHaveText('Distance 1⅓ of 24');
    await expect(page.locator('#result-gap')).toContainText('1⅓ steps');
    await expect(page.locator('#result-calculation summary')).toContainText('Exact on 2 of 3');
    await page.locator('#result-calculation summary').click();
    await expect(page.locator('#result-calculation dd')).toHaveText(['1', '+ ⅓', '1⅓ of 24']);
    const rows = page.locator('#result-breakdown details');
    await expect(rows.filter({hasText:'Cornerstone ·'})).toHaveCount(3);
    await expect(rows.filter({hasText:'Dynamics'})).toContainText('Cornerstone · Distance 1⅓');
});

test('catalog, guide and dimensions mark the same 132 cornerstone placements', async ({page}) => {
    const trios = require('../data/v2/cornerstones.json');
    await page.setViewportSize({width:320,height:844});
    await page.goto('/v2/explore.html');
    const marks = page.locator('.placement [aria-label=Cornerstone]');
    await expect(marks).toHaveCount(132);
    await expect(page.locator('.page-heading .cornerstone-key')).toHaveCount(1);
    await expect(page.locator('.cornerstone-key a')).toHaveAttribute('href', 'improve.html#cornerstones');
    await expect(page.locator('#systems-grid .cornerstone-star')).toHaveCount(132);
    await checkDimensionIcons(page.locator('#classical-theism'));
    const positions = await marks.evaluateAll(nodes => nodes.map(n => [
        n.closest('article').id, n.parentElement.textContent.trim(), n.closest('summary').querySelector('strong').textContent
    ]));
    expect(positions).toEqual(systems.flatMap(s => questions.filter(d => Object.hasOwn(trios[s.id], d.id))
        .map(d => [s.id, d.label, d.options.find(o => o.value === trios[s.id][d.id]).profile_label])));
    await page.goto('/v2/improve.html#cornerstones');
    await page.locator('#guide-system').selectOption('Spinozism');
    await checkDimensionIcons(page.locator('#guide-dimensions'));
    await checkDimensionIcons(page.locator('#guide-profile'));
    await expect(page.locator('#guide-profile dt:has(.cornerstone-star)')).toHaveText(['Unity','Modality','Divinity']);
    await page.goto('/v2/dimensions.html#modality');
    await expect(page.locator('.dim-system-link [aria-label=Cornerstone]')).toHaveCount(132);
    await expect(page.locator('#modality a[href$="#spinozism"] .cornerstone-star')).toHaveCount(1);
    await page.goto('/v2/contribute.html?system=spinozism&dimension=modality#classification');
    await expect(page.locator('#current-position')).toContainText('Cornerstone');
    await page.locator('#correction-dimension').selectOption('purpose');
    await expect(page.locator('#current-position')).not.toContainText('Cornerstone');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('the selected map star and model breakdown use the target system’s trios', async ({page}) => {
    await page.setViewportSize({width:320,height:844});
    await page.goto('/v2/map.html?system=spinozism');
    await page.locator('.map-cornerstones summary').click();
    const terms = page.locator('.map-cornerstones dt');
    await expect(terms).toHaveText(['Unity','Modality','Divinity']);
    await page.locator('#map-detail li button').filter({hasText:'Classical Daoism'}).click();
    await expect(terms).toHaveText(['Manifestation','Character','Harmony']);
    await expect(terms.locator('.dimension-icon')).toHaveCount(3);
    const response = await page.request.get('/v2/data/ai-v2.json');
    const {series} = await response.json();
    const sample = series.find(s=>s.version==='gpt-5.1');
    const id = sample.summary.common.meanLeaders[0];
    const target = systems.find(s=>s.id===id);
    const trio = require('../data/v2/cornerstones.json')[id];
    const runs = sample.runs.filter(r=>r.answers);
    await page.goto('/v2/llm_results.html?model=gpt-5.1');
    const detail = page.locator('.ai-cornerstones').first();
    await expect(detail.locator('summary')).toContainText(target.name);
    await detail.locator('summary').click();
    const axes = questions.filter(d=>Object.hasOwn(trio,d.id));
    await expect(detail.locator('dt')).toHaveText(axes.map(d=>d.label));
    await expect(detail.locator('dt .dimension-icon')).toHaveCount(3);
    await expect(detail.locator('.ai-exact-count')).toHaveText(axes.map(d =>
        runs.filter(r=>r.answers[d.id]===trio[d.id]).length + ' / ' + runs.length));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await checkDimensionIcons(page.locator('.ai-grid'));
    await page.goto('/v2/llm_results.html?view=compare');
    await checkDimensionIcons(page.locator('.ai-comparison'));
});

test('GPT lineage fits eight releases and opens the reviewed Astra results', async ({page}) => {
    const versions = ['5','5.1','5.2','5.4','5.5','6','6.2','6.3'];
    await page.goto('/v2/llm_results.html?view=history&family=gpt&track=structure');
    const columns = page.locator('.ai-chart-column');
    await expect(columns.locator('span')).toHaveText(versions);
    await expect(page.locator('.ai-chart-version')).toHaveText('GPT-6.3 Astra');
    await expect(page.locator('.ai-heatmap td a')).toHaveCount(64);
    await expect(page.locator('.ai-heatmap thead th[scope=col]')).toHaveText(versions);
    for (const width of [1280,1025,961,769,705,390,320,1024]) {
        await page.setViewportSize({width,height:850});
        const phone = width <= 704;
        await expect(page.locator('.ai-history')).toHaveCount(phone ? 8 : 4);
        await expect(page.locator('.ai-follow select')).toHaveValue('structure');
        for (const section of await page.locator('.ai-trend, .ai-follow').all()) {
            await expect(section.locator('thead a')).toHaveText(
                versions.map((v,i)=>phone && i>=5 ? v+' Astra' : v));
            await expect(section.locator('table').first().locator('thead a')).toHaveCount(phone ? 5 : 8);
        }
        expect(await page.evaluate(()=>{
            const cells = document.querySelectorAll('.ai-history td, .ai-matrix-grid, .ai-heatmap a');
            return [...cells].every(c=>c.scrollWidth<=c.clientWidth+1) &&
                document.documentElement.scrollWidth===innerWidth;
        })).toBe(true);
        if (width > 768) {
            expect(await columns.evaluateAll(nodes=>{
                const heads = document.querySelectorAll('.ai-history thead a');
                const center = e=>e.getBoundingClientRect().x+e.getBoundingClientRect().width/2;
                return nodes.every((c,i)=>Math.abs(center(c)-center(heads[i]))<1);
            })).toBe(true);
        }
    }
    await columns.nth(6).click();
    await expect(page.locator('.ai-chart-version')).toHaveText('GPT-6.2 Astra');
    await expect(page.locator('.ai-chart-score').first()).toHaveText('95.42%');
    await page.locator('.ai-heatmap tbody tr').last().locator('a').last().click();
    await expect(page.locator('#llm-container h2')).toHaveText('GPT-6.3 Astra');
    await expect(page.locator('.ai-quote .ai-count')).toHaveText('Quote 1 of 20');
    await page.goto('/v2/llm_results.html?view=families');
    await expect(page.locator('.ai-across .ai-within[href*="gpt-6.3-astra"]')).toHaveCount(1);
});

test('the second edition keeps its public language and internal links consistent', async ({page}) => {
    const routes = ['index','quiz','improve','dimensions','explore','compare','map','contribute','leaderboard','llm_results'];
    const ids = new Map(), destinations = new Set();
    for (const route of routes) {
        const path = route === 'index' ? '/v2/' : '/v2/' + route + '.html';
        await page.goto(path);
        await expect(page.locator('footer nav')).toBeVisible();
        if (route === 'explore') await expect(page.locator('.placement')).toHaveCount(484);
        if (route === 'dimensions') await expect(page.locator('.position-card')).toHaveCount(44);
        if (route === 'improve') await expect(page.locator('#guide-profile dd')).toHaveCount(11);
        if (route === 'llm_results') {
            await expect(page.locator('#archive-size')).toHaveText('30 model versions · 595 valid quizzes · 44 systems');
            await expect(page.locator('.ai-index-head')).toContainText('Top direct selection');
        }
        const snapshot = await page.evaluate(() => ({
            ids:[...document.querySelectorAll('[id]')].map(node=>node.id),
            links:[...document.querySelectorAll('a[href]')].map(node=>node.href),
            text:document.querySelector('main').innerText,
        }));
        expect(snapshot.text).not.toMatch(/\b(eight questions|eight dimensions|40 systems|catalogue|undefined|NaN)\b/i);
        ids.set(path, new Set(snapshot.ids));
        for (const href of snapshot.links) destinations.add(href);
    }
    for (const href of destinations) {
        const {pathname,hash,origin} = new URL(href);
        if (origin !== new URL(page.url()).origin || !pathname.startsWith('/v2/') || pathname.startsWith('/v2/data/')) continue;
        expect(ids.has(pathname),href).toBe(true);
        if (hash) expect(ids.get(pathname).has(decodeURIComponent(hash.slice(1))),href).toBe(true);
    }
});
