// Use the catalogue for labels and descriptions, and the map file only for coordinates.
Promise.all([loadQuizData(), fetchData('data/systems_map.json')])
    .then(([{ systems }, points]) => {
        const byName = new Map(points.map((point) => [point.name, point]));
        const data = systems.map((system) => {
            const point = byName.get(system.name);
            if (!Number.isFinite(point?.x) || !Number.isFinite(point?.y)) {
                throw new Error('Invalid map coordinates');
            }
            return { ...system, x: point.x, y: point.y };
        });
        const container = document.getElementById('map-container');
        renderMap(container, data);
    })
    .catch(showLoadError);
// Keep the original coordinates. Place labels independently so they can thin out on phones.
function renderMap(container, data) {
    const select = document.getElementById('locate');
    const detail = document.getElementById('map-detail');
    const hint = detail.textContent;
    const initial = { zoom: 1, x: 0, y: 0 };
    const center = { ...initial };
    let selected = null;
    const nodes = data.map((system) => {
        const node = document.createElement('button');
        node.className = 'system-node';
        node.setAttribute('aria-label', system.name);
        const label = document.createElement('span');
        label.textContent = system.name;
        node.append(label);
        container.append(node);
        node.onclick = () => choose(system);
        node.onfocus = () => {
            if (node.matches(':focus-visible')) choose(system);
        };
        node.onmouseenter = () => {
            if (!pointers.size && matchMedia('(hover: hover)').matches) inspect(system);
        };
        node.onmouseleave = () => inspect(selected);
        return { system, node, label };
    });
    for (const s of [...data].sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
        select.add(new Option(s.name, s.name));
    }
    function inspect(system) {
        if (!system) {
            detail.textContent = hint;
            return;
        }
        const a = document.createElement('a');
        a.href = 'explore.html#' + getSystemSlug(system.name);
        a.className = 'action-link';
        a.textContent = system.name;
        const description = document.createElement('p');
        description.textContent = system.description;
        detail.replaceChildren(a, description);
    }
    function choose(system) {
        selected = system;
        select.value = system.name;
        center.x = system.x;
        center.y = system.y;
        inspect(system);
        draw();
    }
    select.onchange = () => {
        const system = data.find((s) => s.name === select.value);
        if (system) choose(system);
        else reset();
    };
    function reset() {
        Object.assign(center, initial);
        selected = null;
        select.value = '';
        inspect(null);
        draw();
    }
    const unit = () => (Math.min(container.clientWidth - 52, container.clientHeight - 52) / 190) * center.zoom;
    function draw() {
        const width = container.clientWidth,
            height = container.clientHeight,
            scale = unit();
        const points = nodes.map(({ node, label, system }) => {
            const x = width / 2 + (system.x - center.x) * scale;
            const y = height / 2 - (system.y - center.y) * scale;
            node.style.left = x + 'px';
            node.style.top = y + 'px';
            node.setAttribute('aria-pressed', selected === system);
            return { node, label, x, y, system };
        });
        // Measure in one pass before placing labels.
        for (const point of points) {
            point.w = point.label.offsetWidth;
            point.h = point.label.offsetHeight;
        }
        const occupied = points.map(({ x, y }) => [x - 10, y - 10, x + 10, y + 10]);
        points.sort((a, b) => Number(b.system === selected) - Number(a.system === selected));
        for (const { label, x, y, system, w, h } of points) {
            label.style.visibility = 'hidden';
            if (x < 0 || x > width || y < 0 || y > height) continue;
            for (const [left, top] of [
                [x - w / 2, y + 12],
                [x - w / 2, y - 12 - h],
                [x + 12, y - h / 2],
                [x - w - 12, y - h / 2],
            ]) {
                if (left < 3 || left + w > width - 3 || top < 3 || top + h > height - 3) continue;
                if (
                    system !== selected &&
                    occupied.some(([a, b, c, d]) => left < c && left + w > a && top < d && top + h > b)
                )
                    continue;
                label.style.visibility = 'visible';
                label.style.left = `calc(50% + ${left - x}px)`;
                label.style.top = `calc(50% + ${top - y}px)`;
                occupied.push([left - 2, top - 2, left + w + 2, top + h + 2]);
                break;
            }
        }
        document.getElementById('zoom-out').disabled = center.zoom <= 1;
        document.getElementById('zoom-in').disabled = center.zoom >= 6;
    }

    const limit = (v) => Math.max(-95, Math.min(95, v));
    function zoom(factor, x = 0, y = 0) {
        const before = unit();
        center.zoom = Math.min(6, Math.max(1, center.zoom * factor));
        // Keep the point under the pointer in place as the scale changes.
        center.x = limit(center.x + x * (1 / before - 1 / unit()));
        center.y = limit(center.y - y * (1 / before - 1 / unit()));
        draw();
    }
    document.getElementById('zoom-in').onclick = () => zoom(1.5);
    document.getElementById('zoom-out').onclick = () => zoom(1 / 1.5);
    document.getElementById('zoom-reset').onclick = reset;
    function zoomAt(factor, clientX, clientY) {
        const rect = container.getBoundingClientRect();
        zoom(factor, clientX - rect.left - rect.width / 2, clientY - rect.top - rect.height / 2);
    }
    container.addEventListener(
        'wheel',
        (e) => {
            if (
                e.ctrlKey ||
                e.metaKey ||
                (center.zoom === 1 && e.deltaY >= 0) ||
                (center.zoom === 6 && e.deltaY <= 0)
            )
                return;
            e.preventDefault();
            zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY);
        },
        { passive: false }
    );
    const pointers = new Map();
    container.onpointerdown = (e) => {
        if (e.button !== 0) return;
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
                zoomAt(gap(e) / gap(last), (e.clientX + other.clientX) / 2, (e.clientY + other.clientY) / 2);
        } else {
            if (!container.hasPointerCapture(e.pointerId) && Math.hypot(dx, dy) < 5) return;
            container.setPointerCapture(e.pointerId);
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
    new ResizeObserver(draw).observe(container);
    draw();
}
