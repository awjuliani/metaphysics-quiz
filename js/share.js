const shareCanvas = document.getElementById('share-banner');
const shareSelection = document.getElementById('share-selected');
const shareStatus = document.getElementById('share-status');
const downloadButton = document.getElementById('share-download');
const imageButton = document.getElementById('share-image');
const copyButton = document.getElementById('share-copy');
let shareState;
let cardSky;

// The public URL is always the quiz home. Never forward query strings or fragments.
function makeShareState(groups, view, selected, includeSelection) {
    const leaders = groups[0].matches;
    const focus = includeSelection ? selected : leaders[0];
    const matches = groups.find((group) => group.distance === focus.distance).matches;
    const role = includeSelection ? view : 'closest';
    const name = focus.system.name;
    const count = matches.length;
    const tie = count > 1;
    const pct = Math.round(focus.percentage);
    const label = {
        closest: 'Closest',
        next: 'Next closest',
        furthest: 'Furthest',
        commitment: 'My commitment',
    }[role];
    let heading = role === 'commitment' ? label : label + (tie ? ' matches' : ' match');
    let title = name;
    let note = '';
    let slug = Catalogue.id(name);
    if (includeSelection) {
        if (role === 'commitment') {
            note =
                matches === leaders
                    ? tie
                        ? `One of ${count} closest matches`
                        : 'Also my closest match'
                    : tie
                      ? `One of ${count} systems at this distance`
                      : 'Selected before the quiz';
        } else if (tie) {
            heading = label + ' match';
            note = `One of ${count} tied for ${label.toLowerCase()}`;
        }
    } else if (tie) {
        title =
            count === 2 ? leaders.map((m) => m.system.name).join(' and ') : `${count} systems tied for closest`;
        slug = count + '-way-tie';
    }
    const edition = secondEdition ? ' · Second edition' : '';
    const text = `${heading} · ${title} · ${pct}% similarity${note ? ' · ' + note : ''} — What’s Your Metaphysics?${edition}`;
    const url = new URL('./', location.href).href;
    const filename = `metaphysics-${role}-${slug + (includeSelection && tie ? '-' + count + '-way-tie' : '')}-${pct}.png`;
    const summary = tie && !includeSelection
        ? 'My answers are equally close to ' + (count === 2 ? 'both systems.' : 'all ' + count + ' systems.')
        : focus.system.summary;
    return { heading, title, note, pct, text, url, filename, role, summary };
}

function updateSharing(groups, view, selected) {
    // Each new selection returns to the private default, even on the commitment tab.
    shareSelection.checked = false;
    document.getElementById('share-option').hidden = view === 'closest' && groups[0].matches.length === 1;
    shareSelection.nextElementSibling.textContent =
        view === 'commitment'
            ? `Include my commitment to ${selected.system.name} instead of the closest result`
            : `Feature ${selected.system.name} in the shared result`;
    function refresh() {
        const state = makeShareState(groups, view, selected, shareSelection.checked);
        shareState = state;
        document.getElementById('share-title').textContent = 'Share · ' + state.heading;
        document.getElementById('banner-system-name').textContent = state.title;
        document.getElementById('share-text').textContent = state.text;
        shareStatus.textContent = '';
        const full = encodeURIComponent(`${state.text} ${state.url}`);
        const text = encodeURIComponent(state.text);
        const url = encodeURIComponent(state.url);
        const endpoints = {
            twitter: `https://twitter.com/intent/tweet?text=${text}&url=${url}`,
            bluesky: `https://bsky.app/intent/compose?text=${full}`,
            threads: `https://www.threads.net/intent/post?text=${full}`,
            linkedin: `https://www.linkedin.com/feed/?shareActive=true&text=${full}`,
            reddit: `https://www.reddit.com/submit?url=${url}&title=${text}`,
            facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
        };
        for (const [id, href] of Object.entries(endpoints)) document.getElementById('share-' + id).href = href;
        try {
            if (secondEdition) {
                const format = document.querySelector('.share-settings [data-format][aria-pressed="true"]').dataset.format;
                const palette = document.querySelector('.share-settings [data-palette][aria-pressed="true"]').dataset.palette;
                const answers = dimensions.map(({id}) => ({id, code: Scoring.code(id, userAnswers[id])}));
                drawSharePortrait(shareCanvas, state, answers, format, palette);
                state.filename = state.filename.replace('.png', '-' + format + '-' + palette + '.png');
            } else {
                drawShareCard(state);
            }
            shareCanvas.hidden = false;
            downloadButton.disabled = false;
        } catch {
            if (imageButton) showImageShare(false);
            shareCanvas.hidden = true;
            downloadButton.disabled = true;
            shareStatus.textContent = 'Image unavailable. You can still copy your result.';
            return;
        }
        if (imageButton) showImageShare(canSharePNG());
    }
    shareSelection.onchange = refresh;
    for (const button of document.querySelectorAll('.share-settings button')) {
        button.onclick = () => {
            if (button.getAttribute('aria-pressed') === 'true') return;
            for (const choice of button.parentElement.children) {
                choice.setAttribute('aria-pressed', String(choice === button));
            }
            refresh();
        };
    }
    refresh();
}

