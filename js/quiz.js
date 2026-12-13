// Quiz Logic Module
// Note: Requires data-loader.js to be loaded first (provides dimensions, systems globals)

// DOM Elements
const views = {
    intro: document.getElementById('intro-view'),
    commitment: document.getElementById('commitment-view'),
    quiz: document.getElementById('quiz-view'),
    results: document.getElementById('results-view')
};

const startBtn = document.getElementById('start-btn');

const backBtn = document.getElementById('back-btn');
const nextBtn = document.getElementById('next-btn');
const showNextBtn = document.getElementById('show-next-btn');
const showCommitmentBtn = document.getElementById('show-commitment-btn');
const skippedCommitmentBtn = document.getElementById('skip-commitment-btn');
const confirmCommitmentBtn = document.getElementById('confirm-commitment-btn');
const commitmentSelect = document.getElementById('commitment-select');
const resultToggleContainer = document.getElementById('result-toggle-container');
const progressBar = document.getElementById('progress-bar');
const dimensionLabel = document.getElementById('dimension-label');
const questionText = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');
const themeToggleBtn = document.getElementById('theme-toggle');
const modeStandardBtn = document.getElementById('mode-standard');
const modeExpandedBtn = document.getElementById('mode-expanded');
const commitmentModeStandardBtn = document.getElementById('commitment-mode-standard');
const commitmentModeExpandedBtn = document.getElementById('commitment-mode-expanded');

// State
let currentQuestionIndex = 0;
let userAnswers = {};
let isExpandedMode = false;
let userCommitment = null;

initDataLoader(() => {
    if (!views.intro && views.quiz) startQuizFlow();
});

// Event Listeners
if (startBtn && startBtn.tagName === 'BUTTON') startBtn.addEventListener('click', startQuizFlow);
if (commitmentSelect) commitmentSelect.addEventListener('change', toggleCommitmentButtons);
if (skippedCommitmentBtn) skippedCommitmentBtn.addEventListener('click', () => handleCommitment(false));
if (confirmCommitmentBtn) confirmCommitmentBtn.addEventListener('click', () => handleCommitment(true));

if (backBtn) backBtn.addEventListener('click', prevQuestion);
if (nextBtn) nextBtn.addEventListener('click', nextQuestion);
for (const button of resultToggleContainer.querySelectorAll('button')) {
    button.addEventListener('click', () => toggleResultView(button.dataset.view));
}
// Theme toggle is now handled by js/theme.js via setupThemeToggle()
setupThemeToggle();

// Mode toggle button handlers
function setExpandedMode(expanded) {
    isExpandedMode = expanded;
    // Update all toggle button states
    if (modeStandardBtn) modeStandardBtn.classList.toggle('active', !expanded);
    if (modeExpandedBtn) modeExpandedBtn.classList.toggle('active', expanded);
    if (commitmentModeStandardBtn) commitmentModeStandardBtn.classList.toggle('active', !expanded);
    if (commitmentModeExpandedBtn) commitmentModeExpandedBtn.classList.toggle('active', expanded);
    renderQuestion();
}

if (modeStandardBtn) modeStandardBtn.addEventListener('click', () => setExpandedMode(false));
if (modeExpandedBtn) modeExpandedBtn.addEventListener('click', () => setExpandedMode(true));
if (commitmentModeStandardBtn) commitmentModeStandardBtn.addEventListener('click', () => setExpandedMode(false));
if (commitmentModeExpandedBtn) commitmentModeExpandedBtn.addEventListener('click', () => setExpandedMode(true));

// Theme initialization and toggle are now handled by js/theme.js
// initTheme() is called automatically when theme.js loads
// setupThemeToggle() is called above in the event listeners section;

function switchView(viewName) {
    // If views don't exist (e.g. we are on a page that doesn't have them), do nothing or handle gracefully
    if (!views[viewName]) return;

    Object.values(views).forEach(view => {
        if (view) {
            view.classList.add('hidden');
            view.classList.remove('active');
        }
    });

    if (views[viewName]) {
        views[viewName].classList.remove('hidden');
        // Small delay to allow display:block to apply before opacity transition
        setTimeout(() => {
            views[viewName].classList.add('active');
        }, 10);
    }
}

