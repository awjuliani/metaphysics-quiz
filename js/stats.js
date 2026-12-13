// Optional enhancement. No page needs the Firebase SDK to render local content.
let databasePromise;

function loadFirebaseScript(name) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = `https://www.gstatic.com/firebasejs/8.10.1/firebase-${name}.js`;
        script.onload = resolve;
        script.onerror = () => reject(new Error('Firebase is unavailable'));
        document.head.append(script);
    });
}

async function openDatabase() {
    if (!window.firebaseConfig?.apiKey || window.firebaseConfig.apiKey === 'YOUR_API_KEY_HERE') {
        throw new Error('Missing stats configuration');
    }
    if (!window.firebase) await loadFirebaseScript('app');
    if (!window.firebase.firestore) await loadFirebaseScript('firestore');
    window.firebase.initializeApp(window.firebaseConfig);
    return window.firebase.firestore();
}

function database() {
    return databasePromise ??= openDatabase();
}

// Only trusted catalogue labels reach the UI. Never derive a destination from a document.
function readCounts(snapshot, catalogue) {
    const known = new Map(catalogue.map(({name}) => [getSystemSlug(name), name]));
    const counts = Object.fromEntries(catalogue.map(({name}) => [name, 0]));
    const seen = new Set();
    let rejected = false;
    snapshot.forEach(doc => {
        const name = known.get(doc.id);
        if (!name || seen.has(doc.id)) {
            rejected = true;
            return;
        }
        const data = doc.data();
        if (data?.name !== name || !Number.isSafeInteger(data.count) || data.count < 0) {
            rejected = true;
            return;
        }
        seen.add(doc.id);
        counts[name] = data.count;
    });
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    if (!Number.isSafeInteger(total) || (rejected && total === 0)) {
        return { status: 'unavailable' };
    }
    return { status: total ? 'ready' : 'empty', counts, total };
}

async function getSystemStats(catalogue) {
    let timer;
    try {
        const timeout = new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error('Stats timed out')), 6000);
        });
        // A local cache miss is not evidence of an empty leaderboard.
        const read = database().then(db => db.collection('system_stats').get({ source: 'server' }));
        return readCounts(await Promise.race([read, timeout]), catalogue);
    } catch {
        return { status: 'unavailable' };
    } finally {
        clearTimeout(timer);
    }
}

function setPopularityControl(button, status) {
    button.disabled = status !== 'ready';
    button.title = {
        loading: 'Loading popularity data…',
        unavailable: 'Popularity data unavailable',
        empty: 'No recorded matches yet',
        ready: button.id === 'sort-popular' ? 'Sort by popularity' : 'Toggle popularity view'
    }[status];
    if (status !== 'ready') button.setAttribute('aria-label', button.title);
    else button.removeAttribute('aria-label');
}

// Retain v1's per-system, per-browser counting policy until the separate cutover.
async function recordMatch(systemName) {
    const storageKey = `metaphysics_recorded_${systemName}`;
    try {
        if (localStorage.getItem(storageKey)) return;
        const db = await database();
        const docRef = db.collection('system_stats').doc(getSystemSlug(systemName));
        await db.runTransaction(async transaction => {
            const doc = await transaction.get(docRef);
            if (!doc.exists) {
                transaction.set(docRef, {name: systemName, count: 1});
                return;
            }
            const {name, count} = doc.data();
            if (name !== systemName || !Number.isSafeInteger(count) || count < 0 ||
                count >= Number.MAX_SAFE_INTEGER) throw new Error('Invalid counter');
            transaction.update(docRef, {count: count + 1});
        });
        localStorage.setItem(storageKey, 'true');
    } catch {
        // A failed write or unavailable storage must never block the result.
        console.warn('Match could not be recorded.');
    }
}
