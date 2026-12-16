'use strict';

const fs = require('node:fs');
const path = require('node:path');
const dimensions = require('../data/v2/dimensions.json');
const systems = require('../data/v2/systems.json');
const explanations = require('../data/v2/explanations.json');
const scoring = require('../js/scoring-v2')(dimensions);

function validateNotes(notes) {
    scoring.validateCatalogue(systems);
    if (Object.keys(notes).length !== systems.length) throw new Error('Expected notes for every system');
    for (const {id, profile} of systems) {
        if (!notes[id] || Object.keys(notes[id]).length !== dimensions.length) {
            throw new Error('Incomplete notes for ' + id);
        }
        for (const [axis, value] of Object.entries(profile)) {
            const entry = notes[id][axis];
            if (entry?.value !== value || typeof entry.why !== 'string' || !entry.why.trim()) {
                throw new Error(`Missing or stale explanation for ${id} / ${axis} / ${value}`);
            }
        }
    }
}

function manuscript() {
    validateNotes(explanations);
    const lines = ["# What’s Your Metaphysics? · Second edition", '',
        'Editorial draft · 11 questions · 44 systems · 484 explanations', '',
        'Each profile presents one reading of a tradition. The suggested reading is a starting point. Individual explanations still need editorial and source review.', '',
        '[Quiz](#quiz) · [Index of systems](#systems)', '', '## Quiz', '',
        'Pick the answer closest to your view. **Both** means the two ideas go together. **Neither** means both miss the mark. If you are unsure, read the examples and choose the best fit.', ''];
    for (const [i, d] of dimensions.entries()) {
        lines.push(`### ${i + 1}. ${d.question}`, '', d.help, '',
            '| Answer | Statement | Optional example |', '|---|---|---|');
        for (const o of d.options) lines.push(`| ${o.short_label ?? o.value} | ${o.label} | ${o.example} |`);
        lines.push('');
    }
    const anchor = name => name.toLowerCase().replace(/[^\p{L}\p{N} -]/gu, '').replaceAll(' ', '-');
    lines.push('## Systems', '', systems.map(s => `[${s.name}](#${anchor(s.name)})`).join(' · '), '');
    for (const s of systems) {
        lines.push(`### ${s.name}`, '', s.description, '', `**Suggested reading** · ${s.primary_source}`, '',
            '| Dimension | Answer | Why this answer? |', '|---|---|---|');
        for (const {id, label, options} of dimensions) {
            const {value, why} = explanations[s.id][id];
            const position = options.find(o => o.value === value);
            lines.push(`| ${label} | ${position.profile_label} | ${why} |`);
        }
        lines.push('', '[Back to systems](#systems)', '');
    }
    return lines.join('\n');
}

if (require.main === module) {
    const output = path.resolve(__dirname, '../release-artifacts/v2/reader-draft.md');
    const text = manuscript();
    fs.mkdirSync(path.dirname(output), {recursive: true});
    fs.writeFileSync(output, text);
    console.log(output);
}

module.exports = {validateNotes, manuscript};
