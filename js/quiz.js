const views = {
    commitment: document.getElementById('commitment-view'),
    quiz: document.getElementById('quiz-view'),
    results: document.getElementById('results-view'),
};
const commitment = document.getElementById('commitment-select');
const skip = document.getElementById('skip-commitment-btn');
const confirmChoice = document.getElementById('confirm-commitment-btn');
const next = document.getElementById('next-btn');
const question = document.getElementById('question-text');
const options = document.getElementById('options-container');
const helpToggle = document.getElementById('help-toggle');
const questionHelp = document.getElementById('question-help');
const progress = document.getElementById('progress-bar');
const resultToggleContainer = document.getElementById('result-toggle-container');
const participation = typeof setupParticipation === 'function' ? setupParticipation() : null;
const resultCommunity = typeof setupResultCommunity === 'function' ? setupResultCommunity() : null;
const userAnswers = {};
let commitmentName;
let expanded = false;
let index = 0;
let order;

// One independent permutation per dimension for the lifetime of this attempt.
function shuffled(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

initDataLoader(() => {
    for (const {name} of Catalogue.alphabetical(systems)) commitment.add(new Option(name, Catalogue.id(name)));
    order = dimensions.map((dim) => shuffled(dim.options));
    progress.replaceChildren(...dimensions.map(() => document.createElement('span')));
    switchView('commitment');
});

function switchView(view) {
    for (const [name, element] of Object.entries(views)) element.hidden = name !== view;
}

commitment.addEventListener('change', () => {
    skip.hidden = commitment.value !== '';
    confirmChoice.hidden = !skip.hidden;
});
function start() {
    commitmentName = Catalogue.resolve(commitment.value);
    switchView('quiz');
    showQuestion();
}
skip.onclick = start;
confirmChoice.onclick = start;

for (const button of document.querySelectorAll('[data-mode]')) {
    button.addEventListener('click', () => {
        expanded = button.dataset.mode === 'expanded';
        for (const mode of document.querySelectorAll('[data-mode]')) {
            mode.setAttribute('aria-pressed', mode.dataset.mode === button.dataset.mode);
        }
        if (!views.quiz.hidden) updateWording();
    });
}

function updateWording() {
    views.quiz.classList.toggle('expanded', expanded);
    const dim = dimensions[index];
    question.textContent = expanded ? dim.expanded_question : dim.question;
    options.querySelectorAll('label span').forEach((span, i) => {
        const option = order[index][i];
        span.textContent = expanded ? option.expanded_label : option.label;
    });
    revealChange(question);
}

function disclosure(button, panel) {
    button.setAttribute('aria-controls', panel.id);
    button.setAttribute('aria-expanded', 'false');
    button.onclick = () => {
        panel.hidden = !panel.hidden;
        button.setAttribute('aria-expanded', String(!panel.hidden));
        if (!panel.hidden) revealChange(panel);
    };
}

function withExample(label, option, slot) {
    const card = document.createElement('div');
    card.className = 'option-card answer';
    const example = document.createElement('p');
    example.id = 'example-' + slot;
    example.hidden = true;
    example.textContent = option.example;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Example';
    button.setAttribute('aria-label', 'Example for “' + option.label + '”');
    disclosure(button, example);
    card.append(label, button, example);
    return card;
}

function showQuestion() {
    const dim = dimensions[index];
    const dimensionLabel = document.getElementById('dimension-label');
    dimensionLabel.textContent = `${index + 1} of ${dimensions.length} · ${dim.label}`;
    dimensionLabel.insertAdjacentHTML('afterbegin', dimensionIcon(dim.id));
    Array.from(progress.children).forEach((el, i) => el.classList.toggle('done', i <= index));
    options.replaceChildren();
    if (helpToggle) {
        questionHelp.hidden = true;
        questionHelp.textContent = dim.help;
        disclosure(helpToggle, questionHelp);
    }
    for (const [slot, option] of order[index].entries()) {
        const label = document.createElement('label');
        if (!secondEdition) label.className = 'option-card';
        label.dataset.value = option.value;
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = dim.id;
        input.value = option.value;
        input.checked = userAnswers[dim.id] === option.value;
        label.append(input, document.createElement('span'));
        options.append(secondEdition ? withExample(label, option, slot) : label);
    }
    updateWording();
    next.disabled = !Object.hasOwn(userAnswers, dim.id);
    participation?.lastQuestion(index === dimensions.length - 1);
    next.textContent = index === dimensions.length - 1 ? 'See results' : 'Next';
    question.focus({ preventScroll: true });
    window.scrollTo(0, 0);
}

options.addEventListener('change', (event) => {
    userAnswers[dimensions[index].id] = event.target.value;
    next.disabled = false;
});
document.getElementById('back-btn').onclick = () => {
    if (index > 0) {
        index--;
        showQuestion();
    } else {
        switchView('commitment');
        document.getElementById('setup-title').focus();
        window.scrollTo(0, 0);
    }
};
next.onclick = () => {
    if (index === dimensions.length - 1) calculateResult();
    else {
        index++;
        showQuestion();
    }
};
for (const button of resultToggleContainer.querySelectorAll('button')) {
    button.onclick = () => toggleResultView(button.dataset.view);
}
let resultGroups;
let commitmentMatch;

function calculateResult() {
    try {
        resultGroups = secondEdition ? QuizScoring.rank(userAnswers) : Scoring.rank(userAnswers, systems);
    } catch (error) {
        showLoadError(error);
        return;
    }
    commitmentMatch = resultGroups
        .flatMap((group) => group.matches)
        .find((match) => match.system.name === commitmentName);
    const contribution = participation?.finish(secondEdition
        ? {answers: {...userAnswers}}
        : {leaders: resultGroups[0].matches.map(m => Catalogue.id(m.system.name))});
    contribution?.then(accepted => { if (accepted) resultCommunity?.load(); });
    switchView('results');
    document.getElementById('show-commitment-btn').hidden = !commitmentMatch;
    document.getElementById('show-next-btn').hidden = !resultGroups[1];
    toggleResultView('closest');
    document.getElementById('result-title').focus({ preventScroll: true });
    window.scrollTo(0, 0);
}

function steps(n) {
    const units = secondEdition ? QuizScoring.unitsPerStep : 1;
    const value = secondEdition ? formatSteps(n, units) : n;
    if (n < units) return value + ' of a step';
    return `${value} step${n === units ? '' : 's'}`;
}

function toggleResultView(view) {
    const [closest, next] = resultGroups;
    const { matches } = {
        closest,
        next,
        furthest: resultGroups.at(-1),
        commitment: { matches: [commitmentMatch] },
    }[view];
    const first = matches[0];
    const tied = matches.length > 1;
    for (const button of resultToggleContainer.querySelectorAll('button')) {
        button.setAttribute('aria-pressed', button.dataset.view === view);
    }
    const label = { closest: 'closest', next: 'next closest', furthest: 'furthest' }[view];
    document.getElementById('result-title').textContent =
        view === 'commitment'
            ? 'Your commitment'
            : tied
              ? `${matches.length} systems tied for ${label}`
              : `Your ${label} match`;
    document.getElementById('result-score').textContent = `${Math.round(first.percentage)}% similarity`;
    document.getElementById('result-distance').textContent = secondEdition
        ? `Distance ${formatSteps(first.distance, QuizScoring.unitsPerStep)} of ${first.maximum / QuizScoring.unitsPerStep}`
        : `Distance ${first.distance} of ${first.maximum}`;

    let note = '';
    if (view === 'closest' && next) {
        const gap = next.distance - closest.distance;
        const count = next.matches.length;
        const subject = count === 1 ? 'match is' : `${count} matches are`;
        const points = Number(((100 * gap) / first.maximum).toFixed(2));
        note = `The next ${subject} ${steps(gap)} further away (${points} percentage points).`;
    } else if (view === 'commitment' && first.distance === closest.distance) {
        note =
            closest.matches.length === 1
                ? 'This is your closest match.'
                : `This is one of your ${closest.matches.length} equally close matches.`;
    } else if (first.distance > closest.distance) {
        note = `${steps(first.distance - closest.distance)} further away than your closest ${closest.matches.length === 1 ? 'match' : 'matches'}.`;
    }
    document.getElementById('result-gap').textContent = note;
    revealChange(document.getElementById('result-score').parentElement);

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
                showBreakdown(match, view, matches);
            });
            choices.append(button);
        });
    }
    showBreakdown(first, view, matches);
}

