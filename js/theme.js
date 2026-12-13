// Initialize before the first paint, even when storage is blocked.
(() => {
    const root = document.documentElement;
    let mode;
    try {
        mode = localStorage.getItem('theme');
    } catch {
        /* Follow system preference. */
    }
    const dark = mode === 'dark' || (mode !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
    root.classList.toggle('dark-mode', dark);
    document.addEventListener('DOMContentLoaded', () => {
        // Some touch browsers defer :active until release. Leave scrolling and clicks native.
        function showTouch(event) {
            if (event.pointerType !== 'touch' || !event.isPrimary) return;
            const action = event.target.closest(
                '.primary-btn, .outline, .action-link, .switch button, #result-choices button'
            );
            if (!action || action.disabled) return;
            action.classList.toggle('touch-pressed', event.type === 'pointerdown');
        }
        for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'lostpointercapture']) {
            document.addEventListener(type, showTouch, { passive: true });
        }

        // Give below-the-fold calls to action the same one-time entrance as the homepage.
        const actions = document.querySelectorAll('a.primary-btn');
        if (
            actions.length &&
            'IntersectionObserver' in window &&
            matchMedia('(prefers-reduced-motion: no-preference)').matches
        ) {
            const observer = new IntersectionObserver((entries) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;
                    entry.target.classList.add('arrive');
                    observer.unobserve(entry.target);
                }
            });
            actions.forEach((action) => observer.observe(action));
        }
        const links = [
            ['quiz.html', 'Take the quiz'],
            ['improve.html', 'How it works'],
            ['explore.html', 'Systems'],
            ['dimensions.html', 'Dimensions'],
            ['compare.html', 'Compare'],
            ['map.html', 'Systems map'],
            ['llm_results.html', 'AI results'],
            ['leaderboard.html', 'Historical leaderboard'],
            ['contribute.html', 'Contribute'],
        ];
        const nav = links
            .map(
                ([path, name]) =>
                    `<a href="${path}" ${location.pathname.endsWith('/' + path) ? 'aria-current="page"' : ''}>${name}</a>`
            )
            .join('');
        const header = document.querySelector('header');
        header.innerHTML = `<a class="skip" href="#main">Skip to content</a>
  <a href="index.html" class="brand"><img src="orbit.svg" alt="" width="26" height="26">What’s Your Metaphysics?</a>
  <a class="wide" href="explore.html">Systems</a><a class="wide" href="improve.html">How it works</a>
  <button id="theme-toggle" class="icon" aria-label="Dark mode">
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path class="moon" d="M20.9 13A9 9 0 1 1 11 3.1a7.1 7.1 0 0 0 9.9 9.9Z"/><g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></g></svg>
  </button>
  <button id="menu" class="icon" aria-label="Site menu" aria-expanded="false" aria-controls="menu-links">
    <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
  </button>
  <nav id="menu-links" aria-label="Main" hidden>${nav}</nav>`;
        document.querySelector('footer').innerHTML = `<nav aria-label="All pages">${nav}</nav>
    <p>Developed by Arthur Juliani · <a href="https://github.com/awjuliani/metaphysics-quiz">View source</a></p>`;
        const menu = header.querySelector('#menu'),
            panel = header.querySelector('nav');
        function setOpen(open) {
            menu.setAttribute('aria-expanded', open);
            panel.hidden = !open;
        }
        menu.onclick = () => setOpen(panel.hidden);
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !panel.hidden) {
                setOpen(false);
                menu.focus();
            }
        });
        document.addEventListener('click', (e) => {
            if (!menu.contains(e.target)) setOpen(false);
        });
        header.addEventListener('focusout', (e) => {
            if (e.relatedTarget && !header.contains(e.relatedTarget)) setOpen(false);
        });
        const theme = document.getElementById('theme-toggle');
        function apply(enabled) {
            theme.setAttribute('aria-pressed', enabled);
            for (const el of [root, document.body]) el.classList.toggle('dark-mode', enabled);
        }
        apply(dark);
        theme.onclick = () => {
            const enabled = !root.classList.contains('dark-mode');
            apply(enabled);
            document.dispatchEvent(new Event('themechange'));
            try {
                localStorage.setItem('theme', enabled ? 'dark' : 'light');
            } catch {
                /* Session only. */
            }
        };
    });
})();
