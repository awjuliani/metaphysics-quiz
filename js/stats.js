// The leaderboard is the only reader of the historical collection.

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
    // Only read after the historical collection has been frozen and verified.
    const asOf = window.countingPolicy?.historicalAsOf;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf) || !Number.isFinite(Date.parse(asOf)) ||
        new Date(asOf).toISOString().slice(0, 10) !== asOf) {
        return { status: 'unavailable' };
    }
    let timer;
    try {
        const timeout = new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error('Stats timed out')), 6000);
        });
        // A local cache miss is not evidence of an empty leaderboard.
        const read = openDatabase().then(db => db.collection('system_stats').get({ source: 'server' }));
        return { ...readCounts(await Promise.race([read, timeout]), catalogue), asOf };
    } catch {
        return { status: 'unavailable' };
    } finally {
        clearTimeout(timer);
    }
}