function startQuizFlow() {
    // Populate dropdown
    if (commitmentSelect && systems.length > 0 && commitmentSelect.options.length <= 1) {
        // Sort systems alphabetically
        const sortedSystems = [...systems].map((s, i) => ({ name: s.name, index: i }))
            .sort((a, b) => a.name.localeCompare(b.name));

        sortedSystems.forEach(sys => {
            const option = document.createElement('option');
            option.value = sys.index;
            option.textContent = sys.name;
            commitmentSelect.appendChild(option);
        });
    }

    if (views.commitment) {
        switchView('commitment');
        toggleCommitmentButtons(); // specific check on load
    } else {
        startQuiz();
    }
}

function toggleCommitmentButtons() {
    if (!commitmentSelect || !confirmCommitmentBtn || !skippedCommitmentBtn) return;

    if (commitmentSelect.value !== "") {
        confirmCommitmentBtn.classList.remove('hidden');
        skippedCommitmentBtn.classList.add('hidden');
    } else {
        confirmCommitmentBtn.classList.add('hidden');
        skippedCommitmentBtn.classList.remove('hidden');
    }
}

function handleCommitment(isConfirmed) {
    if (isConfirmed) {
        const val = commitmentSelect.value;
        if (val !== "") {
            userCommitment = parseInt(val);
        } else {
            // If they clicked next but nothing selected, treat as skip or alert? 
            // Treating as skip for smoother UX, or we could require it.
            // Let's require it if they click Next.
            alert("Please select a system or click Skip.");
            return;
        }
    } else {
        userCommitment = null;
    }
    startQuiz();
}

function startQuiz() {
    currentQuestionIndex = 0;
    userAnswers = {};
    switchView('quiz');
    renderQuestion();
}

function prevQuestion() {
    if (currentQuestionIndex > 0) {
        currentQuestionIndex--;
        renderQuestion();
    }
}

function nextQuestion() {
    if (currentQuestionIndex < dimensions.length - 1) {
        currentQuestionIndex++;
        renderQuestion();
    } else {
        calculateResult();
    }
}

function renderQuestion() {
    if (!views.quiz) return;

    const dimension = dimensions[currentQuestionIndex];

    // Update Back Button Visibility
    if (backBtn) {
        if (currentQuestionIndex === 0) {
            backBtn.classList.add('hidden');
        } else {
            backBtn.classList.remove('hidden');
        }
    }

    // Initialize shuffled display order for this dimension if not exists
    if (!dimension._shuffledOrder) {
        // Create shuffled indices for display to avoid order bias
        dimension._shuffledOrder = [...Array(dimension.options.length).keys()].sort(() => Math.random() - 0.5);
    }

    // Get current selection (single value or null)
    const currentSelection = userAnswers[dimension.id] || null;

    // Show/hide Next Button based on selection
    if (nextBtn) {
        if (currentSelection) {
            nextBtn.classList.remove('hidden');
        } else {
            nextBtn.classList.add('hidden');
        }
    }

    // Update Progress
    if (progressBar) {
        const progress = (currentQuestionIndex / dimensions.length) * 100;
        progressBar.style.width = `${progress}%`;
    }

    // Update Content
    if (dimensionLabel) dimensionLabel.textContent = `Dimension ${currentQuestionIndex + 1}: ${dimension.label}`;
    if (questionText) {
        const qText = isExpandedMode && dimension.expanded_question ? dimension.expanded_question : dimension.question;
        questionText.innerHTML = `
            ${qText}
            <div class="instruction-text">Select the statement you most agree with:</div>
        `;
    }

    // Render Options as clickable selection cards
    if (optionsContainer) {
        optionsContainer.innerHTML = '<div class="selection-container" id="selection-list"></div>';
        const list = document.getElementById('selection-list');

        dimension._shuffledOrder.forEach((originalIndex) => {
            const option = dimension.options[originalIndex];
            const isSelected = currentSelection === option.value;

            const card = document.createElement('div');
            card.className = `option-card${isSelected ? ' selected' : ''}`;
            card.dataset.value = option.value;
            card.onclick = () => selectOption(dimension.id, option.value);

            card.innerHTML = `
                <div class="option-content">
                    <div class="option-text">${isExpandedMode && option.expanded_label ? option.expanded_label : option.label}</div>
                </div>
                ${isSelected ? '<div class="checkmark">✓</div>' : ''}
            `;
            list.appendChild(card);
        });
    }
}

