// Always compute matches from the active catalogue. The layout controls visibility.
Promise.all([loadQuizData(), fetchData(secondEdition ? 'data/v2/map.json' : 'data/map-v1.9.json')])
    .then(([{ systems }, projection]) => {
        const data = systems.map((system) => {
            const id = Catalogue.id(system.name);
            const point = projection.points[id];
            if (
                !Array.isArray(point) ||
                point.length !== 2 ||
                !point.every((v) => Number.isFinite(v) && Math.abs(v) <= 90)
            )
                throw Error('Invalid map coordinates');
            return { ...system, id, x: point[0], y: point[1] };
        });
        const neighbors = new Map(
            data.map((system) => [
                system,
                secondEdition ? QuizScoring.rankPeers(system.id, data)[0].matches :
                    Scoring.rank(system.profile, data.filter(s => s !== system))[0].matches,
            ]),
        );
        renderMap(document.getElementById('map-container'), data, neighbors, projection);
    })
    .catch(showLoadError);

function setupPicker(data, choose) {
    const picker = document.querySelector('.map-picker');
    const search = document.getElementById('locate');
    const list = document.getElementById('map-index');
    const browse = document.getElementById('browse-map');
    const clear = document.getElementById('clear-search');
    const wide = matchMedia('(min-width: 62rem)');
    const entries = Catalogue.alphabetical(data)
        .map((system) => {
            const row = document.createElement('li');
            const button = document.createElement('button');
            button.textContent = system.name;
            button.onclick = () => choose(system, true);
            row.append(button);
            list.querySelector('ul').append(row);
            return { row, button, key: Catalogue.searchNames(system.name) };
        });

    let selected = null;
    function filter() {
        const q = Catalogue.searchKey(search.value);
        clear.hidden = !search.value;
        let count = 0;
        for (const { row, button, key } of entries) {
            button.tabIndex = -1;
            row.hidden = !!search.value.trim() && (!q || !key.includes(q));
            if (!row.hidden) count++;
        }
        const first = entries.find((item) => !item.row.hidden);
        if (first) first.button.tabIndex = 0;
        list.querySelector('p').textContent = count
            ? count + (count === 1 ? ' system' : ' systems')
            : 'No systems found';
        list.querySelector('ul').scrollTop = 0;
    }
    function display(open) {
        const pinned = !selected && wide.matches;
        list.hidden = !open && !pinned;
        browse.hidden = pinned || !!search.value;
        browse.setAttribute('aria-expanded', !list.hidden);
    }
    function close() {
        search.value = '';
        filter();
        display(false);
    }
    search.oninput = () => {
        filter();
        display(true);
    };
    search.onclick = () => display(true);
    clear.onclick = () => {
        close();
        search.focus();
        display(true);
    };
    browse.onclick = () => {
        const open = list.hidden;
        display(open);
        if (open) search.focus();
    };
    picker.onfocusin = (e) => {
        if (list.contains(e.target)) {
            for (const { button } of entries) button.tabIndex = button === e.target ? 0 : -1;
        }
    };
    picker.onkeydown = (e) => {
        if (e.isComposing) return;
        if (e.key === 'Escape') {
            close();
            search.focus();
            return;
        }
        const buttons = entries.filter((item) => !item.row.hidden).map((item) => item.button);
        if (e.target === search && e.key === 'Enter') {
            e.preventDefault();
            if (list.hidden) display(true);
            else buttons[0]?.click();
        }
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        display(true);
        const i = buttons.indexOf(e.target);
        if (i === 0 && e.key === 'ArrowUp') search.focus();
        else
            buttons[
                i === -1
                    ? e.key === 'ArrowDown'
                        ? 0
                        : buttons.length - 1
                    : i + (e.key === 'ArrowDown' ? 1 : -1)
            ]?.focus();
    };
    document.addEventListener('pointerdown', (e) => {
        if (!picker.contains(e.target) && !list.hidden) close();
    });
    picker.onfocusout = (e) => {
        if (e.relatedTarget && !picker.contains(e.relatedTarget)) close();
    };
    wide.onchange = close;
    search.disabled = false;
    browse.disabled = false;
    return (system) => {
        document.getElementById('archive-notice')?.remove();
        selected = system;
        close();
    };
}

