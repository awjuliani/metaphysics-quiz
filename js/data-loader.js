// Shared Data Loading Module
// Loads dimensions and systems data, updates count displays in the UI

// Global data storage (accessible to other scripts)
let dimensions = [];
let systems = [];
const secondEdition = document.documentElement.dataset.edition === 'v2';

const dataVersion = secondEdition ? new URL(document.currentScript.src).search : '';
async function fetchData(path) {
    if (path.startsWith('data/v2/')) path += dataVersion;
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Cannot load ${path} (${response.status})`);
    return response.json();
}

function showLoadError(error) {
    console.error('Unable to load local data', error);
    const message = document.createElement('div');
    message.className = 'card';
    message.setAttribute('role', 'alert');
    message.textContent = 'Unable to load quiz data. ';
    const retry = document.createElement('button');
    retry.className = 'btn primary-btn';
    retry.textContent = 'Retry';
    retry.onclick = () => location.reload();
    message.append(retry);
    document.querySelector('main, #map-wrapper').replaceChildren(message);
}

/**
 * Load dimensions and systems data from JSON files
 * @returns {Promise<{dimensions: Array, systems: Array}>} The loaded data
 */
async function loadQuizData() {
    if (secondEdition) {
        const [questions, catalogue, notes, trios] = await Promise.all(
            ['dimensions', 'systems', 'explanations', 'cornerstones'].map(file => fetchData('data/v2/' + file + '.json'))
        );
        const scorer = createV2Scoring(questions);
        QuizScoring = scorer.forQuiz(catalogue, trios);
        if (catalogue.length !== 44) throw new Error('Incomplete v2 catalogue');
        for (const s of catalogue) {
            s.reasons = {};
            for (const {id} of questions) {
                const note = notes[s.id]?.[id];
                if (note?.value !== s.profile[id] || !note.why?.trim()) throw new Error('Mismatched explanation');
                s.reasons[id] = note.why;
            }
        }
        // Only the curated text fields are interpolated into the shared page templates.
        if (/[<>]/.test(JSON.stringify([questions, catalogue]))) throw new Error('Invalid v2 text');
        Catalogue.useSecondEdition(catalogue);
        Scoring = scorer;
        dimensions = questions;
        systems = catalogue;
        return {dimensions, systems};
    }
    const [dimensionsData, original, edits] = await Promise.all([
        fetchData('data/dimensions.json'),
        fetchData('data/systems-v1.9.json'),
        fetchData('data/editorial-v1.9.json')
    ]);

    const systemsData = Catalogue.edition(original, edits);
    Scoring.validateCatalogue(dimensionsData, systemsData);
    if (systemsData.length !== 40) throw new Error('Incomplete v1 catalogue');
    // Site templates expect plain text and HTTPS links from the local catalogue.
    const plainText = value => typeof value === 'string' && value.trim() && !/[<>]/.test(value);
    const slugs = new Set();
    for (const system of systemsData) {
        const slug = system.name.toLowerCase().replace(/\s+/g, '-');
        if (![system.name, system.description, system.primary_source].every(plainText) ||
            /["#/?]/.test(slug) || slugs.has(slug) || typeof system.wiki !== 'string' ||
            !/^https:\/\/[^"<>\s]+$/.test(system.wiki) || new URL(system.wiki).protocol !== 'https:') {
            throw new Error('Invalid system metadata');
        }
        slugs.add(slug);
    }
    for (const dim of dimensionsData) {
        if ([dim.label, dim.question, dim.expanded_question,
            ...dim.options.flatMap(o => [o.label, o.expanded_label])]
            .some(value => !plainText(value))) {
            throw new Error('Incomplete question');
        }
    }
    dimensions = dimensionsData;
    systems = systemsData;

    return { dimensions, systems };
}

/**
 * Update dimension and system count displays in the UI
 */
function updateCountDisplays() {
    document.querySelectorAll('.dimension-count').forEach(el => {
        el.textContent = dimensions.length;
    });

    document.querySelectorAll('.system-count').forEach(el => {
        el.textContent = systems.length;
    });
}

/**
 * Initialize data loading and update UI counts
 * Call this on pages that only need to display counts (not full quiz)
 * @param {Function} [onSuccess] - Optional callback after successful load
 */
function initDataLoader(onSuccess) {
    loadQuizData()
        .then(data => {
            updateCountDisplays();
            if (onSuccess) onSuccess(data);
        })
        .catch(showLoadError);
}
