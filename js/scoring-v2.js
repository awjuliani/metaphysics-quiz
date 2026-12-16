// T5. The browser and the offline tools use the same versioned questionnaire.
// All ranking uses integer half-steps. Round only when presenting a percentage.
'use strict';

// On v2 pages the loader binds this after validating the questionnaire.
let Scoring;

function createV2Scoring(dimensions) {
    const axes = ['ontology', 'unity', 'structure', 'manifestation', 'dynamics', 'modality',
        'purpose', 'divinity', 'character', 'goodness', 'harmony'];
    const maximum = 2 * axes.length;
    const codes = new Map();
    if (!Array.isArray(dimensions) || dimensions.length !== axes.length) {
        throw new TypeError('Expected eleven T5 questions');
    }
    for (const {id, options} of dimensions) {
        if (!axes.includes(id) || codes.has(id) || !Array.isArray(options) || options.length !== 4) {
            throw new TypeError('Invalid T5 dimension ' + id);
        }
        const values = new Map();
        const remaining = new Set(['10', '01', '11', '00']);
        for (const {value, code} of options) {
            if (typeof value !== 'string' || !value.trim() || values.has(value) || !remaining.delete(code)) {
                throw new TypeError('Invalid T5 option on ' + id);
            }
            values.set(value, code);
        }
        if (values.get('Both') !== '11' || values.get('Neither') !== '00') {
            throw new TypeError('Invalid T5 corner on ' + id);
        }
        codes.set(id, values);
    }

    function code(id, value) {
        const bits = codes.get(id)?.get(value);
        if (!bits) throw new TypeError('Invalid T5 answer on ' + id);
        return bits;
    }

    function validateProfile(profile) {
        if (!profile || typeof profile !== 'object' || Array.isArray(profile) ||
            Object.keys(profile).length !== axes.length) throw new TypeError('Expected a complete T5 profile');
        for (const id of axes) {
            if (!Object.hasOwn(profile, id)) throw new TypeError('Missing T5 answer on ' + id);
            code(id, profile[id]);
        }
    }

    function validateCatalogue(systems) {
        if (!Array.isArray(systems) || !systems.length) throw new TypeError('Missing T5 systems');
        const ids = new Set(), names = new Set(), profiles = new Set();
        for (const {id, name, profile} of systems) {
            validateProfile(profile);
            const key = axes.map(axis => code(axis, profile[axis])).join('');
            if (typeof id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) ||
                typeof name !== 'string' || !name.trim() || ids.has(id) || names.has(name) || profiles.has(key)) {
                throw new TypeError('Invalid or duplicate T5 entry ' + id);
            }
            ids.add(id);
            names.add(name);
            profiles.add(key);
        }
    }

    function dimensionDistance(id, left, right) {
        const a = code(id, left), b = code(id, right);
        // Equal sets include two empty sets. Unequal sets intersect only if
        // one is Both and the other affirms a single pole.
        if (a === b) return 0;
        return (parseInt(a, 2) & parseInt(b, 2)) ? 1 : 2;
    }

    function similarity(distance) {
        if (!Number.isInteger(distance) || distance < 0 || distance > maximum) {
            throw new RangeError('Invalid T5 distance');
        }
        return 100 * (maximum - distance) / maximum;
    }

    function compare(left, right) {
        validateProfile(left);
        validateProfile(right);
        let distance = 0;
        const differences = axes.map(id => {
            const cost = dimensionDistance(id, left[id], right[id]);
            distance += cost;
            return {id, distance: cost, category: ['exact', 'partial', 'no-overlap'][cost]};
        });
        return {distance, maximum, percentage: similarity(distance), differences};
    }

    function rank(profile, systems) {
        validateCatalogue(systems);
        const groups = new Map();
        for (const system of systems) {
            const result = compare(profile, system.profile);
            if (!groups.has(result.distance)) groups.set(result.distance, []);
            groups.get(result.distance).push({system, ...result});
        }
        return [...groups].sort(([a], [b]) => a - b).map(([distance, matches]) => ({
            distance, matches: matches.sort((a, b) => a.system.name.localeCompare(b.system.name, 'en'))
        }));
    }

    return {maximum, code, validateProfile, validateCatalogue, dimensionDistance, similarity, compare, rank};
}

if (typeof module !== 'undefined') module.exports = createV2Scoring;
