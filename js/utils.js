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

// Mark a central position only in the context of the system that holds it.
// The same four-point star appears in the guide and on the map.
function cornerstoneStar(label = '') {
    const accessible = label ? 'role="img" aria-label="' + label + '"' : 'aria-hidden="true"';
    return `<svg class="cornerstone-star" viewBox="0 0 20 20" ${accessible}>
        <path fill="currentColor" d="M10 0Q11.5 8.5 20 10Q11.5 11.5 10 20Q8.5 11.5 0 10Q8.5 8.5 10 0Z"/>
    </svg>`;
}

function cornerstoneMark(system, axis) {
    return secondEdition && QuizScoring.weight(system.id, axis) > QuizScoring.unitsPerStep
        ? cornerstoneStar('Cornerstone') : '';
}

function cornerstoneKey(text) {
    return `<span class="cornerstone-key">${cornerstoneStar()}${text}</span>`;
}

// Reuse the full catalog wording so “Both” and “Neither” make sense in isolation.
function cornerstoneList(system) {
    const list = document.createElement('dl');
    list.className = 'cornerstone-list';
    for (const dim of dimensions) {
        if (QuizScoring.weight(system.id, dim.id) === QuizScoring.unitsPerStep) continue;
        const option = dim.options.find(o => o.value === system.profile[dim.id]);
        const row = document.createElement('div');
        row.dataset.axis = dim.id;
        row.innerHTML = `<dt>${dim.label}</dt><dd>${option.profile_label}</dd>`;
        list.append(row);
    }
    return list;
}

// All relation counts refer to the original square. Show the added weight
// separately, using integer scoring units throughout the calculation.
function scoreExplanation(result, pair = false) {
    const {distance, maximum, differences} = result;
    const units = pair ? QuizScoring.pairUnits : QuizScoring.unitsPerStep;
    const base = differences.reduce((sum, d) => sum + d.distance, 0);
    const extra = distance - base * units;
    const exact = differences.filter(d => d.cornerstone && !d.distance).length;
    const label = pair ? 'Cornerstones and scoring' : `Exact on ${exact} of 3 cornerstones`;
    const description = pair
        ? `A star&nbsp;${cornerstoneStar()} marks one of a system’s three central answers. Each step costs an extra ⅙ when one side is starred, or an extra ⅓ when both are.`
        : `Stars&nbsp;${cornerstoneStar()} mark this system’s three central answers. Each step away from a starred answer adds an extra ⅓ step.`;
    const agreement = formatSteps(maximum - distance, units);
    const summary = distance === 0 ? 'Every answer matches, giving 100% similarity.'
        : distance === maximum ? 'Every answer is opposite, giving 0% similarity.'
        : `Subtracting the distance from ${maximum / units} leaves ${agreement} out of ${maximum / units}, or ${Math.round(result.percentage)}% similarity.`;
    return `<details class="score-explanation">
        <summary>${label}</summary>
        <p>${description}</p>
        <dl>
            <div><dt>Steps across all answers</dt><dd>${base}</dd></div>
            <div><dt>Extra for cornerstones</dt><dd>+ ${formatSteps(extra, units)}</dd></div>
            <div><dt>Total distance</dt><dd>${formatSteps(distance, units)} of ${maximum / units}</dd></div>
        </dl>
        <p>${summary}</p>
    </details>`;
}

// Same orientation as the full-size tetralemma in How it works.
const positionCorners = { '10': [5, 20], '11': [20, 5], '01': [35, 20], '00': [20, 35] };
const relationLabels = ['Exact', 'Adjacent', 'Opposite'];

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
    return positionDiagram('10', ['10', '00', '01'][distance]);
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
    link.href = '../v1/explore.html#' + encodeURIComponent(key);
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
