// Presentation of schema 1. The offline report owns the scoring, means and denominators.
const AiData = (() => {
    const labels = ['Closest on average', 'First most often', 'Top direct choice'];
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
        check(report.schema === 1 && report.scoring === 'v1' && report.commonCatalogue === 'v1-40');
        const validId = id => typeof id === 'string' && /^[a-z0-9][a-z0-9.-]*$/.test(id);
        const registry = new Map(report.models.map(model => [model.version, model]));
        const catalogue = new Set(systems.map(system => Catalogue.id(system.name)));
        check(registry.size === report.models.length && report.series.length > 0);
        const versions = new Set();
        const repeated = new Set();
        for (const {version} of report.series) {
            if (versions.has(version)) repeated.add(version);
            versions.add(version);
        }
        const ids = new Set();
        const entries = report.series.map(series => {
            const {version, study, condition, summary, runs} = series;
            const model = registry.get(version);
            check(model && [version, model.family, study, condition].every(validId));
            check(typeof model.label === 'string' && Number.isSafeInteger(model.releaseOrder));
            const id = repeated.has(version) ? [version, study, condition].join('/') : version;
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
            const original = menu.size === 34 ? scores(summary.original, menu, total) : common;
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
            const label = repeated.has(version) ? model.label + ' · ' + study + ' / ' + condition : model.label;
            return {
                id, label, version, model, provider: Object.hasOwn(providers, provider) ? providers[provider] : provider,
                series, common, original, total, answers, quotes, directCounts, profiles,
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

    return {prepare, families, labels, value, leaders};
})();
