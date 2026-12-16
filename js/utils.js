// Keep input and focus synchronous while the new content settles into place.
function revealChange(element) {
    if (!matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
    element.animate?.(
        [
            { opacity: 0.4, transform: 'translateY(5px)' },
            { opacity: 1, transform: 'none' },
        ],
        { duration: 220, easing: 'ease-out' }
    );
}

// Same orientation as the full-size tetralemma in How it works.
const positionCorners = { '10': [5, 20], '11': [20, 5], '01': [35, 20], '00': [20, 35] };
const relationLabels = document.documentElement.dataset.edition === 'v2'
    ? ['Exact', 'Partial', 'No overlap'] : ['Exact', 'Adjacent', 'Opposite'];

function positionDiagram(first, second) {
    const [x, y] = positionCorners[first];
    const [u, v] = positionCorners[second];
    const shared = first === second;
    return `<svg class="position-diagram" viewBox="0 0 40 40" aria-hidden="true">
        <path d="M5 20 20 5 35 20 20 35Z" fill="none" stroke="var(--edge)" stroke-width="1.5"/>
        <path d="M${x} ${y}L${u} ${v}" stroke="currentColor" stroke-width="2.5"/>
        <circle cx="${x}" cy="${y}" r="${shared ? 5 : 4.5}" fill="var(--tone)"/>
        <circle cx="${u}" cy="${v}" r="${shared ? 2.8 : 4.5}" fill="var(--gold)"
            stroke="var(--paper)" stroke-width="${shared ? 1 : 0}"/>
    </svg>`;
}

// A reader-facing name can change while the stored answer stays stable.
function positionName(option) {
    return option.short_label ?? option.value;
}

function positionRelation(id, first, second) {
    const distance = Scoring.dimensionDistance(id, first, second);
    const glyph = positionDiagram(Scoring.code(id, first), Scoring.code(id, second));
    return `<span class="position-relation">${relationLabels[distance]}${glyph}</span>`;
}

// Totals and definitions illustrate the three distances from a fixed example corner.
function relationExample(distance) {
    return positionDiagram('10', ['10', secondEdition ? '11' : '00', '01'][distance]);
}

function alignmentSummary(differences) {
    return relationLabels
        .map((label, distance) => {
            const count = differences.filter(d => d.distance === distance).length;
            return `<span class="relation-count">${count} ${label.toLowerCase()}${relationExample(distance)}</span>`;
        })
        .join(' · ');
}
// Keep retired profiles readable without silently substituting another system.
function showArchivedProfile(key) {
    document.getElementById('archive-notice')?.remove();
    const name = Catalogue.originalName(key);
    if (!name || Catalogue.resolve(key)) return;
    const notice = document.createElement('p');
    notice.id = 'archive-notice';
    notice.setAttribute('role', 'status');
    const link = document.createElement('a');
    link.className = 'action-link';
    link.href = '../explore.html#' + encodeURIComponent(key);
    link.textContent = 'Read about ' + name + ' in the first edition';
    notice.append(name + ' appears only in the original catalog. ', link);
    document.querySelector('.page-heading').append(notice);
}

function scrollToEntry() {
    const id = location.hash.slice(1);
    if (!id) return;
    try {
        document.getElementById(decodeURIComponent(id))?.scrollIntoView();
    } catch {
        /* Ignore malformed fragments. */
    }
}
function systemDescription(system) {
    const reference = system.wiki
        ? `<a class="action-link" href="${system.wiki}" target="_blank" rel="noopener noreferrer">${Catalogue.referenceLabel(system)}</a>`
        : '';
    return `<p class="system-description">${system.description}</p>
        <p class="small source">Recommended reading · <em>${system.primary_source}</em></p>
        ${reference}`;
}

// Provide a selectable link even when clipboard access is blocked.
function setupCopyLink(button, destination) {
    const label = button.textContent;
    const field = document.createElement('input');
    field.type = 'text';
    field.readOnly = true;
    field.hidden = true;
    field.className = 'copy-field';
    field.setAttribute('aria-label', 'Link to copy');
    button.after(field);
    button.setAttribute('aria-live', 'polite');
    let timer;
    function reset() {
        clearTimeout(timer);
        button.textContent = label;
        field.hidden = true;
    }
    button.onclick = async () => {
        reset();
        const url = new URL(destination(), location.href).href;
        try {
            await navigator.clipboard.writeText(url);
            if (url !== new URL(destination(), location.href).href) return;
            button.textContent = 'Link copied';
            timer = setTimeout(reset, 2200);
        } catch {
            field.value = url;
            field.hidden = false;
            field.select();
        }
    };
    return reset;
}
