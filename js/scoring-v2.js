// T5. The browser and the offline tools use the same versioned questionnaire.
// Symmetric comparisons use steps. Cornerstone matches use integer thirds
// of a step, so neither tie detection nor totals depend on rounding.
'use strict';

// On v2 pages the loader binds this after validating the questionnaire.
let Scoring, QuizScoring;

// Format exact thirds (quiz) and sixths (system pairs) only at the display boundary.
function formatSteps(distance, units) {
    const whole = Math.floor(distance / units);
    const fraction = ['', '⅙', '⅓', '½', '⅔', '⅚'][distance % units * 6 / units];
    return (whole || !fraction ? String(whole) : '') + fraction;
}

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
        // As in v1.9, each differing bit costs one step along the square.
        return Number(a[0] !== b[0]) + Number(a[1] !== b[1]);
    }

    function percent(distance, limit) {
        if (!Number.isInteger(distance) || distance < 0 || distance > limit) {
            throw new RangeError('Invalid T5 distance');
        }
        return 100 * (limit - distance) / limit;
    }

    function similarity(distance) {
        return percent(distance, maximum);
    }

    function compare(left, right) {
        validateProfile(left);
        validateProfile(right);
        let distance = 0;
        const differences = axes.map(id => {
            const cost = dimensionDistance(id, left[id], right[id]);
            distance += cost;
            return {id, distance: cost, category: ['exact', 'adjacent', 'opposite'][cost]};
        });
        return {distance, maximum, percentage: similarity(distance), differences};
    }

    function grouped(systems, evaluate) {
        const groups = new Map();
        for (const system of systems) {
            const result = evaluate(system);
            if (!groups.has(result.distance)) groups.set(result.distance, []);
            groups.get(result.distance).push({system, ...result});
        }
        return [...groups].sort(([a], [b]) => a - b).map(([distance, matches]) => ({
            distance, matches: matches.sort((a, b) => a.system.name.localeCompare(b.system.name, 'en'))
        }));
    }

    function rank(profile, systems) {
        validateCatalogue(systems);
        return grouped(systems, system => compare(profile, system.profile));
    }

    // Only the candidate system supplies the weights. Keep this operation
    // separate from the symmetric profile comparisons used by the map.
    function forQuiz(systems, cornerstones) {
        validateCatalogue(systems);
        const unitsPerStep = 3, trioSize = 3;
        const limit = unitsPerStep * maximum + 2 * trioSize;
        if (!cornerstones || Array.isArray(cornerstones) || Object.keys(cornerstones).length !== systems.length) {
            throw new TypeError('Expected one cornerstone trio per system');
        }
        const targets = new Map();
        const seen = new Set();
        for (const {id, profile} of systems) {
            const trio = cornerstones[id];
            const keys = Object.keys(trio ?? {}).sort();
            if (!Object.hasOwn(cornerstones, id) || keys.length !== trioSize ||
                keys.some(key => !codes.has(key) || trio[key] !== profile[key])) {
                throw new TypeError('Invalid cornerstone trio for ' + id);
            }
            const signature = JSON.stringify(keys.map(key => [key, trio[key]]));
            if (seen.has(signature)) throw new TypeError('Duplicate cornerstone trio for ' + id);
            seen.add(signature);
            targets.set(id, {profile, keys: new Set(keys)});
        }
        function weight(systemId, axis) {
            if (!targets.has(systemId) || !codes.has(axis)) throw new TypeError('Unknown system or dimension');
            return unitsPerStep + Number(targets.get(systemId).keys.has(axis));
        }
        function match(profile, systemId) {
            const target = targets.get(systemId);
            if (!target) throw new TypeError('Unknown quiz target');
            const result = compare(profile, target.profile);
            let distance = 0;
            for (const row of result.differences) {
                const units = weight(systemId, row.id);
                row.cornerstone = units > unitsPerStep;
                row.weightedDistance = units * row.distance;
                distance += row.weightedDistance;
            }
            return {distance, maximum:limit, percentage:percent(distance, limit), differences:result.differences};
        }
        // Average the two directional distances. Summing the two integer
        // weights expresses this mean in sixths without losing exact ties.
        function compareSystems(leftId, rightId) {
            const left = targets.get(leftId), right = targets.get(rightId);
            if (!left || !right) throw new TypeError('Unknown system');
            const result = compare(left.profile, right.profile);
            let distance = 0;
            for (const row of result.differences) {
                const units = weight(leftId, row.id) + weight(rightId, row.id);
                row.weightedDistance = units * row.distance;
                distance += row.weightedDistance;
            }
            return {distance, maximum:2 * limit, percentage:percent(distance, 2 * limit),
                differences:result.differences};
        }
        return {
            compareSystems, pairUnits:2 * unitsPerStep,
            rankPeers:(id, peers) => grouped(peers.filter(s => s.id !== id), s => compareSystems(id, s.id)),
            maximum:limit, unitsPerStep, similarity:distance => percent(distance, limit), weight, match,
            rank:profile => grouped(systems, system => match(profile, system.id))
        };
    }

    return {maximum, code, validateProfile, validateCatalogue, dimensionDistance, similarity, compare, rank, forQuiz};
}

if (typeof module !== 'undefined') module.exports = createV2Scoring;
