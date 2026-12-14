initDataLoader(({ systems, dimensions }) => {
    const catalogue = [...systems].sort((a, b) => a.name.localeCompare(b.name, 'en'));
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

    // Keep the corner orientation used by the scoring illustration in How it works.
    function diagram(id, left, right) {
        const corners = { '10': [5, 20], '11': [20, 5], '01': [35, 20], '00': [20, 35] };
        const [x, y] = corners[Scoring.code(id, left)];
        const [u, v] = corners[Scoring.code(id, right)];
        const shared = left === right;
        return `<svg class="position-diagram" viewBox="0 0 40 40" aria-hidden="true">
            <path d="M5 20 20 5 35 20 20 35Z" fill="none" stroke="var(--edge)" stroke-width="1.5"/>
            <path d="M${x} ${y}L${u} ${v}" stroke="currentColor" stroke-width="2.5"/>
            <circle cx="${x}" cy="${y}" r="${shared ? 5 : 4.5}" fill="var(--tone)"/>
            <circle cx="${u}" cy="${v}" r="${shared ? 2.8 : 4.5}" fill="var(--gold)"
                stroke="var(--paper)" stroke-width="${shared ? 1 : 0}"/>
        </svg>`;
    }

    function dimensionRow({ id, distance }, pair) {
        const dim = dimensions.find(d => d.id === id);
        const positions = pair.map(system => dim.options.find(option => option.value === system.profile[id]));
        const row = document.createElement('details');
        row.className = 'comparison-row';
        row.open = only.checked;
        row.innerHTML = `
            <summary>
                <span class="dimension-heading">
                    <span class="dimension-name">${dim.label}</span>
                    <span class="position-relation">
                        ${diagram(id, positions[0].value, positions[1].value)}
                        ${['Exact', 'Adjacent', 'Opposite'][distance]}
                    </span>
                </span>
                <span class="pair pair-preview">
                    ${pair.map((system, i) => `<span>
                        <span class="system-label">${system.name}</span>
                        <strong>${positions[i].value}</strong>
                    </span>`).join('')}
                </span>
            </summary>
            <div class="comparison-question">
                <span>${dim.question}</span>
                <a class="action-link" href="dimensions.html#${id}">Explore ${dim.label}</a>
            </div>
            <div class="pair statements">
                ${pair.map((system, i) => `<section>
                    <a class="system-label permalink" href="${Catalogue.profile(system.name)}">${system.name}</a>
                    <h3>${positions[i].value}</h3>
                    <p>${positions[i].label}</p>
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
        const { percentage, differences, distance, maximum } = Scoring.compare(a.profile, b.profile);
        view.querySelector('.similarity-score').textContent = `${Math.round(percentage)}% Similar`;
        document.getElementById('similarity-breakdown').textContent = describeAlignment(differences);
        document.getElementById('comparison-distance').textContent =
            `Distance ${distance} of ${maximum} · ${maximum - distance} of ${maximum} matching bits`;
        document.getElementById('comparison-details').innerHTML = [a, b].map(system =>
            `<article class="prose">
                <h2><a class="permalink" href="${Catalogue.profile(system.name)}">${system.name}</a></h2>
                ${systemDescription(system)}
            </article>`
        ).join('');

        const rows = differences.filter(d => !only.checked || d.distance);
        results.replaceChildren(...rows.map(row => dimensionRow(row, [a, b])));
        if (!rows.length) {
            results.insertAdjacentHTML('beforeend', '<p class="empty-state">These profiles agree on all eight dimensions.</p>');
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
            notice.hidden = true;
            render();
            if (!view.hidden) revealChange(view.querySelector('.result-header'));
        };
    });
    if (invalid) {
        notice.hidden = false;
        notice.textContent = 'This link contains an unknown or ambiguous system. Choose a replacement above.';
    }
    only.checked = params.get('differences') === '1';
    only.onchange = render;
    render();
});
