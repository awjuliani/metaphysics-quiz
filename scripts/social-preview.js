// Run manually after a branding change. Commit the JPEG so release builds
// don't depend on the rendering machine's fonts or browser.
const {chromium} = require('playwright');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

async function render() {
    const browser = await chromium.launch();
    try {
        const page = await browser.newPage({viewport: {width: 1200, height: 630}, reducedMotion: 'reduce'});
        await page.setContent(`<!doctype html><html class="dark-mode"><body class="index">
            <div class="hero">
                <h1>What’s your <em>metaphysics?</em></h1>
                <p>Explore your worldview in 11 questions.</p>
            </div>
            <canvas></canvas>
        </body></html>`);
        await page.addStyleTag({path: path.join(root, 'css/style.css')});
        await page.addStyleTag({content: `
            .hero { height: 200px; justify-content: end; gap: 12px; }
            .hero h1 { font-size: 96px; }
            .hero p { color: var(--gold); font: 38px/1.25 var(--display); }
            canvas { display: block; width: 1200px; height: 430px; }
        `});
        await page.addScriptTag({path: path.join(root, 'js/emanation.js')});
        await page.evaluate(() => drawEmanation(document.querySelector('canvas'), 1200, 430, true, 2, {homepage: true}));
        await page.screenshot({path: path.join(root, 'v2/social-preview.jpg'), quality: 94});
    } finally {
        await browser.close();
    }
}

render();