function showComparison(system, matches) {
    const others = matches.map(m => m.system).filter(other => other !== system);
    const partner = document.getElementById('result-partner');
    const label = document.getElementById('partner-label');
    label.querySelector('span').textContent = 'Compare ' + system.name + ' with';
    const summary = document.getElementById('result-differences');
    const link = document.getElementById('result-compare');
    label.hidden = others.length < 2;
    partner.replaceChildren(...others.map(other => new Option(other.name, Catalogue.id(other.name))));
    function update() {
        const other = others[partner.selectedIndex];
        const labels = dimensions.filter(dim => system.profile[dim.id] !== other.profile[dim.id])
            .map(dim => dim.label);
        summary.textContent = labels.length
            ? 'These systems differ on ' + new Intl.ListFormat('en').format(labels) + '.'
            : 'These systems have identical profiles.';
        link.href = Catalogue.comparison(system.name, other.name, true);
        link.textContent = others.length === 1 ? 'Compare tied systems' : 'Compare this pair';
    }
    partner.onchange = update;
    update();
}

function showBreakdown(match, view, matches) {
    const { system, differences } = match;
    document.getElementById('result-name').textContent = system.name;
    resultCommunity?.select(system.name);
    document.getElementById('result-description').textContent = system.description;
    document.getElementById('result-profile').href = Catalogue.profile(system.name);
    document.getElementById('result-map').href = Catalogue.mapLink(system.name);
    const compareSystem = document.getElementById('compare-system');
    compareSystem.hidden = matches.length > 1;
    compareSystem.href = Catalogue.comparison(system.name);
    const reference = document.getElementById('result-wiki');
    if (reference) {
        reference.href = system.wiki;
        reference.textContent = Catalogue.referenceLabel(system);
    }
    if (matches.length > 1) showComparison(system, matches);
    document.querySelector('#result-source em').textContent = system.primary_source;
    document.getElementById('result-alignment').innerHTML = alignmentSummary(differences);
    if (secondEdition) {
        const calculation = document.getElementById('result-calculation');
        const open = calculation.firstElementChild?.open;
        calculation.innerHTML = scoreExplanation(match);
        if (open) calculation.firstElementChild.open = true;
    }
    const list = document.getElementById('result-breakdown');
    list.replaceChildren();
    for (const { id, distance, cornerstone, weightedDistance } of differences) {
        const dim = dimensions.find((d) => d.id === id);
        const position = system.profile[id];
        const option = dim.options.find((o) => o.value === position);
        const statement = option.label;
        const li = document.createElement('li');
        li.dataset.distance = distance;
        let explanation = `<p>${statement}</p><p>You chose <strong>${userAnswers[id]}</strong>.</p>`;
        if (secondEdition) {
            const answer = dim.options.find(o => o.value === userAnswers[id]).label;
            explanation = distance === 0
                ? `<p><strong>Shared answer</strong> · ${statement}</p>`
                : `<p><strong>You</strong> · ${answer}</p><p><strong>${system.name}</strong> · ${statement}</p>`;
            explanation += `<p class="reason">${system.reasons[id]}</p>
                <p class="small">${cornerstone ? 'Cornerstone · ' : ''}Distance ${formatSteps(weightedDistance, QuizScoring.unitsPerStep)}</p>`;
        }
        li.innerHTML = `<details><summary><span class="axis-name">${dimensionIcon(id)}${dim.label}${cornerstoneMark(system, id)}</span><strong>${positionName(option)}</strong>
          ${positionRelation(id, userAnswers[id], position)}</summary>
          ${explanation}
          <p><a class="small" href="contribute.html?system=${Catalogue.id(system.name)}&amp;dimension=${id}#classification"
            target="_blank" rel="noopener noreferrer">Suggest a correction to ${system.name}’s classification</a></p></details>`;
        list.append(li);
    }
    updateSharing(resultGroups, view, match);
    revealChange(document.getElementById('result-detail'));
}
