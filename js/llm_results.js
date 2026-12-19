'use strict';

(async () => {
    const container = document.getElementById('llm-container');
    const params = new URLSearchParams(location.search);
    const {leaders, value} = AiData;
    const labels = secondEdition ? [...AiData.labels.slice(0, 2), 'Top direct selection'] : AiData.labels;
    const [report, {dimensions, systems}] = await Promise.all([
        fetchData((secondEdition ? 'data/ai-v2.json' : 'data/ai-v1.9.json') + new URL(document.currentScript.src).search), loadQuizData(),
    ]);
    const all = AiData.prepare(report, dimensions, systems, secondEdition);
    if (secondEdition && report.simulation) document.getElementById('simulation-note').hidden = false;
    const protocol = AiData.protocolFor(all, params);
    const revised = protocol === 'revised';
    const entries = all.filter(e => AiData.protocolOf(e.series) === protocol);
    const alternate = all.filter(e => AiData.protocolOf(e.series) !== protocol);
    const families = AiData.families(entries);
    const find = key => entries.find(e => e.id === key) || entries.find(e => e.version === key);
    const view = params.get('view');
    const active = AiData.activeTab(view);
    const selected = active === 'models' ? find(params.get('model')) : undefined;
    const requestedFamily = params.get('family');
    const historyFamily = families.has(requestedFamily) ? requestedFamily :
        families.has('gpt') ? 'gpt' : families.keys().next().value;
    const byName = id => Catalogue.resolve(id);
    const percent = number => number.toFixed(2) + '%';
    const frequency = (n, total) => total ? Number((100 * n / total).toFixed(1)) + '%' : '—';

    // All names, explanations and URL parameters go through DOM text/attribute APIs.
    function el(tag, className, ...children) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        node.append(...children);
        return node;
    }

    function url(options = {}, dataset = protocol) {
        const query = new URLSearchParams(secondEdition ? options : {protocol: dataset, ...options});
        return 'llm_results.html' + (query.size ? '?' + query : '');
    }

    // Use the same selections that render the page and update its URL.
    // A run number or score-table sort belongs only to its original study.
    function switchLink({pair, track} = {}) {
        if (!alternate.length) return;
        const next = revised ? 'original' : 'revised';
        const counterpart = entry => alternate.find(e => e.version === entry.version);
        const options = active === 'models' ? {} : {view: active};
        if (selected) {
            const other = counterpart(selected);
            if (other) {
                options.model = other.id;
                if (view === 'scores') options.view = view;
            }
        } else if (active === 'history') {
            if (AiData.families(alternate).has(historyFamily)) options.family = historyFamily;
            if (track) options.track = track;
        } else if (pair) {
            const [a, b] = pair.map(counterpart);
            if (a) options.a = a.id;
            if (b) options.b = b.id;
        }
        document.querySelector('[data-protocol="' + next + '"]').href = url(options, next);
    }

    function link(text, href, style = 'action-link') {
        const node = el('a', style, text);
        node.href = href;
        return node;
    }

    function button(text, className, onClick) {
        const node = el('button', className, text);
        node.type = 'button';
        node.addEventListener('click', onClick);
        return node;
    }

    function select(title, choices, active) {
        const node = el('select');
        node.setAttribute('aria-label', title);
        for (const [id, label] of choices) node.add(new Option(label, id, false, active === id));
        return node;
    }

    function systemLink(id) {
        const name = byName(id);
        return link(name, Catalogue.profile(name), 'system-link');
    }

    function line(...children) {
        return el('div', 'ai-line', ...children);
    }

    function note(text) {
        return el('p', 'small ai-note', text);
    }

    function comparisonUrl(a, b) {
        return url({view: 'compare', a: a.id, b: b.id});
    }

    function familyName(id) {
        const group = families.get(id);
        if (!group) return '';
        const words = group[0].model.label.split(' ');
        // Compare whole words so GPT-5 doesn't become the prefix stripped from GPT-5.1.
        while (words.length && !group.every(e => e.model.label.startsWith(words.join(' ') + ' '))) words.pop();
        return words.join(' ') || id.toUpperCase();
    }

    function provenance(entry) {
        const {origin, runs, collection} = entry.series;
        if (report.simulation) return 'Simulated responses for layout review';
        if (origin === 'reconstructed') return 'Reconstructed from archived scores';
        const dates = runs.map(r => r.evaluatedOn).filter(Boolean).sort();
        const range = dates.length ? ' · ' + dates[0] + (dates[0] === dates.at(-1) ? '' : ' to ' + dates.at(-1)) + ' UTC' : '';
        const route = collection ? ' · Route ' + collection.provider : '';
        const limit = collection?.maxTokens ? ' · Requested limit ' + collection.maxTokens.toLocaleString('en') + ' tokens' : '';
        const revision = entry.series.revision ? ' · Checkpoint ' + entry.series.revision : '';
        const format = collection?.responseFormat === 'prompt-only' ? ' · JSON requested by prompt only' : '';
        return 'Recorded answers' + range + revision + route + limit + format;
    }

    function methodNote(group, across = false) {
        const differs = field => new Set(group.map(e => JSON.stringify(e.series[field]))).size > 1;
        const changes = [];
        if (differs('questionnaire')) changes.push('question wording');
        if (differs('catalogue')) changes.push('direct-choice menus');
        if (new Set(group.map(e => e.series.collection?.responseFormat)).size > 1) changes.push('JSON formatting support');
        if (differs('protocol') || differs('condition')) changes.push('collection method');
        else if (new Set(group.map(e => e.series.collection?.maxTokens)).size > 1) changes.push('output limits');
        const explanation = across ? 'Each score averages all pairs of valid quiz responses. Direct choices are excluded.' :
            secondEdition ? 'Each quiz is scored against the same 44 systems. Direct choices are collected separately.' :
            'Quiz scores use the same 40 systems. Direct choices retain their original menus.';
        const text = note((changes.length ? 'These evaluations differ in ' + changes.join(' and ') + '. ' : '') + explanation);
        const details = el('details', 'ai-sources', el('summary', '', 'Evaluation details'));
        if (changes.length && !across) details.open = true;
        for (const entry of group) {
            const {questionnaire, protocol} = entry.series;
            details.append(el('p', 'small', el('strong', '', entry.numbered ?
                versionLabel(entry) + ' · ' + entry.label : entry.label), ' · Questionnaire ' + questionnaire +
                ' · ' + entry.size + ' choices · ' + (protocol ? 'Protocol ' + protocol : 'Protocol unknown') +
                ' · ' + provenance(entry)));
        }
        return el('div', '', text, details);
    }

    // The three headline measures use different denominators.
    function result(entry, metric, clickable = true) {
        const ids = leaders(entry, metric);
        const field = el('span', 'ai-result');
        if (!ids.length) {
            field.textContent = metric === 2 ? 'No valid choices' : 'No valid quizzes';
            return field;
        }
        const names = el('span', 'ai-names');
        ids.forEach((id, i) => {
            if (i) names.append(' & ');
            names.append(clickable ? systemLink(id) : byName(id));
        });
        const n = value(entry, metric, ids[0]);
        const stat = [percent(n), n + ' / ' + entry.total, n + ' / ' + entry.valid][metric];
        const suffix = [' similarity', ' runs, including ties', ' valid picks'][metric];
        const count = el('span', 'ai-count', stat, ids.length > 1 ? ' each' : '');
        if (clickable) count.append(suffix);
        field.append(names, count);
        return field;
    }

    function index() {
        const heading = line(el('h2', '', 'All models'));
        if (families.size) {
            const name = families.size === 1 ? familyName(families.keys().next().value) : 'Model';
            heading.append(link(name + ' lineage', url({view: 'history'})));
        }
        const list = el('ul', 'ai-index');
        for (const entry of entries) {
            const row = link('', url({model: entry.id}), 'ai-index-row');
            row.append(el('span', 'ai-model', entry.label, el('span', 'ai-count', entry.provider)));
            labels.forEach((label, k) => {
                const field = result(entry, k, false);
                field.prepend(el('span', 'ai-index-label', label));
                row.append(field);
            });
            list.append(el('li', '', row));
        }
        container.append(heading,
            el('p', 'ai-description', secondEdition ?
                'We asked each model to take the eleven-question quiz and, separately, to choose a system by name. How closely do the two results agree?' : revised ?
                'Explore how AI models answer the same eight metaphysical questions. Compare their closest quiz matches with the systems they choose by name in a separate question.' :
                'The original quiz showed philosophical labels and asked for the model’s own view or the position it found most coherent.'),
            el('div', 'ai-index-head', ...['Model', ...labels].map(text => el('span', '', text))), list,
            note(secondEdition
                ? 'We average each system’s similarity across valid quizzes. Every system tied for first gets a match. Direct selections count only valid choices by name.'
                : 'Quiz averages use all ' + systems.length + ' systems. First places include ties. Direct choices are shown as a share of valid responses' +
                (revised ? '.' : ' from the original menu of 34 or 40 systems.')));
    }

    function quotes(entry) {
        const runs = entry.quotes;
        const top = leaders(entry, 2);
        let i = runs.findIndex(r => r.replicate === Number(params.get('run')));
        if (i < 0) i = Math.max(0, runs.findIndex(r => top.includes(r.direct.system)));
        const heading = el('div', 'ai-attribution');
        const progress = el('span', 'ai-count');
        const quote = el('blockquote');
        const caption = el('figcaption');
        const figure = el('figure', 'ai-quote');
        const toolbar = el('div', 'ai-switcher', progress);
        for (const step of [-1, 1]) {
            const arrow = button(step < 0 ? '‹' : '›', '', () => {
                i = (i + step + runs.length) % runs.length;
                show();
                history.replaceState(null, '', url({model: entry.id, run: runs[i].replicate}));
                revealChange(quote);
            });
            arrow.setAttribute('aria-label', step < 0 ? 'Previous explanation' : 'Next explanation');
            toolbar.append(arrow);
        }
        toolbar.hidden = runs.length === 1;
        const body = el('div', '', quote, caption);
        body.setAttribute('aria-live', 'polite');
        body.setAttribute('aria-atomic', 'true');
        figure.append(line(heading, toolbar), body);
        function show() {
            const {replicate, direct} = runs[i];
            heading.replaceChildren('On choosing ', systemLink(direct.system));
            const original = secondEdition ? byName(direct.system) : Catalogue.originalName(direct.system);
            if (original !== byName(direct.system)) heading.append(' (listed as ' + original + ')');
            progress.textContent = 'Quote ' + (i + 1) + ' of ' + runs.length;
            quote.textContent = '“' + direct.explanation + '”';
            caption.textContent = entry.model.label + ' · Direct response, run ' + replicate;
        }
        show();
        return figure;
    }

    // Use the same positions as the comparison glyphs and the full scoring guide.
    function diagram(answer, single) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', single ? 'ai-corner' : 'ai-tetra');
        svg.setAttribute('viewBox', '0 0 40 40');
        svg.setAttribute('aria-hidden', 'true');
        const dots = (single ? [single] : answer.values).map(option => {
            const [x, y] = positionCorners[Scoring.code(answer.dim.id, option)];
            const n = answer.counts[option];
            const radius = single ? 4.5 : 1 + 2.3 * Math.sqrt(n / answer.total);
            const style = single || n === answer.max ? 'dominant' : n ? 'minor' : 'empty';
            return `<circle class="${style}" cx="${x}" cy="${y}" r="${radius}"/>`;
        });
        svg.innerHTML = '<path d="M5 20 20 5 35 20 20 35Z"/>' +
            (single ? '' : '<path class="axes" d="M5 20H35M20 5V35"/>') + dots.join('');
        return svg;
    }

    // Keep recorded keys for counts and diagrams. Display the quiz’s short labels.
    function answerName(answer, key) {
        return secondEdition ? positionName(answer.dim.options.find(o => o.value === key)) : key;
    }

    function topAnswer(answer) {
        if (!answer.total) return [el('span', 'ai-choice', 'No valid quizzes')];
        return [diagram(answer), el('span', 'ai-choice', answer.top.map(key => answerName(answer, key)).join(' & ')),
            el('span', 'ai-share', frequency(answer.max, answer.total) + (answer.top.length > 1 ? ' each' : ''))];
    }

    function splits(answer, other) {
        const list = el('span', 'ai-splits');
        for (const option of answer.values) {
            const count = answer.counts[option];
            const label = el('span', 'ai-option-label', diagram(answer, option), el('span', '', answerName(answer, option)));
            const row = el('span', 'ai-option', label, el('span', '', frequency(count, answer.total)));
            if (other) row.append(el('span', '', frequency(other.counts[option], other.total)));
            else row.classList.toggle('ai-top', count === answer.max);
            list.append(row);
        }
        return list;
    }

    function dimensionLabel(dim, className) {
        const label = el('span', className, dim.label);
        label.insertAdjacentHTML('afterbegin', dimensionIcon(dim.id));
        return label;
    }

    function dimensionGrid(entry) {
        const grid = el('div', 'ai-grid');
        const all = button('Full breakdown', 'ai-toggle', () => {
            const open = all.getAttribute('aria-pressed') !== 'true';
            for (const tile of grid.children) tile.setAttribute('aria-pressed', String(open));
            sync();
        });
        function sync() {
            const expanded = !grid.querySelector('[aria-pressed=false]');
            all.setAttribute('aria-pressed', String(expanded));
            all.textContent = expanded ? 'Top answers' : 'Full breakdown';
        }
        for (const answer of entry.answers) {
            const tile = button('', 'ai-tile', () => {
                tile.setAttribute('aria-pressed', String(tile.getAttribute('aria-pressed') !== 'true'));
                tile.classList.remove('preview');
                sync();
            });
            tile.setAttribute('aria-pressed', 'false');
            const detail = answer.values.map(v => answerName(answer, v) + ' ' + frequency(answer.counts[v], answer.total));
            tile.setAttribute('aria-label', answer.dim.label + '. ' + detail.join(', ') + '. Toggle breakdown');
            tile.append(dimensionLabel(answer.dim, 'ai-axis'),
                el('span', 'ai-face', ...topAnswer(answer)), splits(answer));
            tile.onpointerenter = e => { if (e.pointerType === 'mouse') tile.classList.add('preview'); };
            tile.onpointerleave = () => tile.classList.remove('preview');
            grid.append(tile);
        }
        sync();
        container.append(line(el('h3', '', secondEdition ? 'Eleven dimensions' : 'Eight dimensions'), all),
            el('p', 'small', 'Most frequent answers across ' + entry.total + ' runs. Select a square to see all four percentages.'), grid);
    }

    function profile(entry) {
        const title = el('h2', '', entry.label);
        const provider = report.simulation ? 'Example only' : /^[\w-]+\/[\w-][\w.:-]*$/.test(entry.model.model)
            ? link(entry.provider, 'https://openrouter.ai/' + entry.model.model, 'model-link') : entry.provider;
        const actions = el('div', 'links');
        const family = entry.model.family;
        if (families.has(family)) actions.append(link(familyName(family) + ' lineage', url({view: 'history', family})));
        const other = comparisonPartner(entry);
        if (other) actions.append(link('Compare', comparisonUrl(entry, other)));
        const findings = el('dl', 'ai-findings');
        labels.forEach((label, k) => findings.append(el('div', '', el('dt', '', label), el('dd', '', result(entry, k)))));
        const {missing, invalid} = entry.series.summary.direct;
        const unavailable = (missing ? ' · ' + missing + '\u00a0missing' : '') + (invalid ? ' · ' + invalid + '\u00a0invalid' : '');
        container.append(line(link('All models', url(), 'action-link back'),
            link('View all scores', url({model: entry.id, view: 'scores'}))),
            line(el('div', '', title, el('p', 'small', provider, ' · ' + entry.total + ' quiz runs · ' +
                entry.valid + ' valid direct picks' + unavailable)), actions), findings);
        if (entry.series.origin === 'recorded') {
            const omitted = entry.valid - entry.quotes.length;
            const source = el('p', 'small ai-record', provenance(entry) + ' · Protocol ' + entry.series.protocol);
            if (entry.total < entry.series.runs.length) {
                source.append(' · ' + entry.total + ' of ' + entry.series.runs.length + ' quizzes completed');
            }
            if (omitted) source.append(' · ' + entry.quotes.length + ' of ' + entry.valid + ' explanations published');
            container.insertBefore(source, findings);
        }
        if (secondEdition && entry.total) {
            for (const id of leaders(entry, 0)) {
                const system = systems.find(s => s.id === id);
                const summary = el('summary');
                summary.innerHTML = cornerstoneKey(system.name + ' · Cornerstone matches');
                const list = cornerstoneList(system);
                for (const item of list.children) {
                    const axis = item.dataset.axis;
                    const answer = entry.answers.find(a => a.dim.id === axis);
                    const count = answer.counts[system.profile[axis]];
                    item.append(el('dd', 'ai-exact-count', count + ' / ' + entry.total));
                }
                container.append(el('details', 'ai-cornerstones', summary,
                    el('p', 'small', 'These counts show exact matches on the system’s three central answers. Adjacent answers still earn partial credit in the overall score.'),
                    list));
            }
        }
        if (entry.quotes.length) container.append(quotes(entry));
        if (entry.total) dimensionGrid(entry);
        else container.append(note('No valid quizzes were recorded. Direct responses are counted separately.'));
        if (entry.series.origin === 'reconstructed') container.append(note(
            'The eight answers per run were reconstructed from archived scores. Quotations are the recorded explanations for direct choices.'));
    }

    function scoreTable(entry) {
        if (secondEdition) {
            const wrapper = el('div');
            wrapper.id = 'perspective-table';
            container.append(link(entry.label, url({model:entry.id}), 'action-link back'),
                line(el('h2', '', 'System scores'), link('How to read these numbers', url({view:'method'}))),
                note(entry.total + ' valid quizzes · ' + entry.valid + ' valid direct selections · 44 systems'),
                note('Matches include ties. Overall similarity shows the mean ± one standard deviation. ' +
                    (entry.series.catalogue === 'v2-44'
                        ? 'This model chose from a list with Zero Ontology in place of Nahua Process Metaphysics.'
                        : 'Direct selection counts only valid choices by name.')),
                wrapper);
            renderPerspectiveTable({
                total:entry.total, identificationTotal:entry.valid,
                rows:[...entry.common.values()].map(row => ({
                    id:row.system, matches:row.first ?? 0, matchedBits:row.matchedBits ?? 0,
                    overallBits:entry.total * QuizScoring.maximum - (row.distanceSum ?? 0),
                    deviation:row.deviation, identifications:entry.directCounts.get(row.system),
                })),
            }, true);
            return;
        }
        const table = el('table', 'ai-scores');
        const headings = table.createTHead().insertRow();
        const body = table.createTBody();
        const choices = [['common', 'v1.9 · 40 systems']];
        if (entry.previous) choices.push(['previous', 'v1.8 · 40 systems']);
        if (entry.original !== entry.common) choices.push(['original', entry.size === 34
            ? 'Original · 34 systems' : 'v1.8 · 40 systems']);
        const mode = select('Scoring catalogue', choices, params.get('catalogue') || 'common');
        mode.hidden = choices.length === 1;
        const order = ['name', 'mean', 'first', 'direct'];
        let column = Math.max(0, order.indexOf(params.get('sort') || 'mean'));
        let ascending = column === 0;
        if (params.has('order')) ascending = params.get('order') === 'asc';
        const status = el('p', 'small');
        status.setAttribute('role', 'status');
        ['System', 'Mean ± SD', 'First', 'Direct'].forEach((label, i) => {
            const control = button(label, '', () => {
                ascending = i === column ? !ascending : i === 0;
                column = i;
                refresh();
            });
            const heading = el('th', '', control);
            heading.scope = 'col';
            headings.append(heading);
        });
        function refresh() {
            const scores = mode.value === 'original' ? entry.original :
                mode.value === 'previous' ? entry.previous : entry.common;
            status.textContent = scores.size + ' systems · ' + entry.total + ' quiz runs · ' +
                entry.valid + ' valid picks from ' + entry.size + ' systems';
            Array.from(headings.cells).forEach((cell, i) => {
                if (i === column) cell.setAttribute('aria-sort', ascending ? 'ascending' : 'descending');
                else cell.removeAttribute('aria-sort');
            });
            const rows = [...scores.values()].sort((a, b) => {
                const name = byName(a.system).localeCompare(byName(b.system), 'en');
                const direct = entry.directCounts;
                if (column === 3 && direct.has(a.system) !== direct.has(b.system)) return direct.has(a.system) ? -1 : 1;
                const diff = [name, b.distanceSum - a.distanceSum, a.first - b.first,
                    direct.get(a.system) - direct.get(b.system)][column];
                return (ascending ? diff : -diff) || name;
            });
            body.replaceChildren();
            for (const row of rows) {
                const tr = body.insertRow();
                const title = el('th', '', systemLink(row.system));
                title.scope = 'row';
                tr.append(title);
                const mean = tr.insertCell();
                if (entry.total) mean.append(percent(row.mean), el('span', 'ai-count', ' ± ' + row.deviation.toFixed(2)));
                else mean.textContent = '—';
                tr.insertCell().textContent = entry.total ? row.first + '/' + entry.total : '—';
                const direct = entry.directCounts.get(row.system);
                tr.insertCell().textContent = direct == null || !entry.valid ? '—' : direct + '/' + entry.valid;
            }
            history.replaceState(null, '', url({model: entry.id, view: 'scores', catalogue: mode.value,
                sort: order[column], order: ascending ? 'asc' : 'desc'}));
        }
        mode.onchange = refresh;
        container.append(link(entry.label, url({model: entry.id}), 'action-link back'),
            line(el('h2', '', 'System scores'), mode), status,
            note('Mean similarity ± one standard deviation in percentage points. First places include ties. A dash means the system was unavailable or there were no valid responses.'),
            table);
        refresh();
    }

    function comparisonPartner(entry) {
        const family = families.get(entry.model.family);
        return family?.find(e => e.version !== entry.version && e.series.protocol === entry.series.protocol) ||
            family?.find(e => e.version !== entry.version) ||
            entries.find(e => e !== entry);
    }

    function compare() {
        const other = find(params.get('b'));
        const initial = find(params.get('a')) || entries.find(e => e !== other) || entries[0];
        const second = other && other !== initial ? other : entries.find(e => e !== initial);
        if (!second) return index();
        const controls = el('div', 'ai-pair ai-selectors', el('h2', '', 'Compare'));
        const choices = entries.map(e => [e.id, e.label]);
        const inputs = [initial, second].map((entry, i) => {
            const picker = select(i ? 'Second model' : 'First model', choices, entry.id);
            const label = el('label', 'ai-picker', picker, el('span'));
            label.lastChild.setAttribute('aria-hidden', 'true');
            controls.append(label);
            picker.onchange = () => refresh(true);
            return picker;
        });
        const content = el('div', 'ai-comparison');
        const status = el('span', 'small');
        status.setAttribute('role', 'status');
        container.append(controls, content);
        function refresh(changed) {
            const pair = inputs.map(input => find(input.value));
            const [a, b] = pair;
            inputs.forEach((input, i) => {
                for (const option of input.options) option.disabled = option.value === pair[1-i].id;
                input.nextElementSibling.textContent = pair[i].label;
            });
            history.replaceState(null, '', comparisonUrl(a, b));
            switchLink({pair});
            const open = new Set([...content.querySelectorAll('details[open]')].map(row => row.id));
            content.replaceChildren();
            const row = (label, field) => el('div', 'ai-pair ai-pair-row',
                el('span', 'ai-term', label), ...pair.map(field));
            labels.forEach((label, metric) => content.append(row(label, entry => result(entry, metric))));
            content.append(row('Distinct answer profiles', e => el('span', '', e.total ? e.profiles + ' of ' + e.total : '—')));
            const similarity = AiData.profileSimilarity(a, b, Scoring);
            const shared = a.answers.filter((answer, i) => answer.top.some(x => b.answers[i].top.includes(x))).length;
            status.textContent = similarity ? percent(similarity.similarity) + ' profile similarity · Shared top answer on ' +
                shared + ' of ' + dimensions.length + ' dimensions' :
                'Both models need valid quizzes to compare top answers.';
            content.append(line(el('h3', '', 'Most frequent answers'), status),
                el('p', 'small', secondEdition
                    ? 'Profile similarity compares every pair of valid quizzes, weighting all eleven questions equally. Open a dimension to see all four answers. A shared top answer can include a tie.'
                    : 'Select a dimension for the full split. A shared answer can include a tie.'));
            dimensions.forEach((dim, i) => {
                const preview = pair.map(entry => el('span', 'ai-answer', ...topAnswer(entry.answers[i])));
                const summary = el('summary', 'ai-pair', dimensionLabel(dim, 'ai-term'), ...preview);
                const details = el('details', 'ai-comparison-axis', summary,
                    splits(a.answers[i], b.answers[i]), link('Explore ' + dim.label, 'dimensions.html#' + dim.id));
                details.id = dim.id;
                details.open = open.has(dim.id);
                content.append(details);
            });
            content.append(row('', entry => {
                const anchor = link('View profile', url({model: entry.id}));
                anchor.setAttribute('aria-label', 'View ' + entry.label + ' profile');
                return anchor;
            }), methodNote(pair));
            if (changed) revealChange(content);
        }
        refresh(false);
    }

    const measures = ['Average similarity', 'First-place appearances', 'Direct selections'];

    function historyValue(entry, metric, id) {
        const n = value(entry, metric, id);
        const total = metric === 2 ? entry.valid : entry.total;
        return n == null || !total ? '—' : metric ? n + ' / ' + total : percent(n);
    }

    function similarityChart(group, ids) {
        const series = [...ids].map(id => ({
            id, scores: group.map(entry => value(entry, 0, id)),
        }));
        // Keep the same scale across families, extending it for lower scores.
        const minimum = Math.min(50, ...series.flatMap(s => s.scores.filter(Number.isFinite)));
        const step = minimum < 40 ? 20 : 10;
        const low = Math.floor(minimum / step) * step;
        const x = i => 100 * (i + .5) / group.length;
        const y = score => 100 * (100 - score) / (100 - low);
        const version = el('strong', 'ai-chart-version');
        const legend = el('figcaption', 'ai-chart-legend', version);
        const plot = el('div', 'ai-chart-plot');
        const lines = el('div', 'ai-chart-lines');
        lines.setAttribute('aria-hidden', 'true');
        plot.append(lines);
        for (let tick = 100; tick >= low; tick -= step) {
            const rule = el('span', 'ai-chart-rule', el('span', '', tick + '%'));
            rule.style.top = y(tick) + '%';
            lines.append(rule);
        }
        for (const [index, s] of series.entries()) {
            const style = 'ai-series-' + index % 7;
            const trace = el('div', 'ai-trace ' + style);
            s.trace = trace;
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('viewBox', '0 0 100 100');
            svg.setAttribute('preserveAspectRatio', 'none');
            const path = document.createElementNS(svg.namespaceURI, 'path');
            let d = '';
            s.scores.forEach((score, i) => {
                if (score == null) return;
                // A missing quiz series leaves a gap, rather than a zero or a connecting line.
                d += (s.scores[i-1] == null ? 'M' : 'L') + x(i) + ' ' + y(score);
                const point = el('span', 'ai-chart-mark');
                point.style.left = x(i) + '%';
                point.style.top = y(score) + '%';
                trace.append(point);
            });
            path.setAttribute('d', d);
            svg.append(path);
            trace.prepend(svg);
            lines.append(trace);
            s.readout = el('span', 'ai-chart-score');
            s.key = button('', 'ai-chart-key ' + style, () => {
                const highlight = s.key.getAttribute('aria-pressed') !== 'true';
                for (const other of series) {
                    other.key.setAttribute('aria-pressed', highlight && other === s);
                    other.trace.classList.toggle('ai-muted', highlight && other !== s);
                }
            });
            s.key.setAttribute('aria-pressed', 'false');
            s.key.append(el('span', 'ai-chart-mark'), el('span', '', byName(s.id)), s.readout);
            legend.append(s.key);
        }
        const controls = el('div', 'ai-chart-columns');
        const selectVersion = i => {
            version.textContent = group[i].model.label;
            for (const s of series) s.readout.textContent = historyValue(group[i], 0, s.id);
            [...controls.children].forEach((control, j) => control.setAttribute('aria-pressed', i === j));
        };
        group.forEach((entry, i) => {
            const control = button('', 'ai-chart-column', () => selectVersion(i));
            const scores = series.map(s => byName(s.id) + ' ' + historyValue(entry, 0, s.id));
            control.setAttribute('aria-label', [entry.label, ...scores].join(', '));
            control.append(el('span', '', axisLabel(entry, group)));
            control.onpointerenter = e => { if (e.pointerType === 'mouse') selectVersion(i); };
            control.onfocus = () => selectVersion(i);
            controls.append(control);
        });
        selectVersion(group.length - 1);
        plot.append(controls);
        const chart = el('figure', 'ai-chart', legend, plot);
        chart.classList.toggle('ai-chart-split', group.length > desktopColumns);
        chart.setAttribute('aria-label', 'Average similarity by release');
        return chart;
    }

    function versionLabel(entry, group = entries) {
        // The archived DeepSeek label includes “Chat” before the version number.
        const name = entry.model.label.replace(familyName(entry.model.family), '')
            .replace(/^[- ]+/, '').replace(/^Chat (?=V\d)/, '') || entry.model.label;
        const repeats = group.filter(other => other.version === entry.version);
        return repeats.length === 1 ? name : name + '·' + (repeats.indexOf(entry) + 1);
    }

    // Short numeric axes leave room for eight releases. Readouts, links and
    // accessible names retain the model tier.
    function axisLabel(entry, group) {
        return versionLabel(entry, group).replace(/ Astra$/, '');
    }

    // Match the stacked row layout in ai-results.css on narrow screens.
    const desktopColumns = 8;
    const narrowHistory = window.matchMedia('(max-width: 44rem)');
    function historyTables(group, title, rowTitle, rows) {
        const tables = document.createDocumentFragment();
        const limit = narrowHistory.matches ? 5 : desktopColumns;
        for (let start = 0; start < group.length; start += limit) {
            const columns = group.slice(start, start + limit);
            const table = el('table', 'ai-history');
            table.classList.toggle('ai-history-wide', columns.length > 5);
            table.style.setProperty('--versions', columns.length);
            table.setAttribute('aria-label', title);
            const heads = table.createTHead().insertRow();
            heads.append(el('th', '', rowTitle));
            for (const entry of columns) {
                const anchor = link(narrowHistory.matches ? versionLabel(entry, group) : axisLabel(entry, group),
                    url({model: entry.id}), '');
                anchor.title = entry.label;
                anchor.setAttribute('aria-label', entry.label);
                heads.append(el('th', '', anchor));
            }
            const body = table.createTBody();
            for (const row of rows) {
                const tr = body.insertRow();
                const name = el('th', '', row.label());
                name.scope = 'row';
                tr.append(name);
                for (const entry of columns) {
                    const cell = tr.insertCell();
                    cell.append(row.display(entry));
                    if (row.winner?.(entry)) {
                        cell.className = 'ai-winner';
                        cell.append(el('span', 'sr-only', ' (highest)'));
                    }
                }
            }
            tables.append(table);
        }
        return tables;
    }

    function historyDetail(group, family) {
        const picker = select('Dimension or system', []);
        const choices = [
            ['Dimensions', dimensions.map(dim => [dim.id, dim.label])],
            ['Systems', Catalogue.alphabetical(systems).map(({name}) => [Catalogue.id(name), name])],
        ];
        for (const [title, options] of choices) {
            const section = el('optgroup');
            section.label = title;
            for (const [id, name] of options) section.append(new Option(name, id));
            picker.append(section);
        }
        const output = el('div');
        output.setAttribute('aria-live', 'polite');
        const details = el('details', 'ai-follow', el('summary', '', 'Follow a dimension or system'), picker, output);
        function display() {
            const id = picker.value;
            const index = dimensions.findIndex(dim => dim.id === id);
            const rows = index < 0 ? measures.map((name, metric) => ({
                label: () => name, display: entry => historyValue(entry, metric, id),
            })) : group[0].answers[index].values.map(option => ({
                label: () => answerName(group[0].answers[index], option),
                display(entry) {
                    if (!entry.total) return '—';
                    const n = entry.answers[index].counts[option];
                    return el('span', '', frequency(n, entry.total), el('small', 'ai-ratio', n + '/' + entry.total));
                },
                winner: entry => entry.answers[index].top.includes(option),
            }));
            output.replaceChildren(historyTables(group, picker.selectedOptions[0].text,
                index < 0 ? 'Measure' : 'Answer', rows));
            if (index < 0) output.append(note('A dash means the system was unavailable or there were no valid direct responses.'));
        }
        function update() {
            const state = {view: 'history', family};
            if (details.open) {
                state.track = picker.value;
                display();
            }
            history.replaceState(null, '', url(state));
            switchLink(state);
        }
        picker.onchange = update;
        details.ontoggle = update;
        if (group.length > 5) narrowHistory.addEventListener('change', () => {
            if (details.open) display();
        });
        if (params.has('track')) {
            picker.value = params.get('track');
            if (picker.value) {
                details.open = true;
                details.addEventListener('toggle', () => details.scrollIntoView({block: 'start'}), {once: true});
            } else picker.selectedIndex = 0;
        }
        return details;
    }

    const familyLabels = {
        'claude-opus': 'Opus', 'deepseek-chat': 'DeepSeek', 'gemini-pro': 'Gemini',
        gpt: 'GPT', 'grok-fast': 'Grok', 'mistral-large': 'Mistral', 'qwen-max': 'Qwen',
    };

    function familyOverview() {
        const group = AiData.representatives(entries);
        container.append(el('h2', '', 'Across model families'),
            el('p', 'ai-description', secondEdition ? 'Compare the newest version we’ve tested in each family. Each question carries equal weight when we compare models.' :
                'Compare the latest evaluated version of each model family under this protocol.'),
            similarityMatrix(group, true), methodNote(group, true));
    }

    function similarityMatrix(group, across = false) {
        const section = el('section', across ? 'ai-matrix ai-across' : 'ai-matrix');
        const wide = !across && group.length >= 8;
        section.classList.toggle('ai-matrix-wide', wide);
        const description = el('div', 'ai-matrix-intro');
        if (!across) description.append(el('h3', '', 'Profile similarity'),
            el('p', '', 'Each percentage averages the similarity of two versions’ quiz answers across all pairs of runs.'));
        description.append(el('p', 'small', across ?
            'Select a shaded cell to compare models. Outlined cells show consistency across runs of one model and open its profile.' :
            'Select a shaded cell to compare versions. Outlined cells compare runs of the same version and open its profile.'));
        const short = entry => familyLabels[entry.model.family] || entry.model.label;

        const table = el('table', 'ai-heatmap');
        table.setAttribute('aria-label', 'Mean similarity between quiz profiles');
        table.style.setProperty('--columns', group.length);
        const header = table.createTHead().insertRow();
        header.append(el('th', '', across ? 'Similarity' : el('span', 'sr-only', 'Version')));
        const body = table.createTBody();
        const headings = group.map(entry => {
            const th = el('th', '', across ? el('span', 'ai-column', short(entry)) : axisLabel(entry, group));
            th.scope = 'col';
            header.append(th);
            return th;
        });
        group.forEach((left, i) => {
            const tr = body.insertRow();
            const row = el('th', '', across ? left.model.label : axisLabel(left, group));
            if (across) {
                const suffix = left.model.label.split(short(left)).at(-1).replace(/^-/, '').trim();
                row.replaceChildren(el('span', 'ai-long', left.model.label),
                    el('span', 'ai-compact', short(left), el('small', '', suffix)));
            }
            row.scope = 'row';
            tr.append(row);
            group.forEach((right, j) => {
                const td = tr.insertCell();
                const same = i === j;
                const value = AiData.profileSimilarity(left, right, Scoring);
                if (!value) {
                    td.append('—', el('span', 'sr-only', ' Insufficient valid runs'));
                    return;
                }
                const {similarity, pairs} = value;
                const text = percent(similarity);
                const target = same ? url({model: left.id}) : comparisonUrl(left, right);
                const anchor = link(text, target, same ? 'ai-within' : '');
                if (across || wide) anchor.replaceChildren(el('span', 'ai-long', text),
                    el('span', 'ai-compact', Math.round(similarity) + '%'));
                const subject = same ? 'Within ' + left.label : left.label + ' and ' + right.label;
                const detail = subject + ' · ' + text + ' across ' + pairs.toLocaleString('en') + ' run pairs';
                anchor.title = detail;
                anchor.setAttribute('aria-label', detail + (same ? '. Open profile' : '. Compare versions'));
                anchor.style.setProperty('--intensity', (5 + 35 * Math.pow(similarity / 100, 4)) + '%');
                const highlight = () => {
                    const active = anchor.matches(':hover, :focus-visible');
                    for (const th of [row, headings[j]]) th.classList.toggle('active', active);
                };
                for (const type of ['pointerenter', 'pointerleave', 'focus', 'blur']) anchor.addEventListener(type, highlight);
                td.append(anchor);
            });
        });
        const scroll = el('div', 'ai-matrix-grid', table);
        section.append(description, scroll);
        return section;
    }

    function historyPage(family) {
        if (!families.size) return index();
        const group = families.get(family);
        const title = el('h2', '', familyName(family) + ' lineage');
        const familyControl = el('div', 'ai-family', title);
        if (families.size > 1) {
            const picker = select('Model family', [...families.keys()].map(id => [id, familyName(id)]), family);
            picker.onchange = () => location.assign(url({view: 'history', family: picker.value}));
            familyControl.append(picker);
        }
        const [a, b] = group;
        const latest = group.at(-1);
        const compare = link('Compare ' + versionLabel(a, group) + ' and ' + versionLabel(latest, group),
            comparisonUrl(a, latest));
        container.append(line(familyControl, compare),
            el('p', 'ai-description', secondEdition
                ? 'Hover, tap or focus on a version to see its scores. Select a system in the legend to highlight its line or a version in the table to open its profile.'
                : 'See how quiz matches and direct selections vary across versions of this model family.'));
        if (group.length === 2 && a.valid && b.valid && leaders(a, 2).length === 1 &&
            [a, b].every(entry => entry.directCounts.get(leaders(a, 2)[0]) === entry.valid)) {
            container.append(el('p', 'ai-description', 'Both versions chose ', systemLink(leaders(a, 2)[0]),
                ' in every valid direct response.'));
            if (a.total && b.total && [0, 1].every(metric => !leaders(a, metric).some(id => leaders(b, metric).includes(id)))) {
                container.lastChild.append(' The closest system on average and the most frequent first-place match both changed.');
            }
        }
        if (!secondEdition) container.append(similarityMatrix(group),
            el('p', 'small ai-reading', 'Ordered by release. Highlighted values lead their column, including ties. Select a version to open its profile.'));
        // A repeated study remains a separate column. The archive keeps its original quiz rows.
        const quiz = new Set(group.flatMap(entry => [...leaders(entry, 0), ...leaders(entry, 1)]));
        const similarity = secondEdition ? AiData.lineageSystems(group) : quiz;
        const direct = new Set(group.flatMap(entry => leaders(entry, 2)));
        if (revised) {
            for (const entry of group) {
                for (const [id, n] of entry.directCounts) if (n) direct.add(id);
            }
        }
        measures.forEach((title, metric) => {
            const ids = [similarity, quiz, direct][metric];
            if (!ids.size) return;
            const top = new Map(group.map(entry => [entry, leaders(entry, metric)]));
            const rows = [...ids].map(id => ({
                label: () => systemLink(id),
                display: entry => historyValue(entry, metric, id),
                winner: entry => top.get(entry).includes(id),
            }));
            const heading = el('h3', '', title);
            const section = el('section', 'ai-trend', heading);
            if (secondEdition && metric === 0) {
                section.append(el('p', 'small', 'We include every version’s closest system on average. If fewer than five systems qualify, we fill the remaining places by each system’s best average across versions. Ties can add extra lines.'),
                    similarityChart(group, ids));
            }
            section.append(historyTables(group, title, 'System', rows));
            if (group.length > 5) narrowHistory.addEventListener('change', () => {
                section.querySelectorAll('table').forEach(table => table.remove());
                section.append(historyTables(group, title, 'System', rows));
            });
            container.append(section);
        });
        const scope = secondEdition ? 'First-place appearances include systems that led in average similarity or match count for any version. Direct selections include every system chosen.' :
            revised ? 'Quiz tables show systems that led at least one version. Direct selections include every system chosen.' :
            'These tables follow systems that led at least one version.';
        const reading = secondEdition
            ? ' Highlights include ties. Versions appear in release order. See evaluation details for quiz dates.'
            : ' Tied first places count for each system. Release order does not establish evaluation dates.';
        container.append(note(scope + reading),
            historyDetail(group, family));
        if (secondEdition) container.append(similarityMatrix(group));
        container.append(methodNote(group));
    }

    if (secondEdition) {
        document.querySelector('[data-view="history"]').hidden = !families.size;
        document.querySelector('[data-view="compare"]').hidden = entries.length < 2;
    } else {
        const switcher = document.querySelector('.ai-protocol');
        switcher.hidden = !alternate.length;
        const current = switcher.querySelector('[data-protocol="' + protocol + '"]');
        current.setAttribute('aria-current', 'true');
        current.removeAttribute('href');
        switchLink({track: params.get('track')});
    }
    for (const tab of document.querySelectorAll('.ai-nav [data-view]')) {
        tab.href = url(tab.dataset.view === 'models' ? {} : {view: tab.dataset.view});
    }
    const versions = new Set(entries.map(e => e.version)).size;
    const validQuizzes = entries.reduce((n, entry) => n + entry.total, 0);
    document.getElementById('archive-size').textContent = secondEdition
        ? `${versions} model versions · ${validQuizzes} valid quizzes · ${systems.length} systems`
        : `${versions} models · ${validQuizzes} quiz runs · ${systems.length} systems`;
    document.querySelector('[data-view="' + active + '"]').setAttribute('aria-current', 'page');
    if (selected && families.has(selected.model.family)) {
        document.querySelector('[data-view=history]').href = url({view: 'history', family: selected.model.family});
    }
    if (selected) {
        const other = comparisonPartner(selected);
        if (other) document.querySelector('[data-view=compare]').href = comparisonUrl(selected, other);
    }
    container.replaceChildren();
    if (active === 'method') {
        container.hidden = true;
        document.getElementById('ai-method').hidden = false;
        if (secondEdition) {
            document.title = 'Methodology · ' + document.title;
            return;
        }
        document.getElementById('original-method').hidden = revised;
        document.getElementById('original-comparison').hidden = revised;
        document.getElementById('download-heading').textContent = 'Download the ' + protocol + ' results';
        for (const link of document.querySelectorAll('#ai-method a[download]')) {
            link.href = 'data/ai-v1.9-' + protocol + '.' + link.dataset.format;
        }
        const recorded = entries.filter(e => e.series.origin === 'recorded');
        if (recorded.length) {
            document.getElementById('recorded-method').hidden = false;
            if (revised) document.getElementById('recorded-heading').textContent = 'Revised protocol';
            const total = key => recorded.reduce((sum, entry) => sum + entry[key], 0);
            document.getElementById('recorded-size').textContent = total('total') +
                (total('total') === 1 ? ' completed quiz · ' : ' completed quizzes · ') +
                total('valid') + (total('valid') === 1 ? ' valid direct choice' : ' valid direct choices');
            for (const condition of ['randomized', 'reference', 'revised']) {
                document.getElementById('recorded-' + condition).hidden =
                    !recorded.some(e => e.series.condition === condition);
            }
        }
    } else if (active === 'compare') compare();
    else if (active === 'families') familyOverview();
    else if (active === 'history') historyPage(historyFamily);
    else if (selected && view === 'scores') scoreTable(selected);
    else if (selected) profile(selected);
    else index();
    const title = secondEdition && selected && view === 'scores' ? selected.label + ' · System scores'
        : document.querySelector('main h2')?.textContent;
    if (title && title !== 'All models') document.title = title + ' · ' + document.title;
})().catch(showLoadError);