function steps(distance) {
    const units = secondEdition ? QuizScoring.pairUnits : 1;
    const value = secondEdition ? formatSteps(distance, units) : distance;
    return value + (distance === units ? ' step' : ' steps');
}

// A pair's distance is symmetric. Each endpoint has its own minimum over its peers.
// Explain a shared pattern once, using individual notes only when the minima differ.
function describeMatches(matches, neighbors) {
    const distance = matches[0].distance;
    const minima = matches.map(({ system }) => neighbors.get(system)[0].distance);
    if (!minima.every((d) => d === minima[0])) return '';
    if (minima[0] === distance) {
        return matches.length === 1 ? 'This match is mutual.' : 'All these matches are mutual.';
    }
    const subject = matches.length === 1 ? matches[0].system.name : 'Each of these systems';
    return subject + ' has a closer match just ' + steps(minima[0]) + ' away.';
}

// Decorative sky stays still during pan and zoom. Only the large stars represent systems.
function paintMapSky(canvas) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const ctx = canvas.getContext('2d');
    if (!w || !h || !ctx) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.scale(ratio, ratio);
    const style = getComputedStyle(canvas);
    const ink = style.getPropertyValue('--ink'), gold = style.getPropertyValue('--gold');
    let seed = 91;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    // A small repeated grain texture softens banding without a full-screen pixel buffer.
    const tile = document.createElement('canvas');
    tile.width = tile.height = 192;
    const brush = tile.getContext('2d');
    const noise = brush.createImageData(tile.width, tile.height);
    for (let i = 0; i < noise.data.length; i += 4) {
        const v = random();
        noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = v < 0.5 ? 0 : 255;
        noise.data[i + 3] = Math.abs(v - 0.5) * 13;
    }
    brush.putImageData(noise, 0, 0);
    ctx.fillStyle = ctx.createPattern(tile, 'repeat');
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < w * h * 0.0028; i++) {
        const x = random() * w, y = random() * h, r = random();
        ctx.fillStyle = i % 5 ? ink : gold;
        ctx.globalAlpha = 0.12 + r * 0.35;
        ctx.beginPath();
        ctx.arc(x, y, 0.18 + r * r * 0.68, 0, 2 * Math.PI);
        ctx.fill();
    }
}

// Store each connection once, oriented from a system to its closest match.
// Center the chevrons along the line so they stay clear of the endpoint stars.
function createEdge(svg, a, b, mutual) {
    const group = document.createElementNS(svg.namespaceURI, 'g');
    const line = document.createElementNS(svg.namespaceURI, 'line');
    const arrows = document.createElementNS(svg.namespaceURI, 'path');
    arrows.setAttribute('d', mutual ? 'M-4 -5L-10 0L-4 5 M4 -5L10 0L4 5' : 'M-3 -5L3 0L-3 5');
    group.classList.add('map-edge');
    group.append(line, arrows);
    svg.append(group);
    return { a, b, group, line, arrows, mutual };
}

function drawEdge({ a, b, group, line, arrows, mutual }, active) {
    const highlighted = active === a.system || (mutual && active === b.system);
    group.classList.toggle('highlighted', highlighted);
    line.setAttribute('x1', a.x);
    line.setAttribute('x2', b.x);
    line.setAttribute('y1', a.y);
    line.setAttribute('y2', b.y);
    if (active && !highlighted) return null;

    const dx = b.x - a.x,
        dy = b.y - a.y;
    const x = (a.x + b.x) / 2,
        y = (a.y + b.y) / 2;
    const length = Math.max(1, Math.hypot(dx, dy));
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const scale = Math.min(1, Math.max(0.55, (length - 20) / 24)) * (highlighted ? 1 : 0.7);
    arrows.setAttribute('transform', `translate(${x} ${y}) rotate(${angle}) scale(${scale})`);

    // Reserve the rotated chevrons' bounds without forcing a layout read during pan or zoom.
    const halfWidth = mutual ? 10 : 3;
    const w = 2 + (scale * (halfWidth * Math.abs(dx) + 5 * Math.abs(dy))) / length;
    const h = 2 + (scale * (halfWidth * Math.abs(dy) + 5 * Math.abs(dx))) / length;
    return [x - w, y - h, x + w, y + h];
}