function selectOption(dimensionId, value) {
    userAnswers[dimensionId] = value;
    renderQuestion();
}

let resultGroups;
let commitmentMatch;
let shareResult;

function calculateResult() {
    try {
        resultGroups = Scoring.rank(userAnswers, systems);
    } catch (error) {
        showLoadError(error);
        return;
    }
    commitmentMatch = resultGroups.flatMap(group => group.matches)
        .find(match => match.system === systems[userCommitment]);
    switchView('results');
    showCommitmentBtn.classList.toggle('hidden', !commitmentMatch);
    showNextBtn.classList.toggle('hidden', !resultGroups[1]);
    toggleResultView('closest');
    document.getElementById('result-title').focus({ preventScroll: true });
    views.results.scrollIntoView({ block: 'start' });

    const leaders = resultGroups[0].matches;
    prepareShare(leaders);

    // A future opt-in service can use this hook. It has no connection to the archive.
    if (window.countingPolicy?.submissionsEnabled === true && typeof window.offerJointSubmission === 'function') {
        const ids = leaders.map(({system}) => getSystemSlug(system.name));
        Promise.resolve().then(() => window.offerJointSubmission(ids))
            .catch(() => console.warn('Submissions unavailable.'));
    }
}

function steps(n) {
    return `${n} step${n === 1 ? '' : 's'}`;
}

function toggleResultView(view) {
    const [closest, next] = resultGroups;
    const { matches } = {
        closest, next, furthest: resultGroups.at(-1),
        commitment: { matches: [commitmentMatch] }
    }[view];
    const first = matches[0];
    const tied = matches.length > 1;
    for (const button of resultToggleContainer.querySelectorAll('button')) {
        button.setAttribute('aria-pressed', button.dataset.view === view);
    }
    const label = { closest: 'closest', next: 'next closest', furthest: 'furthest' }[view];
    document.getElementById('result-title').textContent = view === 'commitment'
        ? 'Your commitment'
        : tied ? `${matches.length} systems tied for ${label}` : `Your ${label} match`;
    document.getElementById('result-score').textContent = `${Math.round(first.percentage)}% similarity`;
    document.getElementById('result-distance').textContent = `Distance ${first.distance} of ${first.maximum}`;

    let note = '';
    if (view === 'closest' && next) {
        const gap = next.distance - closest.distance;
        const count = next.matches.length;
        const subject = count === 1 ? 'match is' : `${count} matches are`;
        note = `The next ${subject} ${steps(gap)} further away (${100 * gap / first.maximum} percentage points).`;
    } else if (view === 'commitment' && first.distance === closest.distance) {
        note = closest.matches.length === 1 ? 'This is your closest match.'
            : `This is one of your ${closest.matches.length} equally close matches.`;
    } else if (first.distance > closest.distance) {
        note = `${steps(first.distance - closest.distance)} further away than your closest ${closest.matches.length === 1 ? 'match' : 'matches'}.`;
    }
    document.getElementById('result-gap').textContent = note;

    const choices = document.getElementById('result-choices');
    choices.replaceChildren();
    document.getElementById('result-selector').hidden = !tied;
    if (tied) {
        matches.forEach((match, index) => {
            const button = document.createElement('button');
            button.textContent = match.system.name;
            button.setAttribute('aria-controls', 'result-detail');
            button.setAttribute('aria-pressed', index === 0);
            button.addEventListener('click', () => {
                for (const choice of choices.children) choice.setAttribute('aria-pressed', choice === button);
                showBreakdown(match);
            });
            choices.append(button);
        });
    }
    showBreakdown(first);
}

