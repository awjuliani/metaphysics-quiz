// Reviewed expectations, independent of the publication manifest and generator.
// Recovery still needs the v1.7.0 roster.
const original = {models:8, runs:160, picks:155, quotes:155, families:7};
const previous = {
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
const revised = {
    models:19, runs:380, picks:376, quotes:376, families:7,
    histories: {
        'claude-opus':['4.5','4.6','4.7','4.8'],
        'deepseek-chat':['V3.1','V3.2','V4.1 Flash'],
        gpt:['5.1','5.2','5.4','5.5'],
        'grok-fast':['4.20','4.3','4.5','4.6','4.7'],
    },
    representatives: [
        ['claude-opus-4.8', 'Claude Opus 4.8'],
        ['deepseek-v4.1-flash-1214', 'DeepSeek V4.1 Flash'],
        ['gemini-3.1-pro-preview', 'Gemini 3.1 Pro Preview'],
        ['gpt-5.5', 'GPT-5.5'],
        ['grok-4.7', 'Grok 4.7'],
        ['mistral-large-2512', 'Mistral Large 2512'],
        ['qwen3.7-max', 'Qwen3.7 Max'],
    ],
};
function forVersion(version) {
    return version === require('../release.json').previous.version ? previous : revised;
}

module.exports = {original, revised, forVersion};
