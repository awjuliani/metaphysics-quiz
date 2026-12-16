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
        // A group shortcut follows its section. A page shortcut follows just its destination.
        const v2 = root.dataset.edition === 'v2';
        const groups = [
            {
                name: 'Systems',
                shortcut: 'group',
                pages: [
                    ['explore.html', v2 ? 'Browse catalog' : 'Browse systems'],
                    ['map.html', 'Systems map'],
                    ['compare.html', 'Compare systems'],
                ],
            },
            {
                name: 'How it works',
                shortcut: 'group',
                pages: [
                    ['improve.html', 'Overview'],
                    ['dimensions.html', 'Dimensions'],
                    ...(v2 ? [] : [['improve.html#scoring', 'Scoring']]),
                ],
            },
            {
                name: 'Research',
                shortcut: 'page',
                pages: [
                    ['llm_results.html', 'AI perspectives'],
                    ['leaderboard.html', document.querySelector('meta[name="community-api"]') ? 'Leaderboard' : 'Historical leaderboard'],
                ],
            },
            {
                name: 'Project',
                pages: [
                    ['contribute.html', 'Contribute'],
                    ['https://github.com/awjuliani/metaphysics-quiz', 'GitHub', 'external'],
                ],
            },
        ];
        if (v2) {
            const archive = groups.find(g => g.name === 'Research');
            archive.name = 'First edition';
            archive.pages = [
                ['../llm_results.html', 'AI perspectives · v1'],
                ['../leaderboard.html', 'Leaderboard · v1'],
                ['../index.html', 'Original quiz site'],
            ];
        }
        const page = location.pathname.split('/').pop();
        const shortcuts = groups
            .filter(group => group.shortcut)
            .map(({ name, pages, shortcut }) => {
                const [path, label] = pages[0];
                const group = shortcut === 'group';
                const active = group ? pages.some(([href]) => href === page) : page === path;
                const current = active ? ` aria-current="${group ? 'location' : 'page'}"` : '';
                return `<a class="wide" href="${path}"${current}>${group ? name : label}</a>`;
            })
            .join('');
        function link([path, label, className]) {
            return `<a href="${path}"${className ? ` class="${className}"` : ''}>${label}</a>`;
        }
        const quiz = link(['quiz.html', 'Take the quiz', 'forward']);
        const directory = groups
            .map(({ name, pages }) => `
                <div role="group" aria-label="${name}">
                    <p class="eyebrow" aria-hidden="true">${name}</p>
                    ${pages.map(link).join('')}
                </div>`)
            .join('');
        const header = document.querySelector('header');
        header.innerHTML = `<a class="skip" href="#main">Skip to content</a>
  <a href="index.html" class="brand"><img src="orbit.svg" alt="" width="26" height="26">What’s Your Metaphysics?</a>
  ${shortcuts}
  <button id="theme-toggle" class="icon" aria-label="Dark mode">
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path class="moon" d="M20.9 13A9 9 0 1 1 11 3.1a7.1 7.1 0 0 0 9.9 9.9Z"/><g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></g></svg>
  </button>
  <button id="menu" class="icon" aria-label="Site menu" aria-expanded="false" aria-controls="menu-links">
    <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 6h18"/><path d="M3 12h18"/><path d="M3 18h18"/>
    </svg>
  </button>
  <nav id="menu-links" aria-label="Main" hidden>${quiz}${directory}</nav>`;
        document.querySelector('footer').innerHTML = `<nav aria-label="All pages">${directory}</nav>
    <div class="credits"><p>Developed by Arthur Juliani${v2 ? ' · Second edition preview' : ''}</p>${quiz}</div>`;
        const destinations = document.querySelectorAll('#menu-links a, footer a');
        function markDestination() {
            const fragment = page + location.hash;
            const exact = location.hash && [...destinations].some(a => a.getAttribute('href') === fragment);
            for (const a of destinations) {
                if (a.getAttribute('href') === (exact ? fragment : page)) {
                    a.setAttribute('aria-current', exact ? 'location' : 'page');
                } else a.removeAttribute('aria-current');
            }
        }
        markDestination();
        window.addEventListener('hashchange', markDestination);
        const menu = header.querySelector('#menu'),
            panel = header.querySelector('nav');
        function setOpen(open) {
            menu.setAttribute('aria-expanded', open);
            panel.hidden = !open;
            if (open) panel.scrollTop = 0;
        }
        menu.onclick = () => setOpen(panel.hidden);
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !panel.hidden) {
                setOpen(false);
                menu.focus();
            }
        });
        document.addEventListener('click', (e) => {
            if (!menu.contains(e.target) && (!panel.contains(e.target) || e.target.closest('a'))) setOpen(false);
        });
        header.addEventListener('focusout', (e) => {
            if (e.relatedTarget && !header.contains(e.relatedTarget)) setOpen(false);
        });
        if (!document.body.matches('.quiz, .index')) setupBackToTop();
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

    function setupBackToTop() {
        // A sticky anchor before the footer lets the control stop above the footer links.
        const anchor = document.createElement('div');
        anchor.className = 'back-to-top';
        anchor.innerHTML = `<button class="icon" aria-label="Back to top" title="Back to top" hidden>
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 10l7-7 7 7M12 3v18" stroke-linejoin="round"/>
            </svg>
        </button>`;
        document.querySelector('footer').before(anchor);
        const button = anchor.querySelector('button');
        function update() {
            button.hidden = window.scrollY < window.innerHeight;
        }
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        update();
        button.onclick = () => {
            document.querySelector('header .brand').focus({ preventScroll: true });
            window.scrollTo({
                top: 0,
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
            });
        };
    }
})();
