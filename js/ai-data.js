// Presentation of schema 1. The offline report owns the scoring, means and denominators.
const AiData = (() => {
    const labels = ['Closest on average', 'Most frequent match', 'Most frequent selection'];
    const providers = {
        anthropic: 'Anthropic', deepseek: 'DeepSeek', google: 'Google', openai: 'OpenAI',
        'x-ai': 'xAI', mistralai: 'Mistral AI', qwen: 'Alibaba',
    };

    function check(ok) {
        if (!ok) throw new Error('Invalid AI quiz report');
    }

    function count(n, maximum) {
        return Number.isSafeInteger(n) && n >= 0 && n <= maximum;
    }

    function sum(counts) {
        return Object.values(counts).reduce((n, value) => n + value, 0);
    }

    function scores(view, menu, total) {
        if (!total) {
            check(view === null);
            // A failed quiz still has an independent direct question.
            return new Map([...menu].map(system => [system, {system, mean: null, first: null}]));
        }
        check(view.systems.length === menu.size);
        const rows = new Map();
        for (const row of view.systems) {
            check(menu.has(row.system) && !rows.has(row.system) && count(row.first, total));
            check(count(row.distanceSum, total * 16) && Number.isFinite(row.deviation) && row.deviation >= 0);
            check(row.mean === (total * 16 - row.distanceSum) * 6.25 / total);
            rows.set(row.system, row);
        }
        return rows;
    }

    // Each condition is its own observation, even when the model version repeats.
    function prepare(report, dimensions, systems) {
        const rescored = report.commonCatalogue === Catalogue.current.catalogue && report.rescoredFrom === 'v1-40';
        check(report.schema === 1 && report.scoring === 'v1' && (rescored || report.commonCatalogue === 'v1-40'));
        const validId = id => typeof id === 'string' && /^[a-z0-9][a-z0-9.-]*$/.test(id);
        const registry = new Map(report.models.map(model => [model.version, model]));
        const catalogue = new Set(systems.map(system => Catalogue.id(system.name)));
        check(registry.size === report.models.length && report.series.length > 0);
        const studies = new Map();
        for (const series of report.series) {
            if (!studies.has(series.version)) studies.set(series.version, []);
            studies.get(series.version).push(series);
        }
        const ids = new Set();
        const entries = report.series.map(series => {
            const {version, study, condition, summary, runs} = series;
            const model = registry.get(version);
            check(model && [version, model.family, study, condition].every(validId));
            check(typeof model.label === 'string' && Number.isSafeInteger(model.releaseOrder));
            const siblings = studies.get(version);
            const id = siblings.length > 1 ? [version, study, condition].join('/') : version;
            check(!ids.has(id));
            ids.add(id);
            const {validQuizzes: total, direct, profiles} = summary;
            check(count(total, runs.length) && count(profiles, total));
            check(total === runs.filter(run => run.answers !== null).length);
            check(summary.replicates === runs.length && count(direct.valid, runs.length));
            const menu = new Set(Object.keys(direct.counts));
            check(series.catalogue === 'v1-34' ? menu.size === 34 : series.catalogue === 'v1-40' && menu.size === 40);
            const directCounts = new Map([...menu].map(id => [id, 0]));
            const statuses = {valid: 0, missing: 0, invalid: 0};
            for (const {direct: {status, system}} of runs) {
                check(Object.hasOwn(statuses, status));
                statuses[status]++;
                if (status === 'valid') {
                    check(menu.has(system));
                    directCounts.set(system, directCounts.get(system) + 1);
                } else check(system === null);
            }
            for (const [status, n] of Object.entries(statuses)) check(direct[status] === n);
            for (const [id, n] of directCounts) check(catalogue.has(id) && direct.counts[id] === n);
            const common = scores(summary.common, catalogue, total);
            const original = rescored || menu.size === 34 ? scores(summary.original, menu, total) : common;
            const previous = rescored && menu.size === 34 ? scores(summary.previous, catalogue, total) : null;
            const answers = dimensions.map(dim => {
                const counts = summary.answers[dim.id];
                const values = dim.options.map(o => o.value);
                check(Object.keys(counts).length === 4 && sum(counts) === total);
                check(values.every(value => count(counts[value], total)));
                const max = Math.max(...Object.values(counts));
                const top = total ? values.filter(value => counts[value] === max) : [];
                return {dim, values, counts, max, top, total};
            });
            const quotes = runs.filter(run => run.direct.status === 'valid' && run.direct.explanation);
            for (const run of quotes) {
                check(typeof run.direct.explanation === 'string');
                check(Number.isSafeInteger(run.replicate) && run.replicate > 0);
            }
            const provider = model.model?.split('/')[0];
            const numbered = siblings.filter(s => protocolOf(s) === protocolOf(series)).length > 1;
            const label = model.label + (numbered ? ' · ' + study + ' / ' + condition : '');
            return {
                id, label, numbered, version, model, provider: Object.hasOwn(providers, provider) ? providers[provider] : provider,
                series, common, original, previous, total, answers, quotes, directCounts, profiles,
                valid: direct.valid, size: menu.size,
            };
        });
        // A bare version URL must still open the archive after a repeat study.
        entries.sort((a, b) => a.model.family.localeCompare(b.model.family, 'en') ||
            a.model.releaseOrder - b.model.releaseOrder ||
            Number(b.series.origin === 'reconstructed') - Number(a.series.origin === 'reconstructed') ||
            a.id.localeCompare(b.id, 'en'));
        return entries;
    }

    function protocolOf(series) {
        return series.condition === 'revised' ? 'revised' : 'original';
    }

    function activeTab(view) {
        return ['compare', 'families', 'history', 'method'].includes(view) ? view : 'models';
    }

    // Resolve links created before the switch existed. Bare versions historically
    // referred to the archive, and a family link may only exist in one protocol.
    function protocolFor(entries, params) {
        const available = new Set(entries.map(e => protocolOf(e.series)));
        const explicit = params.get('protocol');
        if (available.has(explicit)) return explicit;
        const view = activeTab(params.get('view'));
        const keys = view === 'compare' ? ['a', 'b'] : view === 'models' ? ['model'] : [];
        for (const key of keys) {
            const id = params.get(key);
            const entry = entries.find(e => e.id === id || e.version === id);
            if (entry) return protocolOf(entry.series);
        }
        if (view === 'history' && params.has('family')) {
            const family = params.get('family');
            const matches = [...available].filter(p =>
                families(entries.filter(e => protocolOf(e.series) === p)).has(family));
            if (matches.length === 1) return matches[0];
        }
        return available.has('revised') ? 'revised' : 'original';
    }

    function value(entry, metric, system) {
        if (metric === 2) return entry.directCounts.get(system);
        const row = entry.common.get(system);
        return metric === 0 ? row.mean : row.first;
    }

    function leaders(entry, metric) {
        if (metric === 2 ? !entry.valid : !entry.total) return [];
        const systems = [...entry.common.keys()];
        // Compare the exact stored totals. Rounded display scores can create spurious ties.
        const rank = id => metric === 0 ? -entry.common.get(id).distanceSum : value(entry, metric, id) ?? -1;
        const best = Math.max(...systems.map(rank));
        return systems.filter(id => rank(id) === best);
    }

    function families(entries) {
        const groups = new Map();
        for (const entry of entries) {
            const family = entry.model.family;
            if (!groups.has(family)) groups.set(family, []);
            groups.get(family).push(entry);
        }
        for (const [id, group] of groups) {
            if (new Set(group.map(e => e.version)).size < 2) groups.delete(id);
        }
        return groups;
    }

    // Choose one study per family, including families with only one release.
    // An evaluation of an older release never displaces a newer model.
    function representatives(entries) {
        const latest = new Map();
        const endDate = entry => entry.series.runs.reduce((end, run) =>
            run.evaluatedOn > end ? run.evaluatedOn : end, '');
        for (const entry of entries) {
            const {family, releaseOrder} = entry.model;
            const prior = latest.get(family);
            if (!prior || releaseOrder > prior.model.releaseOrder ||
                (releaseOrder === prior.model.releaseOrder && endDate(entry) > endDate(prior))) {
                latest.set(family, entry);
            }
        }
        return [...latest.values()];
    }

    // Distance is additive across dimensions. Expanding the option counts gives
    // exactly the sum over the Cartesian product, without visiting every run pair.
    function profileSimilarity(left, right, scoring) {
        const same = left === right;
        // On the diagonal the self-pairs add zero distance. Remove them from
        // the denominator, and count each unordered pair just once for display.
        const count = left.total * (right.total - Number(same));
        if (!count) return null;
        let distance = 0;
        for (const [i, axis] of left.answers.entries()) {
            const other = right.answers[i];
            for (const a of axis.values) {
                for (const b of axis.values) {
                    distance += axis.counts[a] * other.counts[b] * scoring.dimensionDistance(axis.dim.id, a, b);
                }
            }
        }
        return {similarity: scoring.similarity(distance / count), pairs: same ? count / 2 : count};
    }

    return {prepare, families, representatives, labels, value, leaders, profileSimilarity, activeTab, protocolOf, protocolFor};
})();

if (typeof module !== 'undefined') module.exports = AiData;