function setupFullscreen(chart) {
    const toggle = document.getElementById('map-fullscreen');
    let scrollY;
    function update(expanded) {
        chart.classList.toggle('is-fullscreen', expanded);
        toggle.title = expanded ? 'Exit full screen' : 'Enter full screen';
        toggle.setAttribute('aria-label', toggle.title);
        toggle.focus({ preventScroll: true });
        if (!expanded) window.scrollTo({ top: scrollY, behavior: 'instant' });
    }
    // Browser controls and Escape can end a native session independently of the button.
    chart.addEventListener('fullscreenchange', () => update(document.fullscreenElement === chart));

    // Some mobile browsers reserve native fullscreen for video. A modal keeps
    // keyboard focus inside the same chart and makes the page behind it inert.
    const dialog = document.createElement('dialog');
    dialog.className = 'map-dialog';
    dialog.setAttribute('aria-label', 'Systems map');
    dialog.onclose = () => {
        dialog.before(chart);
        dialog.remove();
        update(false);
    };
    toggle.onclick = async () => {
        if (dialog.open) return dialog.close();
        if (document.fullscreenElement === chart) return document.exitFullscreen();
        scrollY = window.scrollY;
        if (document.fullscreenEnabled && chart.requestFullscreen) {
            try {
                await chart.requestFullscreen();
                return;
            } catch {
                // An embedding page or browser policy may deny the request.
            }
        }
        chart.after(dialog);
        dialog.showModal();
        dialog.append(chart);
        update(true);
    };
}