// This exact preview is also the download. Use a fixed palette for portability.
function drawShareCard({ heading, title, note, pct, url }) {
    const ctx = shareCanvas.getContext('2d');
    if (!cardSky) {
        const sky = document.createElement('canvas');
        drawEmanation(sky, 900, 300, false, 1.5);
        cardSky = sky;
    }
    ctx.fillStyle = '#f7f3fc';
    ctx.fillRect(0, 0, 1200, 800);
    ctx.drawImage(cardSky, 0, 330, 1200, 400);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#634683';
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillText(heading.toUpperCase() + (secondEdition ? ' · SECOND EDITION' : ''), 600, 73);
    ctx.fillStyle = '#272341';
    let size = 72;
    do {
        ctx.font = `${size--}px Georgia,serif`;
    } while (ctx.measureText(title).width > 1100 && size > 30);
    ctx.fillText(title, 600, 165);
    ctx.font = 'italic 52px Georgia,serif';
    ctx.fillStyle = '#634683';
    ctx.fillText(`${pct}% similarity`, 600, 243);
    ctx.font = '30px Arial,sans-serif';
    ctx.fillText(note, 600, 306);
    ctx.fillStyle = '#39305d';
    ctx.font = '28px Arial,sans-serif';
    ctx.fillText(`What’s Your Metaphysics?  ·  ${url.replace(/^https?:\/\//, '').replace(/\/$/, '')}`, 600, 762, 1100);
}

function showImageShare(available) {
    imageButton.hidden = !available;
    imageButton.disabled = !available;
    copyButton.className = available ? 'outline' : 'primary-btn';
}

function canSharePNG() {
    if (!navigator.share || !navigator.canShare) return false;
    try {
        return navigator.canShare({files: [new File([], 'result.png', {type: 'image/png'})]});
    } catch {
        return false;
    }
}

function previewPNG() {
    const url = shareCanvas.toDataURL('image/png');
    if (!url.startsWith('data:image/png;base64,')) throw new Error('No image');
    return url;
}

// Take a snapshot only on demand. Keep the call to share() in the same
// user gesture, even on browsers that defer canvas.toBlob() until idle.
if (imageButton) imageButton.onclick = async () => {
    const state = shareState;
    imageButton.disabled = true;
    shareStatus.textContent = '';
    try {
        const data = atob(previewPNG().split(',')[1]);
        const bytes = new Uint8Array(data.length);
        for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i);
        const file = new File([bytes], state.filename, {type: 'image/png'});
        await navigator.share({files: [file]});
    } catch (error) {
        if (shareState === state && error.name !== 'AbortError') {
            shareStatus.textContent = 'Couldn’t open sharing. Download the image to attach it yourself.';
        }
    } finally {
        if (shareState === state) imageButton.disabled = false;
    }
};

copyButton.onclick = async () => {
    const state = shareState;
    try {
        await navigator.clipboard.writeText(`${state.text} ${state.url}`);
        if (shareState === state) shareStatus.textContent = 'Result and link copied.';
    } catch {
        if (shareState === state) {
            shareStatus.textContent =
                'Copy was blocked. Select the result and link above to copy them manually.';
            document.getElementById('share-text').textContent = `${state.text} ${state.url}`;
        }
    }
};
downloadButton.onclick = () => {
    try {
        const link = document.createElement('a');
        link.download = shareState.filename;
        link.href = previewPNG();
        link.click();
    } catch {
        shareStatus.textContent = 'Could not download the image. You can still copy your result.';
    }
};
