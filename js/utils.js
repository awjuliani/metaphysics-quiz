// Shared Utility Functions Module
// This module provides common utility functions used across multiple pages

/**
 * Original v1 key for counters and filenames. Use Catalogue.id for public links.
 * @param {string} systemName - The system name
 * @returns {string} URL-safe slug
 */
function getSystemSlug(systemName) {
    return systemName.toLowerCase().replace(/\s+/g, '-');
}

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

function describeAlignment(differences) {
    return ['exact', 'adjacent', 'opposite']
        .map((label, distance) => differences.filter((d) => d.distance === distance).length + ' ' + label)
        .join(' · ');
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
    return `<p class="system-description">${system.description}</p>
        <p class="small source">Recommended reading · <em>${system.primary_source}</em></p>
        <a class="action-link" href="${system.wiki}" target="_blank" rel="noopener noreferrer">${Catalogue.referenceLabel(system)}</a>`;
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
