document.addEventListener('DOMContentLoaded', async () => {

    const tooltip = document.getElementById('tooltip');

    function element(tag, className, text) {
        const node = document.createElement(tag);
        node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function moveTooltip(event) {
        const maxX = window.innerWidth - tooltip.offsetWidth - 20;
        tooltip.style.left = Math.max(6,Math.min(event.clientX + 15, maxX)) + 'px';
        tooltip.style.top = Math.max(4,Math.min(event.clientY + 15, window.innerHeight - tooltip.offsetHeight - 8)) + 'px';
    }

    function systemLink(system, className, suffix) {
        const link = element('a', className + ' system-link', system.name + suffix);
        link.href = 'explore.html#' + getSystemSlug(system.name);
        link.dataset.system = system.name;
        link.onmouseenter = event => {
            tooltip.replaceChildren(element('h3', '', system.name), element('p', '', system.description));
            tooltip.style.opacity = '1';
            moveTooltip(event);
        };
        link.onmousemove = moveTooltip;
        link.onmouseleave = () => { tooltip.style.opacity = '0'; };
        return link;
    }

    function preference({system, mean, deviation}, index, stated) {
        const percentage = Math.round(mean);
        const spread = Math.round(deviation);
        const suffix = spread ? ` ± ${spread}%` : '';
        const min = Math.max(0, percentage - spread);
        const max = Math.min(100, percentage + spread);
        const row = element('div', 'preference-item ' + (system === stated ? 'top-choice' : 'runner-up'));
        const bar = element('div', 'pref-bar');
        bar.style.width = max + '%';
        bar.style.setProperty('--fade-start', (max ? 100 * min / max : 100) + '%');
        const marker = element('div', 'pref-bar-mean');
        marker.style.left = percentage + '%';
        const chart = element('div', 'pref-bar-container');
        chart.append(bar, marker);
        row.append(
            element('span', 'pref-label', index ? `#${index + 1} Match` : 'Top Match'),
            systemLink(system, 'pref-value', ` (${percentage}%${suffix})`),
            chart
        );
        return row;
    }

    function commitment(llm, stated, top) {
        const card = element('div', 'stated-commitment-card');
        const content = element('div', 'sc-content');
        const count = llm.stated_commitment_distribution?.[stated.name] || 0;
        const valid = llm.valid_direct_picks ?? llm.runs;
        const label = count === valid ? 'Unanimity' : count > valid / 2 ? 'Majority' : 'Plurality';
        content.append(element('span', 'sc-label', 'Stated Commitment'),
            systemLink(stated, 'sc-value', ` (${label})`));
        if (top) {
            const score = Scoring.compare(stated.profile, top.profile);
            const similarity = element('div', 'sc-similarity');
            similarity.append(element('span', 'similarity-percent', Math.round(score.percentage) + '%'),
                ' match with quiz result');
            content.append(similarity);
        }
        const run = llm.run_details?.find(r => r.stated_commitment === stated.name);
        if (typeof run?.stated_explanation === 'string' && run.stated_explanation) {
            content.append(element('p', 'sc-explanation', `"${run.stated_explanation}"`));
        }
        card.append(content);
        return card;
    }

    try {
        const [results, {systems}] = await Promise.all([fetchData('data/batch_results.json'), loadQuizData()]);
        const catalogue = new Map(systems.map(system => [system.name, system]));
        const container = document.getElementById('llm-container');
        for (const llm of results.sort((a, b) => String(a.model).localeCompare(String(b.model)))) {
            if (typeof llm.model !== 'string' || !Number.isSafeInteger(llm.runs) || llm.runs < 1) continue;
            const card = element('div', 'llm-card');
            const header = element('div', 'llm-header');
            const title = element('h2', 'llm-name');
            if (/^[\w-]+\/[\w-][\w.:-]*$/.test(llm.model)) {
                const link = element('a', 'model-link', llm.model);
                link.href = 'https://openrouter.ai/' + llm.model;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                title.append(link);
            } else {
                title.textContent = llm.model;
            }
            header.append(title, element('span', 'run-count', llm.runs + ' runs'));
            card.append(header);

            const matches = [];
            for (const [name, values] of Object.entries(llm.per_system_runs)) {
                const system = catalogue.get(name);
                if (!system) continue;
                const {mean, deviation} = Scoring.summarize(values, llm.runs);
                matches.push({ system, mean, deviation });
            }
            matches.sort((a, b) => b.mean - a.mean);
            const stated = catalogue.get(llm.stated_commitment);
            if (stated) card.append(commitment(llm, stated, matches[0]?.system));
            const list = element('div', 'preference-section');
            matches.slice(0, 5).forEach((m, i) => list.append(preference(m, i, stated)));
            card.append(list);
            container.append(card);
        }
    } catch (error) {
        showLoadError(error);
    }
});
