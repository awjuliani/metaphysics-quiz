loadQuizData().then(({ systems, dimensions }) => {
    const systemSelect = document.getElementById('correction-system');
    const dimensionSelect = document.getElementById('correction-dimension');
    const preview = document.getElementById('correction-preview');
    const review = document.getElementById('review-issue');
    const params = new URLSearchParams(location.search);
    for (const system of Catalogue.alphabetical(systems)) {
        systemSelect.add(new Option(system.name, Catalogue.id(system.name)));
    }
    for (const dim of dimensions) dimensionSelect.add(new Option(dim.label, dim.id));
    const name = Catalogue.resolve(params.get('system'));
    if (name) systemSelect.value = Catalogue.id(name);
    if (dimensions.some(d => d.id === params.get('dimension'))) dimensionSelect.value = params.get('dimension');

    function update() {
        const system = systems.find(s => s.name === Catalogue.resolve(systemSelect.value));
        const dimension = dimensions.find(d => d.id === dimensionSelect.value);
        const selection = new URLSearchParams();
        if (system) selection.set('system', Catalogue.id(system.name));
        if (dimension) selection.set('dimension', dimension.id);
        history.replaceState(null, '', location.pathname + (selection.size ? '?' + selection : '') + location.hash);
        preview.hidden = !system || !dimension;
        review.removeAttribute('href');
        if (preview.hidden) return;

        // Construct drafts entirely from the public catalogue. Nothing is posted from this page.
        const option = dimension.options.find(o => o.value === system.profile[dimension.id]);
        const statement = option.label;
        const release = 'v__SITE_VERSION__';
        const classification = `${system.name} · ${dimension.label} · ${positionName(option)}`;
        const position = document.getElementById('current-position');
        position.textContent = classification + ' · ' + release;
        const central = cornerstoneMark(system, dimension.id);
        if (central) position.insertAdjacentHTML('beforeend', ' · ' + cornerstoneKey('Cornerstone'));
        document.getElementById('current-statement').textContent = statement;
        if (secondEdition) {
            const note = document.createElement('span');
            note.className = 'reason';
            note.textContent = system.reasons[dimension.id];
            document.getElementById('current-statement').append(note);
        }
        const draft = new URL('https://github.com/awjuliani/metaphysics-quiz/issues/new');
        draft.searchParams.set('title', `Review ${dimension.label} for ${system.name}`);
        draft.searchParams.set('body', [
            'Site version: ' + release,
            'Current classification: ' + classification,
            ...(secondEdition ? ['Cornerstone: ' + (central ? 'Yes' : 'No')] : []),
            'Statement: ' + statement,
            '', 'Proposed position:', '', 'Reasoning:', '', 'Source and passage:', '',
        ].join('\n'));
        review.href = draft.href;
    }
    systemSelect.onchange = dimensionSelect.onchange = update;
    update();
    scrollToEntry();
}).catch(() => {
    // Visitors should still be able to report a broken catalogue.
    document.querySelector('.correction').textContent =
        'The catalogue could not load. You can still submit an issue below.';
});