function showBreakdown(data) {
    const { system, differences } = data;
    document.getElementById('result-name').textContent = system.name;
    document.getElementById('result-description').textContent = system.description;
    document.getElementById('result-wiki').href = system.wiki;
    document.querySelector('#result-source em').textContent = system.primary_source;
    const counts = [0, 0, 0];
    for (const {distance} of differences) counts[distance]++;
    document.getElementById('result-alignment').textContent =
        `${counts[0]} exact · ${counts[1]} adjacent · ${counts[2]} opposite`;

    const styles = [
        { row: 'match-most', badge: 'success', label: 'Exact' },
        { row: 'match-neutral', badge: 'neutral', label: 'Adjacent' },
        { row: 'match-least', badge: 'danger', label: 'Opposite' }
    ];
    const list = document.getElementById('result-breakdown');
    list.replaceChildren();
    for (const {id, distance} of differences) {
        const dimension = dimensions.find(d => d.id === id);
        const value = system.profile[id];
        const option = dimension.options.find(o => o.value === value);
        const style = styles[distance];
        const li = document.createElement('li');
        li.className = style.row;
        li.innerHTML = `
            <div class="dim-name">${dimension.label}</div>
            <div class="comparison-container">
                <div class="system-stance">
                    <span class="label">System View</span>
                    <div class="value">
                        ${value}
                        <span class="match-badge ${style.badge}">${style.label}</span>
                    </div>
                    <div class="description">"${option.label}"</div>
                </div>
                <div class="user-alignment">
                    ${distance === 0 ? 'You also chose' : 'You chose'} <strong>${userAnswers[id]}</strong>
                </div>
            </div>
        `;
        list.append(li);
    }
}

// Social Sharing Functionality
const shareTwitterBtn = document.getElementById('share-twitter');
const shareBlueSkyBtn = document.getElementById('share-bluesky');
const shareFacebookBtn = document.getElementById('share-facebook');
const shareThreadsBtn = document.getElementById('share-threads');
const shareLinkedInBtn = document.getElementById('share-linkedin');
const shareRedditBtn = document.getElementById('share-reddit');
const shareDownloadBtn = document.getElementById('share-download');
const shareCopyBtn = document.getElementById('share-copy');

function getShareUrl() {
    // Get the base URL (without query parameters)
    const baseUrl = window.location.origin + window.location.pathname.replace('quiz.html', '');
    return baseUrl;
}

function prepareShare(leaders) {
    const names = leaders.map(({system}) => system.name);
    const percentage = Math.round(leaders[0].percentage);
    const title = names.length <= 2 ? names.join(' and ') : `${names.length} systems tied for closest`;
    const description = names.length === 1 ? leaders[0].system.description
        : 'These systems are equally close to my answers across eight dimensions.';
    document.getElementById('share-title').textContent = names.length === 1
        ? 'Share your closest match' : 'Share your closest matches';
    document.getElementById('banner-system-name').textContent = title;
    document.getElementById('banner-match-score').textContent = `${percentage}% similarity`;
    document.getElementById('banner-description').textContent = description;
    shareResult = {
        text: `My closest ${names.length === 1 ? 'match' : 'matches'} on the Metaphysics Quiz: ${title} (${percentage}% similarity). What's yours?`,
        filename: names.length === 1 ? getSystemSlug(names[0]) : `${names.length}-closest-matches`
    };
}

function getShareText() {
    return shareResult.text;
}

function shareOnTwitter() {
    const text = getShareText();
    const url = getShareUrl();
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
    window.open(twitterUrl, '_blank', 'width=550,height=420');
}

function shareOnBlueSky() {
    const text = getShareText();
    const url = getShareUrl();
    const bskyUrl = `https://bsky.app/intent/compose?text=${encodeURIComponent(text + ' ' + url)}`;
    window.open(bskyUrl, '_blank', 'width=550,height=420');
}

