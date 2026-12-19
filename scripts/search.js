'use strict';

// Only the current edition has public search entries. Shared views, sort orders
// and fragments resolve to the page's permanent URL.
const home = 'https://metaphysicsquiz.com/';
const brand = 'What’s Your Metaphysics?';
const author = {'@type': 'Person', name: 'Arthur Juliani'};
const pages = {
    'index.html': {
        title: brand + ' | Quiz, Catalog & Map',
        description: 'Take the metaphysics quiz, explore a catalog and map of 44 philosophical systems, and compare results from people and AI models.',
    },
    'quiz.html': {
        title: 'Quiz | ' + brand,
        description: 'Answer 11 questions about reality, mind and meaning. See which philosophical systems come closest to your views and how each answer contributes to your result.',
    },
    'explore.html': {
        title: 'Catalog | 44 Metaphysical Systems',
        description: 'Browse 44 metaphysical systems, from Aristotelianism to Zoroastrianism. Explore their central ideas, how they are classified and what to read next.',
    },
    'dimensions.html': {
        title: 'Dimensions | 11 Fundamental Questions of Metaphysics',
        description: 'Explore 11 questions about the nature of reality. Read examples of each possible answer and see which philosophical systems share that position.',
    },
    'map.html': {
        title: 'Systems Map | Relationships Between Metaphysical Systems',
        description: 'Explore a map of 44 philosophical systems. Select a system to find its nearest neighbors and compare the positions they share.',
    },
    'compare.html': {
        title: 'Compare Systems | Philosophical Worldviews',
        description: 'Compare two philosophical systems side by side across 11 dimensions. See where they agree, where they differ and how similar they are overall.',
    },
    'llm_results.html': {
        title: 'AI Perspectives | Metaphysics Quiz Results by Model',
        description: 'Compare metaphysics quiz results across AI models, trace changes between versions and read how models explain their own philosophical choices.',
    },
    'leaderboard.html': {
        title: 'Human Perspectives | Community Quiz Results',
        description: 'See which philosophical systems most often match quiz participants, how closely their answers align and which systems they identify with.',
    },
    'improve.html': {
        title: 'How It Works | Taxonomy and Scoring',
        description: 'See how the metaphysics quiz uses four positions for each question. Try an interactive example and learn how cornerstone answers affect your score.',
    },
    'contribute.html': {
        title: 'Contribute | ' + brand,
        description: 'Suggest a correction to a philosophical profile, propose a system for the catalog or contribute to the open-source metaphysics quiz.',
    },
};

const canonical = file => file === 'index.html' ? home : home + file;
const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

function metadata(file) {
    const {title, description} = pages[file];
    const url = canonical(file);
    const tags = [
        `<title>${escape(title)}</title>`,
        `<meta name="description" content="${escape(description)}" />`,
        `<link rel="canonical" href="${url}" />`,
        '<meta property="og:type" content="website" />',
        `<meta property="og:title" content="${escape(url === home ? brand : title)}" />`,
        `<meta property="og:description" content="${escape(description)}" />`,
        `<meta property="og:url" content="${url}" />`,
    ];
    if (url === home || file === 'quiz.html') {
        const data = {
            '@context': 'https://schema.org',
            '@type': url === home ? 'WebSite' : 'Quiz',
            name: url === home ? brand : title,
            url, description, author, inLanguage: 'en',
        };
        tags.push(`<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`);
    }
    return tags.join('\n        ');
}

const robots = `User-agent: *
Allow: /

Sitemap: ${home}sitemap.xml
`;
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.keys(pages).map(file => `    <url><loc>${canonical(file)}</loc></url>`).join('\n')}
</urlset>
`;

module.exports = {pages: Object.keys(pages), metadata, robots, sitemap};