function renderMap(container, data, neighbors, projection) {
    const chart = container.closest('.map-chart');
    setupFullscreen(chart);
    const sky = container.querySelector('.map-sky');
    document.addEventListener('themechange', () => paintMapSky(sky));
    const detail = document.getElementById('map-detail');
    const summary = document.getElementById('map-summary');
    const status = document.getElementById('map-status');
    const hint = document.getElementById('map-hint');
    const overviewHint = hint.textContent;
    const svg = container.querySelector('svg');
    const setPicker = setupPicker(data, choose);
    const resetCopy = setupCopyLink(
        document.getElementById('copy-map'),
        () => Catalogue.mapLink(selected.name),
    );
    const initial = { zoom: 1, x: 0, y: 0 };
    const center = { ...initial };
    let selected = null;
    const pointers = new Map();
    let hovered = null;
    let keyboardFocus = null;
    let framed = false;
    let animation;
    const nodes = data.map((system, i) => {
        const node = document.createElement('button');
        node.className = 'system-node';
        node.setAttribute('aria-label', system.name);
        node.tabIndex = i ? -1 : 0;
        const label = document.createElement('span');
        label.textContent = system.name;
        node.append(label);
        container.append(node);
        node.onclick = () => choose(system);
        node.onfocus = () => {
            if (node.matches(':focus-visible')) {
                keyboardFocus = system;
                if (!inside(nodes[i])) {
                    stopMotion();
                    center.x = nodes[i].u;
                    center.y = nodes[i].v;
                    draw();
                } else {
                    highlight();
                }
            }
        };
        node.onblur = () => {
            if (keyboardFocus === system) {
                keyboardFocus = null;
                highlight();
            }
        };
        node.onpointerenter = (e) => {
            if (!pointers.size && e.pointerType === 'mouse') {
                // A label under the pointer must stay in place while nearby labels reflow.
                hovered = system;
                highlight(label.matches(':hover') ? nodes[i].placement : null);
            }
        };
        node.onpointerleave = () => {
            if (hovered === system) {
                hovered = null;
                highlight();
            }
        };
        node.onkeydown = (e) => {
            const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
                e.key
            ];
            if (!dir) return;
            e.preventDefault();
            // Favor the closest point along the requested direction.
            const cost = (other) => {
                const dx = other.x - nodes[i].x,
                    dy = other.y - nodes[i].y;
                const forward = dx * dir[0] + dy * dir[1];
                return forward > 0 ? (dx * dx + dy * dy) / forward : Infinity;
            };
            const next = [...nodes].sort((a, b) => cost(a) - cost(b))[0];
            if (!Number.isFinite(cost(next))) return;
            stopMotion();
            node.tabIndex = -1;
            next.node.tabIndex = 0;
            next.node.focus({ preventScroll: true });
        };
        return { system, node, label };
    });
    // Each overview line is an exact nearest relationship in at least one
    // direction. Selection emphasizes only outgoing relationships, including ties.
    const bySystem = new Map(nodes.map((p) => [p.system, p]));
    const edges = [];
    for (const a of nodes) {
        for (const { system } of neighbors.get(a.system)) {
            const b = bySystem.get(system);
            if (edges.some((edge) => edge.a === b && edge.b === a)) continue;
            const mutual = neighbors.get(system).some((match) => match.system === a.system);
            edges.push(createEdge(svg, a, b, mutual));
        }
    }
    if (secondEdition) {
        // The UI sorts tied names for display. Match edges by ID, never by that order.
        const ordered = projection.links.map(([from, to, mutual]) =>
            edges.find(e => e.a.system.id === from && e.b.system.id === to && e.mutual === mutual));
        if (ordered.length !== edges.length || ordered.includes(undefined) || new Set(ordered).size !== edges.length) {
            throw new Error('Map and catalogue disagree');
        }
        for (const edge of ordered) edge.conflicts = [];
        for (const i of projection.display.focusOnly) ordered[i].focusOnly = true;
        for (const [i,j] of projection.display.crossings) {
            ordered[i].conflicts.push(ordered[j]);
            ordered[j].conflicts.push(ordered[i]);
        }
    }

    function choose(system, fromList = false, animate = true) {
        document.getElementById('archive-notice')?.remove();
        selected = system;
        hovered = null;
        resetCopy();
        setPicker(system);
        detail.hidden = !system;
        hint.textContent = system ? 'Select empty space to reset' : overviewHint;
        history.replaceState(null, '', system ? '?system=' + system.id : location.pathname);
        for (const p of nodes) {
            p.node.tabIndex = p.system === (system || data[0]) ? 0 : -1;
            p.node.setAttribute('aria-pressed', p.system === system);
        }
        if (system) {
            const matches = neighbors.get(system);
            const { distance, percentage } = matches[0];
            const heading = detail.querySelector('h2');
            heading.textContent = system.name;
            summary.textContent = system.summary ?? system.description;
            document.getElementById('map-profile').href = Catalogue.profile(system.name);
            if (secondEdition) {
                let trios = detail.querySelector('.map-cornerstones');
                if (!trios) {
                    trios = document.createElement('details');
                    trios.className = 'map-cornerstones';
                    trios.innerHTML = `<summary>${cornerstoneKey('Three cornerstones')}</summary>`;
                    detail.querySelector('.catalogue-actions').after(trios);
                }
                trios.replaceChildren(trios.firstElementChild, cornerstoneList(system));
            }
            const title = matches.length === 1 ? 'Closest neighbor' : matches.length + ' closest neighbors';
            const score = Math.round(percentage) + '% similar · ' + steps(distance) + ' apart';
            const explanation = describeMatches(matches, neighbors);
            document.getElementById('map-reciprocity').textContent = explanation;
            document.getElementById('neighbor-title').textContent = title;
            document.getElementById('map-score').textContent = score;
            const list = detail.querySelector('ul');
            list.replaceChildren();
            for (const { system: other } of matches) {
                const row = document.createElement('li');
                const button = document.createElement('button');
                button.textContent = other.name;
                button.setAttribute('aria-label', 'Show ' + other.name + ' on the map');
                button.onclick = () => choose(other, true);
                if (explanation) {
                    row.append(button);
                } else {
                    const closest = neighbors.get(other)[0].distance;
                    const note = document.createElement('small');
                    note.id = 'match-' + other.id;
                    note.textContent =
                        closest === distance
                            ? 'Mutual closest match'
                            : 'Has a closer match ' + steps(closest) + ' away';
                    button.setAttribute('aria-describedby', note.id);
                    const entry = document.createElement('div');
                    entry.append(button, note);
                    row.append(entry);
                }
                const compare = document.createElement('a');
                compare.className = 'action-link';
                compare.textContent = 'Compare';
                compare.setAttribute('aria-label', 'Compare ' + system.name + ' and ' + other.name);
                compare.href = Catalogue.comparison(system.name, other.name);
                row.append(compare);
                list.append(row);
            }
            if (fromList) heading.focus({ preventScroll: true });
            if (animate) {
                revealChange(detail);
                if (!chart.classList.contains('is-fullscreen') && !matchMedia('(min-width: 62rem)').matches) {
                    // Keep the map in view, leaving room for the introduction on short screens.
                    const mapTop = container.getBoundingClientRect().top - 12;
                    const showIntro = summary.getBoundingClientRect().bottom + 16 - window.innerHeight;
                    window.scrollBy({
                        top: system.summary ? Math.max(mapTop, showIntro) : mapTop,
                        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
                            ? 'instant'
                            : 'smooth',
                    });
                }
            }
            const introduction = system.summary ? system.summary + ' ' : '';
            status.textContent = system.name + '. ' + introduction + [
                title,
                score,
                ...matches.map((m) => m.system.name),
                explanation,
            ].join('. ');
        } else status.textContent = 'Showing all systems';
        frame(animate);
    }

    let baseScale, portrait, viewWidth, viewHeight;
    const unit = () => baseScale * center.zoom;
    const inside = (p) =>
        p.x >= 16 && p.y >= 16 && p.x <= container.clientWidth - 16 && p.y <= container.clientHeight - 16;
    function resize() {
        paintMapSky(sky);
        const width = container.clientWidth,
            height = container.clientHeight;
        // A quarter turn gives portrait displays more room without stretching either axis.
        const wasPortrait = portrait;
        portrait = !secondEdition && width < height;
        if (wasPortrait !== undefined && portrait !== wasPortrait && !framed) {
            // Rotate the manually chosen center with the map on fullscreen or device rotation.
            [center.x, center.y] = portrait ? [center.y, -center.x] : [-center.y, center.x];
        }
        for (const p of nodes) {
            p.u = portrait ? p.system.y : p.system.x;
            p.v = portrait ? -p.system.x : p.system.y;
            p.w = Math.ceil(p.label.getBoundingClientRect().width);
            p.h = Math.ceil(p.label.getBoundingClientRect().height);
        }
        const span = (key) => 2 * Math.max(...nodes.map((p) => Math.abs(p[key])));
        const padding = width < 344 || height < 394 ? 28 : 46;
        baseScale = Math.min((width - padding) / span('u'), (height - padding) / span('v'));
        if (framed) frame(false);
        else draw();
    }
    function stopMotion() {
        cancelAnimationFrame(animation);
        framed = false;
    }
    function frame(animate) {
        stopMotion();
        framed = true;
        const target = { ...initial };
        if (selected) {
            const group = [
                bySystem.get(selected),
                ...neighbors.get(selected).map((m) => bySystem.get(m.system)),
            ];
            const bounds = (key) => {
                const values = group.map((p) => p[key]);
                return [Math.min(...values), Math.max(...values)];
            };
            const [l, r] = bounds('u'),
                [b, t] = bounds('v');
            target.x = (l + r) / 2;
            target.y = (b + t) / 2;
            target.zoom = Math.max(
                1,
                Math.min(
                    container.clientWidth < 540 ? 3.2 : 2,
                    (container.clientWidth - 84) / ((r - l) * baseScale),
                    (container.clientHeight - 84) / ((t - b) * baseScale),
                ),
            );
        }
        if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
            Object.assign(center, target);
            draw();
            return;
        }
        const start = { ...center },
            time = performance.now();
        function tick(now) {
            const progress = 1 - (1 - Math.max(0, Math.min(1, (now - time) / 320))) ** 3;
            for (const key of ['x', 'y', 'zoom'])
                center[key] = start[key] + (target[key] - start[key]) * progress;
            draw();
            if (progress < 1) animation = requestAnimationFrame(tick);
        }
        animation = requestAnimationFrame(tick);
    }
    function draw() {
        viewWidth = container.clientWidth;
        viewHeight = container.clientHeight;
        for (const p of nodes) {
            p.x = viewWidth / 2 + (p.u - center.x) * unit();
            p.y = viewHeight / 2 - (p.v - center.y) * unit();
            p.node.style.left = p.x + 'px';
            p.node.style.top = p.y + 'px';
        }
        // Only a camera change or selection establishes a new resting layout.
        // A preview must never inherit the shifts made by an earlier preview.
        paint(selected, false);
        for (const p of nodes) p.resting = p.placement;
        if (hovered || keyboardFocus) highlight();
        document.getElementById('zoom-out').disabled = center.zoom <= 1;
        document.getElementById('zoom-in').disabled = center.zoom >= 6;
    }
    function highlight(pinnedLabel = null) {
        paint(selected || hovered || keyboardFocus, true, pinnedLabel);
    }
    function paint(active, preview, pinnedLabel) {
        const near = new Set(active ? neighbors.get(active).map((m) => m.system) : []);
        container.classList.toggle('focused', !!active);
        for (const p of nodes) {
            const { node, system } = p;
            p.priority =
                system === active
                    ? 4
                    : near.has(system)
                      ? 3
                      : preview && (system === keyboardFocus || system === hovered)
                        ? 2
                        : 1;
            node.classList.toggle('neighbor', near.has(system));
            node.classList.toggle('anchor', system === active);
        }
        const segments = [];
        const arrowBoxes = [];
        const outgoing = e => e.a.system === active || (e.mutual && e.b.system === active);
        for (const edge of edges) {
            if (secondEdition) {
                const hide = !outgoing(edge) && (edge.focusOnly || edge.conflicts.some(outgoing));
                edge.group.style.display = hide ? 'none' : '';
                if (hide) {
                    edge.group.classList.remove('highlighted');
                    continue;
                }
            }
            const bounds = drawEdge(edge, active);
            if (bounds) {
                segments.push([edge.a, edge.b]);
                arrowBoxes.push(bounds);
            }
        }
        placeLabels(nodes, viewWidth, viewHeight, segments, arrowBoxes, preview, pinnedLabel);
    }
    const limit = (v) => Math.max(-95, Math.min(95, v));
    function zoom(factor, x = 0, y = 0, dx = 0, dy = 0) {
        stopMotion();
        const before = unit();
        center.zoom = Math.min(6, Math.max(1, center.zoom * factor));
        // Keep the same map point under the cursor or moving midpoint of a pinch.
        center.x = limit(center.x + (x - dx) / before - x / unit());
        center.y = limit(center.y - (y - dy) / before + y / unit());
        draw();
    }
    document.getElementById('zoom-in').onclick = () => zoom(1.5);
    document.getElementById('zoom-out').onclick = () => zoom(1 / 1.5);
    document.getElementById('zoom-reset').onclick = () => choose(null);
    function zoomAt(factor, clientX, clientY, dx = 0, dy = 0) {
        const rect = container.getBoundingClientRect();
        zoom(factor, clientX - rect.left - rect.width / 2, clientY - rect.top - rect.height / 2, dx, dy);
    }
    // Safari emits cumulative gesture scales. Touchscreen contacts already
    // have a more precise pointer stream, so only use these for trackpads.
    let gestureScale = null;
    function gesture(e) {
        e.preventDefault();
        if (e.type === 'gestureend') {
            gestureScale = null;
            return;
        }
        if (gestureScale && !pointers.size && e.type === 'gesturechange') {
            const factor = e.scale / gestureScale;
            if (e.clientX || e.clientY) zoomAt(factor, e.clientX, e.clientY);
            else zoom(factor);
        }
        gestureScale = e.scale;
    }
    for (const type of ['gesturestart', 'gesturechange', 'gestureend'])
        container.addEventListener(type, gesture, { passive: false });
    container.addEventListener(
        'wheel',
        (e) => {
            // Chromium and Firefox send a trackpad pinch as Ctrl+wheel. Consume
            // the whole gesture here, including deltas beyond the map's limits.
            if (e.ctrlKey) {
                e.preventDefault();
                if (!gestureScale && !pointers.size) zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY);
                return;
            }
            if (e.metaKey || (center.zoom === 1 && e.deltaY >= 0) || (center.zoom === 6 && e.deltaY <= 0))
                return;
            e.preventDefault();
            zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY);
        },
        { passive: false },
    );
    // Pointer capture also redirects the click after a drag to the container.
    // Only a single press that starts on the background can dismiss a selection.
    let backgroundPress = false;
    let dragging = false;
    container.onclick = (e) => {
        if (selected && backgroundPress && !dragging && e.target === container) choose(null);
        backgroundPress = false;
    };
    container.onpointerdown = (e) => {
        if (e.button !== 0) return;
        hovered = null;
        backgroundPress = pointers.size === 0 && e.target === container;
        dragging = pointers.size > 0;
        pointers.set(e.pointerId, e);
        if (pointers.size > 1) for (const id of pointers.keys()) container.setPointerCapture(id);
    };
    container.onpointermove = (e) => {
        const last = pointers.get(e.pointerId);
        if (!last) return;
        const dx = e.clientX - last.clientX,
            dy = e.clientY - last.clientY;
        if (pointers.size === 2) {
            const other = [...pointers.values()].find((p) => p.pointerId !== e.pointerId);
            const gap = (p) => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY);
            if (gap(last) > 1)
                zoomAt(
                    gap(e) / gap(last),
                    (e.clientX + other.clientX) / 2,
                    (e.clientY + other.clientY) / 2,
                    dx / 2,
                    dy / 2,
                );
        } else {
            if (!dragging && Math.hypot(dx, dy) < 5) return;
            dragging = true;
            container.setPointerCapture(e.pointerId);
            stopMotion();
            center.x = limit(center.x - dx / unit());
            center.y = limit(center.y + dy / unit());
            draw();
        }
        pointers.set(e.pointerId, e);
    };
    container.onpointerup =
        container.onpointercancel =
        container.onpointerleave =
            (e) => pointers.delete(e.pointerId);
    resize();
    const key = new URLSearchParams(location.search).get('system');
    choose(data.find((s) => s.name === Catalogue.resolve(key)) ?? null, false, false);
    if (secondEdition) showArchivedProfile(key);
    new ResizeObserver(resize).observe(container);
}

