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

/**
 * Get a description of similarity based on percentage
 * @param {number} percentage - Similarity percentage (0-100)
 * @returns {string} Human-readable description
 */
function getSimilarityDescription(percentage) {
    if (percentage >= 90) return "Nearly identical worldviews";
    if (percentage >= 75) return "Very similar perspectives";
    if (percentage >= 60) return "More alike than different";
    if (percentage >= 40) return "Some common ground";
    if (percentage >= 25) return "Quite different outlooks";
    return "Fundamentally different views";
}
