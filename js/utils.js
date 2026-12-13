// Shared Utility Functions Module
// This module provides common utility functions used across multiple pages

/**
 * Generate a URL-safe slug from a system name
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
        <a class="action-link" href="${system.wiki}" target="_blank" rel="noopener">Read more</a>`;
}
