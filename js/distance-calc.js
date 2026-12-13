// Shared by the static pages and the Node adapter for Python tools.
const Scoring = (() => {
    // Freeze the meaning of each option independently of display or JSON order.
    const codes = {
        ontology: {"Physicalism": "10", "Idealism": "01", "Dualism": "11", "Neutral Monism": "00"},
        topology: {"Strict Monism": "10", "Pluralism": "01", "Emanationism": "11", "Indeterminate": "00"},
        dynamics: {"Eternal": "10", "Flowing": "01", "Rhythmic": "11", "Momentary": "00"},
        teleology: {"Teleological": "10", "Expressive": "01", "Evolutionary": "11", "Mechanistic": "00"},
        manifestation: {"Realism": "10", "Illusionism": "01", "Constructivism": "11", "Relationalism": "00"},
        divinity: {"Immanent": "10", "Transcendent": "01", "Panentheism": "11", "Naturalist": "00"},
        character: {"Personal": "10", "Impersonal": "01", "Archetypal": "11", "Ineffable": "00"},
        axiology: {"Benevolent": "10", "Deficient": "01", "Conflictual": "11", "Amoral": "00"},
    };
    const axes = Object.keys(codes);
    const maximum = axes.length * 2;

    function requireKeys(object, keys, label) {
        if (!object || typeof object !== 'object' || Array.isArray(object) ||
            Object.keys(object).length !== keys.length || !keys.every(k => Object.hasOwn(object, k))) {
            throw new TypeError(`Invalid ${label}. Expected exactly ${keys.join(', ')}`);
        }
    }

    function code(id, value) {
        if (!Object.hasOwn(codes, id) || typeof value !== 'string' || !Object.hasOwn(codes[id], value)) {
            throw new TypeError(`Invalid option for ${id}`);
        }
        return codes[id][value];
    }

    function validateProfile(profile) {
        requireKeys(profile, axes, 'profile');
        for (const id of axes) code(id, profile[id]);
    }

    function validateCatalogue(dimensions, systems) {
        if (!Array.isArray(dimensions) || dimensions.length !== axes.length ||
            new Set(dimensions.map(d => d.id)).size !== axes.length) {
            throw new TypeError('Expected eight distinct dimensions');
        }
        for (const dim of dimensions) {
            if (typeof dim.id !== 'string' || !Object.hasOwn(codes, dim.id) || !Array.isArray(dim.options) ||
                dim.options.length !== 4 || new Set(dim.options.map(o => o.value)).size !== 4) {
                throw new TypeError(`Invalid dimension ${dim.id}`);
            }
            for (const option of dim.options) code(dim.id, option.value);
        }
        if (!Array.isArray(systems) || systems.length < 2) throw new TypeError('Missing systems');
        const names = new Set();
        for (const system of systems) {
            if (typeof system.name !== 'string' || !system.name.trim() || names.has(system.name)) {
                throw new TypeError('Invalid or duplicate system name');
            }
            names.add(system.name);
            validateProfile(system.profile);
        }
    }

    function dimensionDistance(id, a, b) {
        const x = code(id, a), y = code(id, b);
        return Number(x[0] !== y[0]) + Number(x[1] !== y[1]);
    }

    function similarity(distance) {
        if (!Number.isFinite(distance) || distance < 0 || distance > maximum) {
            throw new RangeError('Invalid distance');
        }
        return 100 * (1 - distance / maximum);
    }

    function compare(left, right) {
        requireKeys(left, axes, 'profile');
        requireKeys(right, axes, 'profile');
        let distance = 0;
        const differences = axes.map(id => {
            const cost = dimensionDistance(id, left[id], right[id]);
            distance += cost;
            return { id, distance: cost, category: ['same', 'related', 'opposite'][cost] };
        });
        return { distance, maximum, percentage: similarity(distance), differences };
    }

    function rank(profile, systems) {
        const groups = new Map();
        for (const system of systems) {
            const result = compare(profile, system.profile);
            if (!groups.has(result.distance)) groups.set(result.distance, []);
            groups.get(result.distance).push({ system, ...result });
        }
        return [...groups].sort(([a], [b]) => a - b).map(([distance, matches]) => ({
            distance,
            matches: matches.sort((a, b) => a.system.name.localeCompare(b.system.name, 'en'))
        }));
    }

    function summarize(values, runs) {
        if (!Array.isArray(values) || values.length !== runs || !runs) {
            throw new TypeError('Incomplete score series');
        }
        // The 17 v1 scores are more than six points apart. Each archived
        // rounded percentage therefore identifies exactly one distance.
        const scores = values.map(value => {
            if (!Number.isFinite(value)) throw new TypeError('Invalid score');
            const exact = similarity(Math.round(maximum * (1 - value / 100)));
            if (value !== exact && (!Number.isInteger(value) || Math.abs(value - exact) > 0.5)) {
                throw new TypeError('Invalid v1 score');
            }
            return exact;
        });
        const mean = scores.reduce((a, b) => a + b, 0) / runs;
        const variance = scores.reduce((sum, x) => sum + (x - mean) ** 2, 0) / runs;
        return { mean, deviation: Math.sqrt(variance) };
    }

    return { validateProfile, validateCatalogue, code, dimensionDistance, similarity, compare, rank, summarize };
})();

if (typeof module !== 'undefined') module.exports = Scoring;
