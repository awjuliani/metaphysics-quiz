// Reviewed expectations, independent of the publication manifest and generator.
// Keep the previous roster available for recovery if the next release adds models.
const original = {models:8, runs:160, picks:155, quotes:155, families:7};
const revised = {
    models:13, runs:260, picks:259, quotes:259, families:7,
    histories: {'claude-opus':['4.5','4.6','4.7','4.8'], gpt:['5.1','5.2','5.4','5.5']},
    representatives: [
        ['claude-opus-4.8', 'Claude Opus 4.8'],
        ['deepseek-chat-v3.1', 'DeepSeek Chat V3.1'],
        ['gemini-3.1-pro-preview', 'Gemini 3.1 Pro Preview'],
        ['gpt-5.5', 'GPT-5.5'],
        ['grok-4.20', 'Grok 4.20'],
        ['mistral-large-2512', 'Mistral Large 2512'],
        ['qwen3.7-max', 'Qwen3.7 Max'],
    ],
};
// The recovery target currently shares the same roster. Preserve this snapshot
// here when adding the first post-v1.6 study.
const previous = revised;
function forVersion(version) {
    return version === require('../release.json').previous.version ? previous : revised;
}

module.exports = {original, revised, forVersion};
