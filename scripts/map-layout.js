// Offline only. Coordinates are derived from v1 distances, never used to score them.
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const Scoring = require('../js/distance-calc');
const Catalogue = require('../js/catalogue');
const baseline = fs.readFileSync(path.resolve(__dirname, '../data/systems.json'));
const dimensions = require('../data/dimensions.json');
const original = require('../data/systems_map.json');

// Derive the distance and neighborhood constraints from the supplied catalogue bytes.
function forCatalogue(bytes, {seed = 19, spread = 1.65} = {}) {
    const systems = JSON.parse(bytes);
    Scoring.validateCatalogue(dimensions, systems);
    const matrix = systems.map((a) => systems.map((b) => Scoring.compare(a.profile, b.profile).distance));
    const old = systems.flatMap((s) => {
        const { x, y } = original.find((p) => p.name === s.name);
        return [x, y];
    });
    return {
        ...forMatrix(matrix, {seed, spread, old}),
        artifact: xy => artifact(xy, systems, seed, sha256(bytes), matrix, spread),
    };
}

// Research projections can reuse the same optimizer without producing a release artifact.
function forMatrix(matrix, {seed, spread, old = []}) {
    const n = matrix.length;
    const rows = matrix.map((row) => {
        const order = row
            .map((_, i) => i)
            .filter((i) => row[i])
            .sort((a, b) => row[a] - row[b]);
        const ties = order.filter((i) => row[i] === row[order[0]]);
        return { order, ties };
    });
    const pairs = [];
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < i; j++) pairs.push([i, j, matrix[i][j]]);
    }

    const geometry = {matrix, pairs, rows, spread};
    return {
        candidates: () => candidates(geometry, old, seed),
        measure: xy => measure(xy, geometry),
    };
}

function distances(xy, matrix) {
    return matrix.map((row, i) =>
        row.map((_, j) => Math.hypot(xy[2 * i] - xy[2 * j], xy[2 * i + 1] - xy[2 * j + 1])),
    );
}

function measure(xy, {matrix, rows, pairs}) {
    if (!xy.every(Number.isFinite)) throw Error('Invalid fit');
    const r = distances(xy, matrix);
    const metrics = { misses: 0, ties: 0, total: 0, top3: 0, top5: 0 };
    rows.forEach(({ order, ties }, i) => {
        const plotted = [...order].sort((a, b) => r[i][a] - r[i][b]);
        if (!ties.includes(plotted[0])) metrics.misses++;
        metrics.ties += plotted.slice(0, ties.length).filter((j) => ties.includes(j)).length;
        metrics.total += ties.length;
        for (const k of [3, 5]) {
            metrics['top' + k] += plotted
                .slice(0, k)
                .filter((j) => matrix[i][j] <= matrix[i][order[k - 1]]).length;
        }
    });
    let product = 0,
        fit = 0,
        truth = 0,
        min = Infinity,
        max = 0;
    for (const [i, j, d] of pairs) {
        const l = r[i][j];
        product += d * l;
        truth += d * d;
        fit += l * l;
        min = Math.min(min, l);
        max = Math.max(max, l);
    }
    metrics.stress = Math.sqrt(1 - (product * product) / (fit * truth)).toFixed(4);
    metrics.spacing = (min / max).toFixed(4);
    metrics.margin = Math.min(
        ...rows.map(
            ({ order, ties }, i) =>
                Math.min(...order.slice(ties.length).map((j) => r[i][j])) -
                Math.min(...ties.map((j) => r[i][j])),
        ),
    ).toFixed(2);
    return metrics;
}

