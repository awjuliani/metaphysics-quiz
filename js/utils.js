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

// Each mark accompanies a visible dimension label. The shared templates also serve v1.
const dimensionMarks = {
    ontology: `<path d="M3 24Q24-5 45 24Q24 53 3 24Z"/>
        <path class="accent" d="M24 14L32.6 19V29L24 34L15.4 29V19Z M15.4 19L24 24L32.6 19 M24 24V34"/>`,
    unity: `<circle cx="24" cy="24" r="19"/>
        <g class="accent"><circle cx="24" cy="16.8" r="6.15"/><circle cx="17.6" cy="27.9" r="6.15"/>
        <circle cx="30.4" cy="27.9" r="6.15"/></g>`,
    structure: `<path d="M21.7 11.8L9.3 33.2M26.3 11.8L38.7 33.2M11.5 37H36.5M24 12.3V21.4M20.4 28.4L10.7 34.6M27.6 28.4L37.3 34.6"/>
        <g class="accent"><circle cx="24" cy="8" r="4.3"/><circle cx="7.3" cy="37" r="4.2"/>
        <circle cx="40.7" cy="37" r="4.2"/><circle cx="24" cy="25.6" r="4.2"/></g>`,
    manifestation: `<circle cx="24" cy="14" r="10"/>
        <path class="accent" d="M12.5 24.7L3.5 29 24 39 44.5 29 35.5 24.7M8.5 36.2L24 44 39.5 36.2"/>`,
    dynamics: `<path d="M24 44C14 44 7 37 8 27Q8.6 20 15 14Q14 22 18 24C25 19 26 10 22 3C30 6 34 15 33 23Q37 21 38 17C45 30 40 44 24 44Z"/>
        <path class="accent" d="M22 43C15 38 21 34 25 27Q33 38 26 43"/>`,
    modality: `<path d="M6 40L38 8M26 8H38V20"/>
        <path class="accent" stroke-dasharray="3.5 5" d="M20 26Q27 26 33 32L42 41"/>
        <path class="accent" d="M41 30V41H30"/>`,
    purpose: `<path d="M12 27C11 37 18 41 24 44 30 41 37 37 36 27M10 27C10 17 38 17 38 27Z"/>
        <path class="accent" d="M24 20C24 14 23 9 17 7M24 17C24 7 31 5 39 4 38 12 34 17 24 17Z"/>`,
    divinity: `<path d="M13 11.7A18 18 0 1 0 35 11.7"/>
        <path class="accent" d="M24 2Q25 13 36 15Q25 16 24 30Q23 16 12 15Q23 13 24 2Z"/>`,
    character: `<circle cx="24" cy="24" r="19"/>
        <path class="accent" d="M19 5.7Q26 10 26 17L31 25Q32 27 30 27H26.5L26 31Q26 35 22 35H17L15 40.7M18 19H21"/>`,
    goodness: `<circle cx="24" cy="24" r="10.5"/>
        <path class="accent" d="M24 3V8M24 40V45M3 24H8M40 24H45M9 9L13 13M35 35L39 39M9 39L13 35M35 13L39 9"/>`,
    harmony: `<path class="accent" d="M17.5 14V34M24 14V36M30.5 14V34"/>
        <path d="M12 5C3 8 16 16 10 23 5 31 15 37 24 37S43 31 38 23C32 16 45 8 36 5M10 13H38M17 42H31"/>`,
};

function dimensionIcon(id) {
    if (!secondEdition || !Object.hasOwn(dimensionMarks, id)) return '';
    return `<svg class="dimension-icon" data-dimension="${id}" viewBox="0 0 48 48" width="24" height="24"
        aria-hidden="true" focusable="false">${dimensionMarks[id]}</svg>`;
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
        row.innerHTML = `<dt class="axis-name">${dimensionIcon(dim.id)}${dim.label}</dt><dd>${option.profile_label}</dd>`;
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
    link.href = 'v1/explore.html#' + encodeURIComponent(key);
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
