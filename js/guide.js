// The guide reads the catalogue but never starts an attempt or writes quiz answers.
initDataLoader(({ dimensions, systems }) => {
    const ontology = dimensions.find((d) => d.id === 'ontology');
    const choices = document.querySelector('.plain-diamond');
    const explanation = document.getElementById('position-explanation');
    function explainPosition() {
        const position = choices.querySelector(':checked').value;
        explanation.textContent = ontology.options.find((o) => o.value === position).label;
    }
    choices.addEventListener('change', explainPosition);
    explainPosition();

    const questions = {
        ontology: 'What is reality made of?',
        topology: 'Is reality one or many?',
        dynamics: 'How does reality change?',
        teleology: 'What drives reality?',
        manifestation: 'What is the status of the world we perceive?',
        divinity: 'How does the divine relate to the world?',
        character: 'Is ultimate reality personal?',
        axiology: 'Is reality fundamentally good?',
    };
    const list = document.getElementById('guide-dimensions');
    for (const { id, label, options } of dimensions) {
        const item = document.createElement('details');
        item.id = 'guide-' + id;
        item.innerHTML = `<summary><strong>${label}</strong><span>${questions[id]}</span></summary>
            <dl>${options.map((o) => `<div><dt>${o.value}</dt><dd>${o.label}</dd></div>`).join('')}</dl>
            <a class="action-link" href="dimensions.html#${id}">Explore ${label.toLowerCase()}</a>`;
        list.append(item);
    }

    const catalogue = [...systems].sort((a, b) => a.name.localeCompare(b.name, 'en'));
    const reference = catalogue.find((s) => s.name === 'Scientific Materialism');
    const comparison = catalogue.find((s) => s.name === 'Analytic Panpsychism');
    const picker = document.getElementById('guide-system');
    const profile = document.getElementById('guide-profile');
    const link = document.getElementById('guide-system-link');
    const examples = document.getElementById('position-examples');
    for (const system of catalogue) picker.add(new Option(system.name, system.name));
    picker.value = reference.name;
    function showSystem() {
        const selected = catalogue.find((s) => s.name === picker.value);
        profile.innerHTML = dimensions
            .map(({ id, label }) => `<div><dt>${label}</dt><dd>${selected.profile[id]}</dd></div>`)
            .join('');
        link.href = Catalogue.profile(selected.name);
        link.textContent = 'Read about ' + selected.name;
        const position = selected.profile.ontology;
        const matches = catalogue.filter((s) => s.profile.ontology === position);
        document.getElementById('position-count').textContent =
            `${matches.length} systems classified under ${position}`;
        examples.replaceChildren(
            ...matches.map((system) => {
                const a = document.createElement('a');
                a.href = Catalogue.profile(system.name);
                a.className = 'dim-system-link';
                a.textContent = system.name;
                return a;
            })
        );
        revealChange(profile);
    }
    picker.addEventListener('change', showSystem);
    showSystem();

    document.querySelectorAll('#scoring .steps li').forEach((item, distance) => {
        item.insertAdjacentHTML('beforeend', relationExample(distance));
    });
    const trial = document.getElementById('trial-position');
    const reset = document.getElementById('restore-example');
    const original = comparison.profile.ontology;
    const bits = document.querySelector('.bits');
    const corners = document.querySelectorAll('#scoring [data-position]');
    const codes = new Map(
        Array.from(corners, (corner) => [corner.dataset.position, corner.querySelector('.code').textContent])
    );
    const firstCode = codes.get(reference.profile.ontology);
    for (const { value } of ontology.options) trial.add(new Option(value, value));
    function scoreTrial() {
        const second = { ...comparison.profile, ontology: trial.value };
        const { distance, maximum, percentage } = Scoring.compare(reference.profile, second);
        const secondCode = codes.get(second.ontology);
        const unchanged = trial.value === original;
        reset.disabled = unchanged;
        document.getElementById('trial-name').textContent = unchanged
            ? 'Catalogue profile · ' + comparison.name
            : 'Hypothetical profile · ' + trial.value;
        document.getElementById('trial-relation').innerHTML =
            'Ontology · ' + positionRelation('ontology', reference.profile.ontology, trial.value);
        for (const corner of corners) {
            corner.classList.toggle('selected', corner.dataset.position === trial.value);
        }
        document.getElementById('diagram-caption').textContent =
            `The example highlights ${second.ontology} (${secondCode}).`;
        // Only ontology varies. The first square is matter, the second is mind.
        const pair = bits.firstElementChild;
        pair.classList.toggle('matter-differs', firstCode[0] !== secondCode[0]);
        pair.classList.toggle('mind-differs', firstCode[1] !== secondCode[1]);
        document.getElementById('trial-score').textContent = Math.round(percentage) + '% similarity';
        document.getElementById('trial-distance').textContent =
            `${firstCode} vs ${secondCode} · ${maximum - distance} of ${maximum} matching bits · Distance ${distance} of ${maximum}` +
            (percentage === Math.round(percentage) ? '' : ` · ${percentage}% before rounding`);
        revealChange(bits);
    }
    function restore() {
        trial.value = original;
        scoreTrial();
    }
    trial.addEventListener('change', scoreTrial);
    bits.replaceChildren(...dimensions.map(() => document.createElement('span')));
    reset.addEventListener('click', () => {
        trial.focus({ preventScroll: true });
        restore();
    });
    restore();
    // Dynamic sections above the scoring deep link can change its initial offset.
    scrollToEntry();
});
