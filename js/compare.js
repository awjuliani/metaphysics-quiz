initDataLoader(({ systems, dimensions }) => {
    const catalogue = Catalogue.alphabetical(systems);
    const byName = new Map(catalogue.map(system => [system.name, system]));
    const inputs = document.querySelectorAll('.controls select');
    const only = document.getElementById('differences-only');
    const view = document.getElementById('comparison-view');
    const notice = document.getElementById('comparison-notice');
    const params = new URLSearchParams(location.search);
    const results = document.getElementById('comparison-results');
    const resetCopy = setupCopyLink(document.getElementById('copy-comparison'), destination);

    function selection() {
        return Array.from(inputs, input => byName.get(Catalogue.resolve(input.value)));
    }
    function destination() {
        const [a, b] = selection();
        return Catalogue.comparison(a?.name, b?.name, only.checked);
    }

    function dimensionRow({ id, distance, weightedDistance }, pair) {
        const dim = dimensions.find(d => d.id === id);
        const positions = pair.map(system => dim.options.find(option => option.value === system.profile[id]));
        const row = document.createElement('details');
        row.className = 'comparison-row';
        row.dataset.distance = distance;
        row.open = only.checked;
        row.innerHTML = `
            <summary>
                <span class="dimension-heading">
                    <span class="dimension-name">${dimensionIcon(id)}${dim.label}</span>
                    ${positionRelation(id, positions[0].value, positions[1].value)}
                </span>
                <span class="pair pair-preview">
                    ${pair.map((system, i) => `<span>
                        <span class="system-label">${system.name}${cornerstoneMark(system, id)}</span>
                        <strong>${positionName(positions[i])}</strong>
                    </span>`).join('')}
                </span>
            </summary>
            <div class="comparison-question">
                <span>${dim.question}${secondEdition ? ' · Distance ' + formatSteps(weightedDistance, QuizScoring.pairUnits) : ''}</span>
                <a class="action-link" href="dimensions.html#${id}">Explore ${dim.label}</a>
            </div>
            <div class="pair statements">
                ${pair.map((system, i) => `<section>
                    <a class="system-label permalink" href="${Catalogue.profile(system.name)}">${system.name}${cornerstoneMark(system, id)}</a>
                    <h3>${positionName(positions[i])}</h3>
                    <p>${positions[i].label}</p>
                    ${secondEdition ? `<p class="reason">${system.reasons[id]}</p>` : ''}
                </section>`).join('')}
            </div>`;
        return row;
    }

    function render() {
        const [a, b] = selection();
        [a, b].forEach((system, i) => {
            const link = inputs[i].parentElement.querySelector('a');
            link.hidden = !system;
            if (system) {
                link.href = Catalogue.mapLink(system.name);
                link.setAttribute('aria-label', 'View on map · ' + system.name);
            } else {
                link.removeAttribute('href');
                link.removeAttribute('aria-label');
            }
        });
        view.hidden = !a || !b;
        resetCopy();
        if (view.hidden) only.checked = false;
        history.replaceState(null, '', destination());
        if (view.hidden) return;
        const comparison = secondEdition
            ? QuizScoring.compareSystems(a.id, b.id) : Scoring.compare(a.profile, b.profile);
        const { percentage, differences, distance, maximum } = comparison;
        if (secondEdition) {
            const previous = view.querySelector('.score-explanation');
            previous?.remove();
            view.querySelector('.result-header').insertAdjacentHTML('afterend', scoreExplanation(comparison, true));
            if (previous?.open) view.querySelector('.score-explanation').open = true;
        }
        view.querySelector('.similarity-score').textContent = `${Math.round(percentage)}% Similar`;
        document.getElementById('similarity-breakdown').innerHTML = alignmentSummary(differences);
        document.getElementById('comparison-distance').textContent = secondEdition
            ? `Distance ${formatSteps(distance, QuizScoring.pairUnits)} of ${maximum / QuizScoring.pairUnits}`
            : `Distance ${distance} of ${maximum} · ${maximum - distance} of ${maximum} matching bits`;
        document.getElementById('comparison-details').innerHTML = [a, b].map(system =>
            `<article class="prose">
                <h2><a class="permalink" href="${Catalogue.profile(system.name)}">${system.name}</a></h2>
                ${systemDescription(system)}
            </article>`
        ).join('');

        const rows = differences.filter(d => !only.checked || d.distance);
        results.replaceChildren(...rows.map(row => dimensionRow(row, [a, b])));
        if (!rows.length) {
            results.insertAdjacentHTML('beforeend', `<p class="empty-state">These profiles agree on all ${secondEdition ? 'eleven' : 'eight'} dimensions.</p>`);
        }
    }

    let invalid = false;
    inputs.forEach((input, i) => {
        for (const system of catalogue) input.add(new Option(system.name, Catalogue.id(system.name)));
        const key = i === 0 ? 'a' : 'b';
        const name = Catalogue.resolve(params.get(key));
        if (params.has(key) && (!byName.has(name) || params.getAll(key).length > 1)) invalid = true;
        else if (name) input.value = Catalogue.id(name);
        input.onchange = () => {
            document.getElementById('archive-notice')?.remove();
            notice.hidden = true;
            render();
            if (!view.hidden) revealChange(view.querySelector('.result-header'));
        };
    });
    if (invalid) {
        const retired = ['a', 'b'].map(k => params.get(k)).find(k => Catalogue.originalName(k) && !Catalogue.resolve(k));
        if (secondEdition && retired) showArchivedProfile(retired);
        else notice.hidden = false;
        notice.textContent = 'This link contains an unknown or ambiguous system. Choose a replacement above.';
    }
    only.checked = params.get('differences') === '1';
    only.onchange = render;
    render();
});
