// Use the same deterministic engraving in the responsive hero and the exported card.
function drawEmanation(canvas, w, h, dark, scale = 2, { homepage = false } = {}) {
    if (!w || !h) return;
    const c = canvas.getContext('2d');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    c.scale(scale, scale);
    let seed = 91;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pi = Math.PI,
        tau = 2 * pi;
    function line(x, y, X, Y, stroke, lw = 1) {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(X, Y);
        c.strokeStyle = stroke;
        c.lineWidth = lw;
        c.stroke();
    }
    function dot(x, y, r, fill) {
        c.beginPath();
        c.arc(x, y, r, 0, tau);
        c.fillStyle = fill;
        c.fill();
    }
    function ring(x, y, r, ink, size = 1, ys = r, tilt = 0, a = 0, b = tau) {
        c.beginPath();
        c.ellipse(x, y, r, ys, tilt, a, b);
        c.strokeStyle = ink;
        c.lineWidth = size;
        c.stroke();
    }
    function grain(level) {
        const img = c.getImageData(0, 0, w * scale, h * scale),
            d = img.data;
        for (let i = 0; i < d.length; i += 4) {
            let weight = (rand() - 0.5) * level;
            d[i] += weight;
            d[i + 1] += weight;
            d[i + 2] += weight;
        }
        c.putImageData(img, 0, 0);
    }
    const s = h / 300,
        W = w / s,
        half = W / 2,
        R = Math.min(295, 0.396 * W),
        unit = Math.min(1, (W + 110) / 685);
    const ink = dark ? '#e3d5f1' : '#413461',
        gold = dark ? '#ffc989' : '#b26732';
    const plum = dark ? '#ac9bd3' : '#726098';
    const page = dark ? '#191930' : '#f7f3fc';
    const alpha = (color, amt) =>
        color +
        Math.round(Math.max(0, Math.min(1, amt)) * 255)
            .toString(16)
            .padStart(2, '0');
    c.scale(s, s);
    c.translate(half, 0);
    const stops = [[0, page], [0.38, dark ? '#24203f' : '#f2eaf7'], [0.76, dark ? '#42325e' : '#ebdcf1'], [1, page]];
    // On wide screens the sky spans the viewport even after the orbits stop growing.
    const desktop = w > 720;
    const edge = desktop ? half - 0.5 / s : half * 0.98;
    function skyWeight(x) {
        const t = Math.max(0, Math.min(1, (1 - Math.abs(x) / edge) / (desktop ? 0.78 : 0.66)));
        return desktop ? Math.sin(t * pi / 2) : t * t * (3 - 2 * t);
    }

    if (homepage) {
        // Blend into opaque paper before rounding. A translucent 8-bit mask loses
        // colour precision at low alpha and turns a gentle fade into vertical bands.
        const { width, height } = canvas;
        const image = c.createImageData(width, height);
        const pixels = image.data;
        const colors = stops.map(([, hex]) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)));
        const [red, green, blue] = colors[0];
        const weights = Float32Array.from({ length: width }, (_, x) => skyWeight(((x + 0.5) / width - 0.5) * W));
        let texture = 91; // Keep star positions independent of sky resolution.
        let segment = 0;
        for (let y = 0; y < height; y++) {
            const v = (y + 0.5) / height;
            if (v > stops[segment + 1][0]) segment++;
            const t = (v - stops[segment][0]) / (stops[segment + 1][0] - stops[segment][0]);
            const [dr, dg, db] = colors[segment].map((value, i) =>
                value + (colors[segment + 1][i] - value) * t - colors[0][i]);
            for (let x = 0, i = y * width * 4; x < width; x++, i += 4) {
                const weight = weights[x];
                // Split one xorshift32 sample into fading grain and a half-level
                // dither. It stays still, including across theme changes.
                texture ^= texture << 13;
                texture ^= texture >>> 17;
                texture ^= texture << 5;
                const grain = ((texture >>> 16) - 32767.5) / 65536;
                const dither = ((texture & 65535) - 32767.5) / 65536;
                const noise = grain * 12 * weight + dither;
                pixels[i] = red + dr * weight + noise;
                pixels[i + 1] = green + dg * weight + noise;
                pixels[i + 2] = blue + db * weight + noise;
                pixels[i + 3] = 255;
            }
        }
        c.putImageData(image, 0, 0);
    } else {
        const sky = c.createLinearGradient(0, 0, 0, 300);
        for (const [stop, color] of stops) sky.addColorStop(stop, color);
        c.fillStyle = sky;
        c.fillRect(-half, 0, W, 300);
    }
    function glow(x, y, r, tint, strength) {
        const grad = c.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, alpha(tint, strength));
        grad.addColorStop(0.3, alpha(tint, strength * 0.67));
        grad.addColorStop(1, alpha(tint, 0));
        dot(x, y, r, grad);
    }
    if (!homepage) glow(0, 197, 200, dark ? '#ffb36c' : '#ffeed6', dark ? 0.25 : 0.8);
    function op(x, y, rx, ry, angle, t) {
        const u = rx * Math.cos(t),
            v = ry * Math.sin(t);
        return [x + u * Math.cos(angle) - v * Math.sin(angle), y + v * Math.cos(angle) + u * Math.sin(angle)];
    }
    function spark(x, y, r, paint) {
        c.fillStyle = paint;
        c.beginPath();
        c.moveTo(x, y - 1.4 * r);
        c.quadraticCurveTo(x + 0.05 * r, y - 0.05 * r, x + r, y);
        c.quadraticCurveTo(x + 0.05 * r, y + 0.05 * r, x, y + 1.4 * r);
        c.quadraticCurveTo(x - 0.05 * r, y + 0.05 * r, x - r, y);
        c.quadraticCurveTo(x - 0.05 * r, y - 0.05 * r, x, y - 1.4 * r);
        c.fill();
    }
    for (let i = 0; i < W * 0.52; i++) {
        const x = (rand() - 0.5) * W,
            y = 24 + rand() * 195;
        if (Math.abs(x) < R * 0.38) continue;
        const radius = 0.15 + rand() * 0.79;
        const opacity = (0.15 + rand() * 0.39) * (homepage ? skyWeight(x) : 1);
        dot(x, y, radius, alpha(ink, opacity));
    }
    for (const [x, y, r] of [
        [-0.88, 79, 5],
        [0.69, 62, 4],
        [-0.54, 124, 3.2],
        [0.92, 146, 5.6],
        [-1.21, 135, 4],
        [1.19, 91, 3.5],
        [-0.27, 47, 2.6],
        [0.41, 113, 3.3],
    ]) {
        if (Math.abs(x * R) >= half - 8) continue;
        const opacity = 0.86 * (homepage ? skyWeight(x * R) : 1);
        spark(x * R, y, r, alpha(x < 0 ? ink : gold, opacity));
    }
    function etched(x, y, r, angle = -0.46, copper = false) {
        c.save();
        c.translate(x, y);
        c.rotate(angle);
        const shade = copper ? (dark ? '#954937' : '#9d4c32') : '#383059';
        const lit = copper ? '#ffdb9f' : dark ? '#ead9ee' : '#f7e8d1';
        const fill = c.createRadialGradient(-r * 0.28, -r * 0.73, r * 0.08, 0, -r * 0.1, r * 1.08);
        fill.addColorStop(0, lit);
        fill.addColorStop(0.42, copper ? '#f1a361' : '#ddd2df');
        fill.addColorStop(0.8, copper ? '#b96236' : '#9183ad');
        fill.addColorStop(1, shade);
        dot(0, 0, r, fill);
        c.save();
        c.beginPath();
        c.arc(0, 0, r, 0, tau);
        c.clip();
        const step = r > 20 ? 1.66 : 1.48;
        for (let i = -r + step * 0.44; i < r; i += step) {
            const l = Math.sqrt(r * r - i * i);
            c.beginPath();
            for (let a = 0; a <= 40; a++) {
                const theta = (pi * a) / 40;
                c.lineTo(-l * Math.cos(theta), i + 0.24 * l * Math.sin(theta));
            }
            c.strokeStyle = alpha(shade, 0.78);
            c.lineWidth = 0.24 + 1.2 * (i / r + 1) * 0.5;
            c.stroke();
        }
        for (let i = 0; i < r * r * 1.24; i++) {
            const a = (rand() - 0.5) * 2 * r,
                b = (rand() - 0.5) * 2 * r;
            if (a * a + b * b < r * r && b / r > rand() * 0.8 - 0.53 - (a / r) * 0.34)
                line(a, b, a + 1.4, b - 1.9, alpha(shade, 0.72), 0.52);
        }
        c.restore();
        ring(0, 0, r, dark ? '#ddcae8' : shade, 0.85);
        c.restore();
    }
    function sun(x, y, r, factor = 1) {
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, '#fffdde');
        g.addColorStop(0.68, '#ffe399');
        g.addColorStop(1, dark ? '#ffbd69' : '#ea9147');
        if (!homepage) {
            glow(x, y, r * 5, '#ffb752', dark ? 0.38 : 0.54);
            glow(x, y, r * 2.7, '#fffbdc', 0.79);
        }
        for (let i = 0; i < 96; i++) {
            const a = (i * tau) / 96,
                ra = r + 5,
                rb = r + factor * (i % 12 === 0 ? 34 : i % 4 === 0 ? 24 : 9 + rand() * 8);
            line(
                x + ra * Math.cos(a),
                y + ra * Math.sin(a),
                x + rb * Math.cos(a),
                y + rb * Math.sin(a),
                alpha(gold, i % 4 === 0 ? 0.83 : 0.5),
                i % 4 === 0 ? 0.92 : 0.57
            );
        }
        ring(x, y, r + 4, alpha(gold, 0.79), 0.78);
        dot(x, y, r, g);
        ring(x, y, r, alpha(gold, 0.84), 0.94);
    }
    function orbit(y, rx, ry, a = 0, tint = ink, strength = 0.78) {
        ring(0, y, rx, alpha(tint, strength), 0.92, ry, a);
        c.setLineDash([0.9, 3.8]);
        ring(0, y, rx + 5, alpha(tint, strength * 0.78), 0.85, ry + 3.5, a);
        c.setLineDash([]);
        return (t) => op(0, y, rx, ry, a, t);
    }
    function axis(y0, y1) {
        line(0, y0, 0, y1, alpha(gold, 0.83), 0.85);
        for (let j = y0; j < y1; j += 10) line(-2, j, 2, j, alpha(gold, 0.52), 0.7);
    }
    function moon(at, t, r, tilt = -0.46, copper = false) {
        const [x, y] = at(t);
        etched(x, y, r, tilt, copper);
    }
    // A single source, two intermediate rings and the planetary orbits.
    const a = 61,
        b = 119,
        d = 164,
        e = 213;
    const narrow = 0.31 * R,
        medium = 0.604 * R;
    axis(a, 275);
    for (const sign of [-1, 1]) {
        for (let i = 1; i <= 15; i++) {
            const x = (sign * R * i) / 15;
            line(
                0,
                a,
                x,
                e,
                alpha(gold, i % 5 === 0 ? 0.47 : i % 3 === 0 ? 0.27 : 0.1),
                i % 5 === 0 ? 0.78 : 0.5
            );
        }
        for (const [y, r, ry] of [
            [b, narrow, 17],
            [d, medium, 28],
            [e, R, 43],
        ]) {
            line(sign * r, y, 0, a, alpha(gold, 0.47), 0.69);
            dot(sign * r, y, 2.2, gold);
            line(sign * r, y - 5, sign * r, y + 5, alpha(ink, 0.72), 0.71);
        }
    }
    ring(0, e, medium, alpha(plum, 0.28), 0.76, 53, 0, pi, tau);
    const upper = orbit(b, narrow, 17, 0, gold, 0.96);
    const mid = orbit(d, medium, 28, 0, plum, 0.88);
    const low = orbit(e, R, 43);
    ring(0, e, R * 0.79, alpha(plum, 0.61), 0.81, 34);
    const crossing = orbit(e - 5, R * 0.876, 32, -0.145, ink, 0.63);
    sun(0, a, 15);
    spark(0, b, 8, gold);
    ring(0, b, 11, alpha(gold, 0.74), 0.72);
    for (const t of [0.18, pi + 0.21]) dot(...upper(t), 3.7, gold);
    moon(mid, 1.02, 9 * unit + 3, -0.75, true);
    moon(mid, 3.39, 6 * unit + 2, 0.83);
    ring(0, d, 13, alpha(gold, 0.78), 0.9);
    dot(0, d, 5.5, gold);
    dot(...mid(2.28), 2.7, plum);
    moon(low, 3.56, 15 * unit + 3, 0.55);
    moon(low, 0.61, 8 * unit + 2, -0.75);
    moon(low, 2.15, 20 * unit + 5, 0.7);
    moon(crossing, 5.78, 12 * unit + 3, -0.7);
    moon(low, 1.16, 10 * unit + 2, -0.7, true);
    dot(...low(4.02), 2.5, ink);
    dot(...crossing(2.95), 3.5, gold);
    dot(...low(1.57), 3, gold);
    for (let t = 0; t < 24; t++) {
        const [x, y] = low((t * tau) / 24);
        dot(x, y, 1.22, ink);
    }

    const fade = c.createLinearGradient(0, 264, 0, 300);
    fade.addColorStop(0, alpha(page, 0));
    fade.addColorStop(1, page);
    c.fillStyle = fade;
    c.fillRect(-half, 264, W, 36);
    if (!homepage) grain(12);
}
const skyCanvas = document.getElementById('emanation');
if (skyCanvas) {
    // Without the stylesheet, the bitmap must never set its own observed
    // layout size. Otherwise each high-DPI redraw can double both dimensions.
    skyCanvas.style.contain = 'size';
    function renderSky() {
        drawEmanation(
            skyCanvas,
            skyCanvas.clientWidth,
            skyCanvas.clientHeight,
            document.documentElement.classList.contains('dark-mode'),
            Math.min(2, window.devicePixelRatio || 1),
            { homepage: true }
        );
    }
    new ResizeObserver(renderSky).observe(skyCanvas);
    document.addEventListener('themechange', renderSky);
}
