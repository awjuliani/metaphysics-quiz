// Reuse the quiz's two-tone SVG line art. Keep the paths for subsequent palette and format changes.
const portraitIcons = new Map();
function portraitIcon(id) {
    if (!portraitIcons.has(id)) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.innerHTML = dimensionMarks[id];
        const parts = Array.from(svg.querySelectorAll('path, circle'), element => {
            const path = new Path2D(element.getAttribute('d') || '');
            if (element.localName === 'circle') {
                path.arc(element.cx.baseVal.value, element.cy.baseVal.value, element.r.baseVal.value, 0, 2 * Math.PI);
            }
            const dash = element.getAttribute('stroke-dasharray');
            return {path, accent: !!element.closest('.accent'), dash: dash ? dash.split(' ').map(Number) : []};
        });
        portraitIcons.set(id, parts);
    }
    return portraitIcons.get(id);
}

// The image palette is independent of the page theme. All coordinates use a 1200-unit width.
function drawSharePortrait(canvas, result, answers, format, palette) {
    const story = format === 'story';
    const light = palette === 'light';
    canvas.width = story ? 1080 : 1200;
    canvas.height = story ? 1920 : 1500;
    const ctx = canvas.getContext('2d');
    const height = 1200 * canvas.height / canvas.width;
    ctx.scale(canvas.width / 1200, canvas.width / 1200);
    const serif = '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif';
    const tau = Math.PI * 2;
    const ink = light ? '#272341' : '#f7f3fc';
    const accent = light ? '#965221' : '#ffd093';
    const violet = light ? '#594176' : '#e3d3fa';
    const center = story ? 1000 : 719;

    function font(size, spacing, italic = false) {
        ctx.font = (italic ? 'italic ' : '') + size + 'px ' + serif;
        ctx.letterSpacing = spacing * size + 'px';
    }

    function label(value, y, size, color, spacing = -.015, italic = false, width = 1070) {
        font(size, spacing, italic);
        const ratio = width / ctx.measureText(value).width;
        if (ratio < 1) font(size * ratio, spacing, italic);
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.fillText(value, 600, y);
    }

    // Balance short passages at word boundaries and give every line the same font size.
    function paragraph(value, y, size, leading, rows, width, spacing) {
        const words = value.split(' ');
        font(size, spacing);
        const measure = line => ctx.measureText(line).width;
        let best = [value], penalty = Infinity;
        function wrap(start, lines) {
            if (lines.length < rows - 1) {
                for (let end = start + 1; end <= words.length - (rows - lines.length - 1); end++) {
                    wrap(end, [...lines, words.slice(start, end).join(' ')]);
                }
                return;
            }
            const candidate = [...lines, words.slice(start).join(' ')];
            const lengths = candidate.map(measure);
            const longest = Math.max(...lengths);
            const awkward = lines.filter(line => / (a|an|the|of|in|on|and|to|is|can|that|like)$/.test(line));
            const cost = longest - Math.min(...lengths) + 4 * Math.max(0, longest - width) + 2 * size * awkward.length;
            if (cost < penalty) {
                best = candidate;
                penalty = cost;
            }
        }
        wrap(0, []);
        const scale = Math.min(1, width / Math.max(...best.map(measure)));
        best.forEach((line, i) => label(line, y + i * leading, size * scale, ink, spacing, false, width));
    }

    function circle(x, y, radius, color, stroke = 0) {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, tau);
        if (stroke) {
            ctx.strokeStyle = color;
            ctx.lineWidth = stroke;
            ctx.stroke();
        } else {
            ctx.fillStyle = color;
            ctx.fill();
        }
    }

    function star(x, y, radius, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.beginPath();
        ctx.moveTo(-radius, 0);
        for (let i = 0; i < 4; i++) {
            ctx.quadraticCurveTo(-.1 * radius, -.1 * radius, 0, -radius);
            ctx.rotate(tau / 4);
        }
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
    }

    function halo(x, y, radius, color) {
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
        glow.addColorStop(0, color);
        glow.addColorStop(1, color.slice(0, 7) + '00');
        circle(x, y, radius, glow);
    }

    function sky() {
        const background = ctx.createLinearGradient(0, 0, 0, height);
        const colors = light ? ['#fbf8fd', '#f5edf9', '#ecdef5', '#f6effa', '#faf7fd']
            : ['#17162d', '#201c3b', '#31244e', '#211d3a', '#17162e'];
        colors.forEach((color, i) => background.addColorStop(i / 4, color));
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, 1200, height);
        halo(600, center, height * .39, light ? '#ffefdca8' : '#9360b54d');
        let seed = 741;
        const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        for (let i = 0; i < 2.75 * height; i++) {
            const x = random() * 1200, y = random() * height * .9;
            const density = Math.max(.035, 1 - Math.abs(y - center) / (.26 * height),
                .7 * Math.pow((x - 600) / 600, 6));
            ctx.globalAlpha = (.14 + .76 * random()) * density * (light ? .63 : 1);
            circle(x, y, .45 + 1.55 * random() ** 5, random() > .75 ? accent : violet);
        }
        ctx.globalAlpha = 1;
        for (const [x, y, r] of [[71, -261, 10], [1090, -272, 7], [1168, 203, 10], [80, 198, 8],
            [34, 50, 6], [1020, -222, 9], [260, -264, 8], [948, 223, 6]]) {
            star(x, center + y * height / 1200, r, r > 8 ? accent : violet);
        }
        const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const pixels = image.data;
        for (let i = 0; i < pixels.length; i += 4) {
            const grain = (random() - .5) * (light ? 8 : 11);
            pixels[i] += grain;
            pixels[i + 1] += grain;
            pixels[i + 2] += grain;
        }
        ctx.putImageData(image, 0, 0);
    }

    function drawIcon(id, cx, cy) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(42 / 48, 42 / 48);
        ctx.translate(-24, -24);
        ctx.lineJoin = ctx.lineCap = 'round';
        ctx.lineWidth = 3.1;
        for (const part of portraitIcon(id)) {
            ctx.strokeStyle = part.accent ? accent : (light ? '#513768' : '#f6edff');
            ctx.setLineDash(part.dash);
            ctx.stroke(part.path);
        }
        ctx.restore();
    }

    function mandala(scale) {
        // Start with Ontology at noon. All squares use the same orientation as the results.
        const corners = {'10': [-39, 0], '11': [0, -39], '01': [39, 0], '00': [0, 39]};
        const radius = 184, petal = 119;
        const points = answers.map(({id, code}, i) => {
            const angle = i * tau / answers.length;
            const cx = Math.sin(angle) * radius, cy = -Math.cos(angle) * radius;
            const [u, v] = corners[code];
            return {id, angle, cx, cy, x: cx + u, y: cy + v, u, v};
        });
        ctx.save();
        ctx.translate(600, center);
        ctx.scale(scale, scale);
        const square = new Path2D('M0 -39L39 0 0 39 -39 0Z');
        for (const {cx, cy} of points) {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.strokeStyle = light ? '#8161a4b8' : '#e0c7fcaa';
            ctx.lineWidth = 2.25;
            ctx.stroke(square);
            for (const [x, y] of Object.values(corners)) circle(x, y, 3.9, light ? '#694789' : '#e2d0fa');
            ctx.restore();
        }
        for (const {angle, cx, cy, x, y, u, v} of points) {
            ctx.save();
            ctx.rotate(angle);
            ctx.strokeStyle = light ? '#ab5724e6' : '#ffcf92ed';
            ctx.lineWidth = 2.75;
            for (const side of [-1, 1]) {
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.bezierCurveTo(side * .435 * petal, -.29 * petal, side * .245 * petal, -.765 * petal, 0, -petal);
                ctx.stroke();
            }
            ctx.restore();

            // Bend each stem around the icon. Wider turns need more clearance on the far side.
            const dx = -Math.sin(angle), dy = Math.cos(angle);
            const turn = Math.atan2(dx * v - dy * u, dx * u + dy * v);
            const mid = Math.atan2(dy, dx) + turn / 2;
            const bend = Math.max(37, 74 - 50 * Math.cos(turn / 2));
            ctx.save();
            ctx.strokeStyle = light ? '#a45224' : '#ffce8c';
            ctx.lineWidth = 2.1;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-dx * petal, -dy * petal);
            ctx.quadraticCurveTo(cx + bend * Math.cos(mid), cy + bend * Math.sin(mid), x, y);
            ctx.stroke();
            ctx.restore();
        }
        for (const point of points) {
            const {x, y} = point;
            const close = points.some(p => p !== point && Math.hypot(p.x - x, p.y - y) < 37);
            const size = close ? .54 : .8;
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(size, size);
            halo(0, 0, 42, light ? '#ffbf6980' : '#ffb3489c');
            circle(0, 0, 14, light ? '#fff4dc' : '#492a4b');
            circle(0, 0, 14, accent, 2);
            star(0, 0, 22, accent);
            star(0, 0, 12, light ? '#e98830' : '#fffbd9');
            ctx.restore();
        }
        for (const {id, cx, cy} of points) drawIcon(id, cx, cy);
        ctx.restore();
    }

    function brand() {
        ctx.save();
        ctx.translate(600, story ? 124 : 76);
        if (story) ctx.scale(1.33, 1.33);
        const name = 'What’s Your Metaphysics?';
        font(46, -.03);
        const left = -(ctx.measureText(name).width + 72) / 2;
        ctx.fillStyle = violet;
        ctx.textAlign = 'left';
        ctx.fillText(name, left + 72, 14);
        ctx.translate(left, -25);
        ctx.scale(2.14, 2.14);
        ctx.lineCap = 'round';
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.6;
        ctx.stroke(new Path2D('M14 2.4A10 10 0 0 0 3.3 17M10 21.7A10 10 0 0 0 21 7.8'));
        circle(12, 12, 3.4, accent, 1.6);
        circle(19, 5, 2.2, accent, 1.6);
        circle(5, 19, 2.2, accent, 1.6);
        ctx.restore();
    }

    sky();
    brand();
    const {title, pct, note, role, heading, summary} = result;
    const wrap = title.includes(' ') && (story ? title.length > 18 : title.length > 28);
    const detail = [role === 'closest' || role === 'commitment' ? '' : heading, note].filter(Boolean).join(' · ');
    const score = (role === 'commitment' ? 'My commitment · ' : '') + pct + '% similarity';
    if (wrap) {
        paragraph(title, story ? 279 : 185, story ? 119 : 79, story ? 117 : 80, 2, 1070, -.04);
    } else {
        label(title, story ? 338 : 227, story ? 182 : 133, ink, -.043);
    }
    const scoreY = story ? (wrap ? 495 : 458) : (wrap ? 333 : 306);
    label(score, scoreY, story ? 79 : 54, accent, -.022, true);
    if (detail) label(detail, scoreY + (story ? 68 : 53), story ? 51 : 40, violet);

    const extra = (wrap ? 1 : 0) + (detail ? 1 : 0);
    const scale = story ? 2.02 - extra * .15 : 1.59 - extra * .11;
    mandala(scale);
    if (story) {
        paragraph(summary, 1560, 67, 82, 3, 1060, -.016);
    } else {
        paragraph(summary, 1180, 51, 61, 2, 1070, -.016);
    }
    const y = story ? 1802 : 1322;
    ctx.beginPath();
    ctx.moveTo(88, y);
    ctx.lineTo(573, y);
    ctx.moveTo(627, y);
    ctx.lineTo(1112, y);
    ctx.strokeStyle = light ? '#85619c88' : '#b5a0d489';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    star(600, y, story ? 17 : 12, accent);
    label('Take the quiz', y + (story ? 115 : 77), story ? 66 : 47, accent, -.022, true);
    label('metaphysicsquiz.com', y + (story ? 205 : 139), story ? 75 : 51, ink);
}
