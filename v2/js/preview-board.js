// Loaded only by the loopback preview.
(() => {
    const preview = document.querySelector('meta[name="example-board"]');
    const demo = preview && new URLSearchParams(location.search).get('demo') === '1';
    if (preview) {
        const link = document.createElement('a');
        link.href = demo ? 'leaderboard.html' : 'leaderboard.html?demo=1';
        link.textContent = demo ? 'Back to local results' : 'See an example';
        document.getElementById('preview-note').append(demo ? 'Sample data · ' : 'Local preview · ', link);
        document.getElementById('preview-note').hidden = false;
    }
    if (demo) document.getElementById('preview-note').dataset.example = preview.content;
})();
