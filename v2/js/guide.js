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
        item.innerHTML = `<summary><strong class="axis-name">${dimensionIcon(id)}${label}</strong><span>${question}</span></summary>
            <dl>${options.map((o) => `<div><dt>${positionName(o)}</dt><dd>${o.label}</dd></div>`).join('')}</dl>
            <a class="action-link" href="dimensions.html#${id}">Explore ${label.toLowerCase()}</a>`;
        list.append(item);
    }

    const catalogue = Catalogue.alphabetical(systems);
    const reference = catalogue.find((s) => s.name === 'Scientific Materialism');
    const picker = document.getElementById('guide-system');
    document.getElementById('guide-star').innerHTML = cornerstoneStar();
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
                return `<div><dt class="axis-name">${dimensionIcon(id)}${label}${cornerstoneMark(selected, id)}</dt><dd>${position.profile_label}</dd></div>`;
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
                a.insertAdjacentHTML('beforeend', cornerstoneMark(system, ontology.id));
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
    const second = systems.find(s => s.id === 'subjective-idealism');
    const examplesBySystem = [[first, 'trial'], [second, 'trial-core']];
    for (const [system, prefix] of examplesBySystem) {
        document.getElementById(prefix + '-name').innerHTML = system.name + cornerstoneMark(system, ontology.id);
    }
    function scoreTrial() {
        const value = trial.querySelector(':checked').value;
        reset.disabled = value === 'Both';
        document.getElementById('trial-relation').innerHTML =
            'Your answer · ' + positionName(ontology.options.find(o => o.value === value)) +
            ' · ' + positionRelation(ontology.id, first.profile.ontology, value);
        for (const [system, prefix] of examplesBySystem) {
            const result = QuizScoring.match({...system.profile, ontology:value}, system.id);
            document.getElementById(prefix + '-score').textContent = Math.round(result.percentage) + '% similarity';
            document.getElementById(prefix + '-distance').textContent =
                'Distance ' + formatSteps(result.distance, QuizScoring.unitsPerStep) + ' of 24';
        }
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
