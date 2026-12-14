// Public IDs belong to the catalogue, independent of titles, array order and historical counters.
const Catalogue = (() => {
    const names = new Map(Object.entries({
        "abhidharma": "Abhidharma",
        "absolute-idealism": "Absolute Idealism",
        "advaita-vedanta": "Advaita Vedanta",
        "analytic-panpsychism": "Analytic Panpsychism",
        "animism": "Animism",
        "asharism-occasionalism": "Ash'arism Occasionalism",
        "cartesian-dualism": "Cartesian Dualism",
        "classical-theism": "Classical Theism",
        "deism": "Deism",
        "dialectical-materialism": "Dialectical Materialism",
        "eleatic-monism": "Eleatic Monism",
        "epicureanism": "Epicureanism",
        "evolutionary-theism": "Evolutionary Theism",
        "gnosticism": "Gnosticism",
        "hermeticism": "Hermeticism",
        "holographic-monism": "Holographic Monism",
        "huayan": "Huayan",
        "kashmir-shaivism": "Kashmir Shaivism",
        "lurianic-kabbalah": "Lurianic Kabbalah",
        "madhyamaka": "Madhyamaka",
        "metaphysical-pessimism": "Metaphysical Pessimism",
        "monadology": "Monadology",
        "neoplatonism": "Neoplatonism",
        "new-materialism": "New Materialism",
        "platonism": "Platonism",
        "process-philosophy": "Process Philosophy",
        "pure-land-buddhism": "Pure Land Buddhism",
        "samkhya": "Samkhya",
        "sartrean-existentialism": "Sartrean Existentialism",
        "scientific-materialism": "Scientific Materialism",
        "spinozism": "Spinozism",
        "stoicism": "Stoicism",
        "subjective-idealism": "Subjective Idealism",
        "taoism": "Taoism",
        "theistic-vedanta": "Theistic Vedanta",
        "transcendental-empiricism": "Transcendental Empiricism",
        "transcendental-idealism": "Transcendental Idealism",
        "yogacara": "Yogacara",
        "zero-ontology": "Zero Ontology",
        "zoroastrianism": "Zoroastrianism",
    }));
    const ids = new Map([...names].map(([key, name]) => [name, key]));
    const aliases = new Map([
        ["ash'arism-occasionalism", 'asharism-occasionalism'],
        ['ash’arism-occasionalism', 'asharism-occasionalism'],
    ]);

    // Sorting a display list must never change the source order used by v1.
    function alphabetical(systems) {
        return [...systems].sort((a, b) => a.name.localeCompare(b.name, 'en'));
    }

    function id(name) {
        if (!ids.has(name)) throw new Error('Missing catalogue ID');
        return ids.get(name);
    }

    function resolve(key) {
        return names.get(aliases.get(key) ?? key);
    }

    function profile(name) {
        return 'explore.html#' + id(name);
    }

    function mapLink(name) {
        return 'map.html?system=' + id(name);
    }

    function comparison(a, b, differencesOnly = false) {
        const params = new URLSearchParams();
        if (a) params.set('a', id(a));
        if (b) params.set('b', id(b));
        if (a && b && differencesOnly) params.set('differences', '1');
        return 'compare.html' + (params.size ? '?' + params : '');
    }

    function searchKey(text) {
        return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
            .replace(/['’.]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    }

    function referenceLabel(system) {
        const url = new URL(system.wiki);
        return url.hostname === 'en.wikipedia.org' ? 'Read on Wikipedia' : 'Read on ' + url.hostname.replace(/^www\./, '');
    }

    return { alphabetical, id, resolve, profile, mapLink, comparison, searchKey, referenceLabel };
})();

if (typeof module !== 'undefined') module.exports = Catalogue;
