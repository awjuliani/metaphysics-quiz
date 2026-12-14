initDataLoader(({ systems, dimensions }) => {
    const nav = document.getElementById('alpha-nav');
    const grid = document.getElementById('systems-grid');
    const search = document.getElementById('system-search');
    const clear = document.getElementById('clear-search');
    const status = document.getElementById('search-status');
    const entries = [];
    let lastLetter;
    for (const system of [...systems].sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
        const article = document.createElement('article');
        article.className = 'system-card columns';
        article.id = Catalogue.id(system.name);
        const letter = system.name[0];
        if (lastLetter !== letter) {
            const link = document.createElement('a');
            link.textContent = letter;
            link.href = '#' + article.id;
            nav.append(link);
            lastLetter = letter;
        }
        const profile = dimensions.map(({ id, label }) =>
            `<div><dt>${label}</dt><dd><a href="dimensions.html#${id}">${system.profile[id]}</a></dd></div>`
        ).join('');
        article.innerHTML = `
            <div class="prose">
                <h2><a class="permalink" href="#${article.id}">${system.name}</a></h2>
                ${systemDescription(system)}
            </div>
            <div>
                <dl>${profile}</dl>
                <div class="catalogue-actions">
                    <a class="action-link" href="${Catalogue.comparison(system.name)}">Compare</a>
                    <a class="action-link" href="${Catalogue.mapLink(system.name)}">View on map</a>
                    <button class="text-button">Copy link</button>
                    <a class="small" href="contribute.html?system=${article.id}#classification">Suggest a correction</a>
                </div>
            </div>`;
        setupCopyLink(article.querySelector('button'), () => Catalogue.profile(system.name));
        grid.append(article);
        entries.push({ article, key: Catalogue.searchKey(system.name + ' ' + system.primary_source) });
    }

    function filter() {
        const query = search.value.trim();
        const words = Catalogue.searchKey(query).split(' ').filter(Boolean);
        let count = 0;
        for (const { article, key } of entries) {
            article.hidden = !!query && (!words.length || !words.every(word => key.includes(word)));
            if (!article.hidden) count++;
        }
        clear.hidden = !search.value;
        nav.hidden = !!query;
        status.textContent = !query ? '' : count
            ? `${count} of ${systems.length} systems`
            : 'No matches. Try a different system, author or title.';
    }

    function followLink() {
        let name;
        try {
            name = Catalogue.resolve(decodeURIComponent(location.hash.slice(1)));
        } catch {
            // An invalid escape sequence should leave the catalogue usable.
        }
        if (!name) return;
        search.value = '';
        filter();
        const id = Catalogue.id(name);
        if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
        document.getElementById(id).scrollIntoView();
    }
    search.oninput = () => {
        if (location.hash) history.replaceState(null, '', location.pathname);
        filter();
    };
    clear.onclick = () => {
        search.value = '';
        filter();
        search.focus();
    };
    window.addEventListener('hashchange', followLink);
    filter();
    followLink();
});