// Prefer labels clear of the visible connections. Never cover another star
// or label, and keep the index available even when the overview is crowded.
function crosses([a, b], left, top, w, h) {
    let start = 0,
        end = 1;
    for (const [key, lo, hi] of [
        ['x', left - 2, left + w + 2],
        ['y', top - 2, top + h + 2],
    ]) {
        const delta = b[key] - a[key];
        if (!delta) {
            if (a[key] < lo || a[key] > hi) return false;
            continue;
        }
        const t0 = (lo - a[key]) / delta,
            t1 = (hi - a[key]) / delta;
        start = Math.max(start, Math.min(t0, t1));
        end = Math.min(end, Math.max(t0, t1));
    }
    return start <= end;
}

function placeLabels(nodes, width, height, segments, arrowBoxes, preview, pinnedLabel) {
    const overview = !nodes.some(p => p.priority === 4);
    const gap = overview ? 10 : 15;
    const occupied = nodes.map(({ x, y, priority }) => {
        const r = priority === 4 ? 12 : 8;
        return [x - r, y - r, x + r, y + r];
    });
    occupied.push(...arrowBoxes);
    const order = [...nodes].sort((a, b) => b.priority - a.priority || (width < 500 ? a.w - b.w : b.w - a.w));
    for (const p of order) {
        const { label, x, y, w, h, priority } = p;
        label.style.visibility = 'hidden';
        if (pinnedLabel && pinnedLabel === p.placement) {
            label.style.visibility = 'visible';
            const [l, t] = pinnedLabel;
            occupied.push([l - 3, t - 3, l + w + 3, t + h + 3]);
            continue;
        }
        p.placement = null;
        if (x < 0 || y < 0 || x > width || y > height) continue;
        // A background name can yield to a highlighted label or arrow, but
        // never move elsewhere or appear just because another name moved.
        const fixed = preview && priority === 1;
        if (fixed && !p.resting) continue;
        const middle = Math.max(5, Math.min(width - w - 5, x - w / 2));
        const candidates = fixed ? [p.resting] : [
            [middle, y + gap],
            [middle, y - h - gap],
            [x + gap, y - h / 2],
            [x - w - gap, y - h / 2],
            [x + 11, y + 11],
            [x - w - 11, y + 11],
            [x + 11, y - h - 11],
            [x - w - 11, y - h - 11],
        ];
        // In tight neighborhoods let a long name slide along the star's top or bottom edge.
        if (!fixed && (priority > 1 || overview)) {
            for (const fraction of [0.25, 0.75, 0, 1]) {
                const left = x - w * fraction;
                candidates.push([left, y + gap], [left, y - h - gap]);
            }
            if (!overview) candidates.push([middle, y + 26], [middle, y - h - 26]);
        }
        if (!fixed && preview && p.resting) candidates.unshift(p.resting);
        const fits = ([left, top]) =>
            left >= 4 &&
            left + w <= width - 4 &&
            top >= 4 &&
            top + h <= height - 4 &&
            !occupied.some(([a, b, c, d]) => left < c && left + w > a && top < d && top + h > b);
        const options = candidates.filter(fits);
        // Try small offsets around a crowded star before giving up on a highlighted name.
        if (preview && priority > 1 && !options.length) {
            for (let gap = 10; gap <= 34 && !options.length; gap += 4) {
                for (let dx = 0; dx <= w / 2 + gap; dx += 4) {
                    const l = x - w / 2 - dx, r = x - w / 2 + dx;
                    options.push(...[[l, y + gap], [r, y + gap], [l, y - h - gap], [r, y - h - gap]].filter(fits));
                }
                for (let top = y - h - gap; top <= y + gap; top += 4) {
                    options.push(...[[x + gap, top], [x - w - gap, top]].filter(fits));
                }
            }
        }
        if (!options.length) continue;
        const clear = options.filter(([l, t]) => !segments.some((line) => crosses(line, l, t, w, h)));
        if (priority === 1 && !clear.length) continue;
        // Favor a label centered on its own star. Avoid placing a long name
        // directly under a different system in dense parts of the overview.
        const choices = clear.length ? clear : options;
        const aligned = fixed ? p.resting : choices.find(([l, t]) =>
            nodes.every(
                (q) =>
                    q === p || Math.abs(q.x - l - w / 2) > w * 0.42 || Math.abs(q.y - t - h / 2) > h / 2 + 24,
            ),
        );
        if (
            !aligned &&
            priority === 1 &&
            overview &&
            choices.every(([l]) => Math.abs(l + w / 2 - x) > w * 0.4)
        )
            continue;
        const [left, top] = priority >= 3 ? choices[0] : (aligned ?? choices[0]);
        p.placement = [left, top];
        label.style.visibility = 'visible';
        label.style.left = 'calc(50% + ' + (left - x) + 'px)';
        label.style.top = 'calc(50% + ' + (top - y) + 'px)';
        occupied.push([left - 3, top - 3, left + w + 3, top + h + 3]);
    }
}