// Minimize pairwise stress, optionally adding ranking constraints at each anchor.
function fit({matrix, pairs, rows, spread}, start, kind, weight = 22, margin = 0.65) {
    const n = matrix.length;
    const xy = Float64Array.from(start);
    const grad = new Float64Array(xy.length);
    const r = new Float64Array(n * n);
    const dr = new Float64Array(n * n);
    const targets = pairs.map(([i, j, d]) => (kind === 'sqrt' ? Math.sqrt(d) : d));
    const local = kind === 'local';
    const velocity = new Float64Array(xy.length);
    const energy = new Float64Array(xy.length);
    // Compare each closest system against every outsider. Add lighter penalties
    // around the third and fifth ranks, skipping ties across each cutoff.
    const constraints = [];
    if (local)
        rows.forEach(({ order, ties }, i) => {
            for (const j of ties) {
                for (const k of order.slice(ties.length)) constraints.push([i * n + j, i * n + k, weight]);
            }
            for (const m of [3, 5]) {
                const cutoff = matrix[i][order[m - 1]];
                for (const j of order.filter((j) => matrix[i][j] < cutoff)) {
                    for (const k of order.filter((k) => matrix[i][k] > cutoff))
                        constraints.push([i * n + j, i * n + k, 1.5]);
                }
            }
        });
    for (let step = 0; step < 600; step++) {
        grad.fill(0);
        dr.fill(0);
        for (let t = 0; t < pairs.length; t++) {
            const [i, j, d] = pairs[t];
            const length = Math.sqrt((xy[2 * i] - xy[2 * j]) ** 2 + (xy[2 * i + 1] - xy[2 * j + 1]) ** 2);
            r[i * n + j] = r[j * n + i] = length;
            dr[i * n + j] = local
                ? (length - d) * (1 + 8 / (d * d)) +
                  (80 + Math.max(0, step - 400) * 0.8) * Math.min(0, length - spread)
                : length - targets[t];
        }
        for (const [near, far, w] of constraints) {
            const penalty = w * Math.max(0, r[near] - r[far] + margin);
            dr[near] += penalty;
            dr[far] -= penalty;
        }
        // After settling, protect the best representative of each nearest set.
        if (local && step >= 200)
            rows.forEach(({ order, ties }, i) => {
                const offset = i * n;
                const nearest = ties.reduce((a, b) => (r[offset + a] < r[offset + b] ? a : b));
                for (let t = ties.length; t < order.length; t++) {
                    const far = offset + order[t];
                    const penalty = 350 * Math.max(0, r[offset + nearest] - r[far] + 0.55);
                    dr[offset + nearest] += penalty;
                    dr[far] -= penalty;
                }
            });
        for (const [i, j] of pairs) {
            const f = (dr[i * n + j] + dr[j * n + i]) / Math.max(r[i * n + j], 1e-9);
            for (let axis = 0; axis < 2; axis++) {
                const force = f * (xy[2 * i + axis] - xy[2 * j + axis]);
                grad[2 * i + axis] += force;
                grad[2 * j + axis] -= force;
            }
        }
        // Decay the step size while adapting it per coordinate.
        const rate = 0.12 * (1 - step / 600);
        for (let h = 0; h < xy.length; h++) {
            velocity[h] = 0.9 * velocity[h] + 0.1 * grad[h];
            energy[h] = 0.99 * energy[h] + 0.01 * grad[h] ** 2;
            xy[h] -= (rate * velocity[h]) / (Math.sqrt(energy[h]) + 1e-8);
        }
    }
    return Array.from(xy);
}
function randomStart(n, seed) {
    return Array.from({length: 2 * n}, () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return (seed / 2 ** 32 - 0.5) * 12;
    });
}

const sha256 = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
const output = path.resolve(__dirname, '../data/map-v1.3.json');

function layout(xy) {
    const bounds = [0, 1].map((axis) => {
        const values = xy.filter((_, i) => i % 2 === axis);
        const lo = Math.min(...values),
            hi = Math.max(...values);
        return { center: (lo + hi) / 2, span: hi - lo };
    });
    const scale = 180 / Math.max(...bounds.map((b) => b.span));
    // Reflect horizontally to keep the theistic group on the left as in v1.
    return xy.map((value, i) => +((value - bounds[i % 2].center) * scale * (i % 2 ? 1 : -1)).toFixed(4));
}

function candidates(geometry, old, seed) {
    const start = randomStart(geometry.matrix.length, seed);
    const direct = fit(geometry, start, 'direct');
    return {
        ...(old.length ? {original: old} : {}),
        sqrt: layout(fit(geometry, start, 'sqrt')),
        direct: layout(direct),
        local: layout(fit(geometry, direct, 'local')),
    };
}

function artifact(xy, systems, seed, catalogueSha256, matrix, spread) {
    return {
        algorithm: 'neighborhood-stress-v1',
        seed,
        ...(spread === 1.65 ? {} : {spread}),
        scaling: 'uniform',
        catalogueSha256,
        matrixSha256: sha256(JSON.stringify(matrix)),
        points: Object.fromEntries(
            systems.map(({ name }, i) => [Catalogue.id(name), xy.slice(2 * i, 2 * i + 2)]),
        ),
    };
}

const published = forCatalogue(baseline);
if (require.main === module) {
    const {candidates, measure, artifact} = published;
    const layouts = candidates();
    console.table(Object.entries(layouts).map(([name, xy]) => ({ name, ...measure(xy) })));
    if (process.argv.includes('--write')) {
        fs.writeFileSync(output, JSON.stringify(artifact(layouts.local), null, 2) + '\n');
    }
}
module.exports = { ...published, forCatalogue, forMatrix };