async function shareOnFacebook() {
    const text = getShareText();
    const url = getShareUrl();

    // Copy text to clipboard
    try {
        await navigator.clipboard.writeText(text);

        // Show feedback on button
        if (shareFacebookBtn) {
            const originalHtml = shareFacebookBtn.innerHTML;
            shareFacebookBtn.classList.add('copied');
            // Keep icon but change text
            const iconSvg = shareFacebookBtn.querySelector('svg').outerHTML;
            shareFacebookBtn.innerHTML = `${iconSvg}<span>Text Copied!</span>`;

            setTimeout(() => {
                shareFacebookBtn.classList.remove('copied');
                shareFacebookBtn.innerHTML = originalHtml;
            }, 2000);
        }
    } catch (err) {
        console.error('Failed to copy text:', err);
    }

    const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
    window.open(facebookUrl, '_blank', 'width=550,height=420');
}

function shareOnThreads() {
    const text = getShareText();
    const url = getShareUrl();
    const threadsUrl = `https://www.threads.net/intent/post?text=${encodeURIComponent(text + ' ' + url)}`;
    window.open(threadsUrl, '_blank', 'width=550,height=420');
}

function shareOnLinkedIn() {
    const text = getShareText();
    const url = getShareUrl();
    // Use the feed share URL which allows pre-filling text
    const linkedInUrl = `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(text + ' ' + url)}`;
    window.open(linkedInUrl, '_blank', 'width=550,height=420');
}

function shareOnReddit() {
    const text = getShareText();
    const url = getShareUrl();
    const redditUrl = `https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(text)}`;
    window.open(redditUrl, '_blank', 'width=550,height=420');
}

function downloadResultImage() {
    const banner = document.getElementById('share-banner');
    if (!banner) return;

    // Show loading state on button
    const originalContent = shareDownloadBtn.innerHTML;
    shareDownloadBtn.innerHTML = '<span>Generating...</span>';
    shareDownloadBtn.disabled = true;

    // We need to temporarily make it visible (but still off-screen) for some browsers to render correctly
    // Since it's fixed at left: -9999px, it is "visible" in the DOM but not to the user.
    // html2canvas handles this well usually.

    html2canvas(banner, {
        scale: 1, // Banner is already large (1200x630)
        useCORS: true,
        backgroundColor: null // Transparent background if needed, but we set a gradient
    }).then(canvas => {
        // Create download link
        const link = document.createElement('a');
        link.download = `my-metaphysics-${shareResult.filename}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();

        // Restore button
        shareDownloadBtn.innerHTML = originalContent;
        shareDownloadBtn.disabled = false;
    }).catch(err => {
        console.error('Error generating image:', err);
        shareDownloadBtn.innerHTML = '<span>Error</span>';
        setTimeout(() => {
            shareDownloadBtn.innerHTML = originalContent;
            shareDownloadBtn.disabled = false;
        }, 2000);
    });
}

async function copyShareLink() {
    const text = getShareText();
    const url = getShareUrl();
    const fullText = `${text}\n${url}`;

    try {
        await navigator.clipboard.writeText(fullText);
        // Show feedback
        if (shareCopyBtn) {
            const originalText = shareCopyBtn.querySelector('span').textContent;
            shareCopyBtn.classList.add('copied');
            shareCopyBtn.querySelector('span').textContent = 'Copied!';
            setTimeout(() => {
                shareCopyBtn.classList.remove('copied');
                shareCopyBtn.querySelector('span').textContent = originalText;
            }, 2000);
        }
    } catch (err) {
        console.error('Failed to copy:', err);
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = fullText;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
    }
}

// Add event listeners for share buttons
if (shareTwitterBtn) shareTwitterBtn.addEventListener('click', shareOnTwitter);
if (shareBlueSkyBtn) shareBlueSkyBtn.addEventListener('click', shareOnBlueSky);
if (shareFacebookBtn) shareFacebookBtn.addEventListener('click', shareOnFacebook);
if (shareThreadsBtn) shareThreadsBtn.addEventListener('click', shareOnThreads);
if (shareLinkedInBtn) shareLinkedInBtn.addEventListener('click', shareOnLinkedIn);
if (shareRedditBtn) shareRedditBtn.addEventListener('click', shareOnReddit);
if (shareDownloadBtn) shareDownloadBtn.addEventListener('click', downloadResultImage);
if (shareCopyBtn) shareCopyBtn.addEventListener('click', copyShareLink);