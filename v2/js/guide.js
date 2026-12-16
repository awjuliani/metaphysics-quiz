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

    const list = document.getElementById('guide-dimensions');
    for (const { id, label, options, question } of dimensions) {
        const item = document.createElement('details');
        item.id = 'guide-' + id;
        item.innerHTML = `<summary><strong>${label}</strong><span>${question}</span></summary>
            <dl>${options.map((o) => `<div><dt>${positionName(o)}</dt><dd>${o.label}</dd></div>`).join('')}</dl>
            <a class="action-link" href="dimensions.html#${id}">Explore ${label.toLowerCase()}</a>`;
        list.append(item);
    }

    const catalogue = Catalogue.alphabetical(systems);
    const reference = catalogue.find((s) => s.name === 'Scientific Materialism');
    const picker = document.getElementById('guide-system');
    const profile = document.getElementById('guide-profile');
    const link = document.getElementById('guide-system-link');
    const examples = document.getElementById('position-examples');
    for (const system of catalogue) picker.add(new Option(system.name, system.name));
    picker.value = reference.name;
    function showSystem() {
        const selected = catalogue.find((s) => s.name === picker.value);
        profile.innerHTML = dimensions
            .map(({ id, label, options }) => {
                const position = options.find(o => o.value === selected.profile[id]);
                return `<div><dt>${label}</dt><dd>${position.profile_label}</dd></div>`;
            })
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
        item.insertAdjacentHTML('beforeend', positionDiagram('01', ['01', '00', '10'][distance]));
    });
    const trial = document.querySelector('#scoring .plain-diamond');
    const reset = document.getElementById('restore-example');
    const first = systems.find(s => s.id === 'classical-theism');
    const second = systems.find(s => s.id === 'evolutionary-theism');
    function scoreTrial() {
        const value = trial.querySelector(':checked').value;
        const result = QuizScoring.match({...second.profile, ontology:value}, first.id);
        const original = value === second.profile.ontology;
        reset.disabled = original;
        document.getElementById('trial-name').textContent = original ? second.name : 'Hypothetical profile';
        document.getElementById('trial-relation').innerHTML =
            first.profile.ontology + ' vs. ' + value + ' · ' + positionRelation('ontology', first.profile.ontology, value);
        document.getElementById('trial-score').textContent = Math.round(result.percentage) + '% similarity';
        document.getElementById('trial-distance').textContent =
            'Distance ' + formatSteps(result.distance, QuizScoring.unitsPerStep) + ' of 24 · Ontology has ordinary weight here.';
        revealChange(document.getElementById('trial-result'));
    }
    trial.onchange = scoreTrial;
    reset.onclick = () => {
        const original = trial.querySelector('[value="Both"]');
        original.checked = true;
        original.focus();
        scoreTrial();
    };
    scoreTrial();
    scrollToEntry();
});
