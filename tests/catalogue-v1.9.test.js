const test = require('node:test');
const assert = require('node:assert/strict');
const {catalogue, publicCatalogue} = require('../scripts/catalogue-v1.9');
const original = require('../data/systems.json');
const Catalogue = require('../js/catalogue');
const Scoring = require('../js/distance-calc');

test('catalogue changes exactly five placements on copies, preserving 40 distinct profiles', () => {
    const before = structuredClone(original);
    const systems = catalogue();
    const changes = [];
    for (const [i, system] of systems.entries()) {
        const old = before[i];
        assert.deepEqual({...system, profile: old.profile}, old);
        for (const [axis, value] of Object.entries(system.profile)) {
            if (value !== old.profile[axis]) changes.push([Catalogue.id(system.name),axis,value]);
        }
        assert.deepEqual(Scoring.rank(system.profile, systems)[0].matches.map(m => m.system.name), [system.name]);
    }
    assert.deepEqual(original, before);
    assert.equal(systems.find(s => s.name === 'Huayan').profile.topology, 'Emanationism');
    assert.deepEqual(changes.sort(), [
        ['absolute-idealism','dynamics','Rhythmic'],
        ['deism','dynamics','Rhythmic'],
        ['evolutionary-theism','character','Personal'],
        ['kashmir-shaivism','axiology','Benevolent'],
        ['new-materialism','divinity','Naturalist'],
    ]);
});

test('stale edits, duplicate selections and the Epicureanism collision are rejected', () => {
    const edit = {id:'deism', axis:'dynamics', from:'Eternal', to:'Rhythmic'};
    assert.throws(() => catalogue([{...edit, from:'Flowing'}]), /Baseline mismatch/);
    assert.throws(() => catalogue([edit, edit]), /Duplicate placement/);
    assert.throws(() => catalogue([{id:'epicureanism',axis:'divinity',from:'Immanent',to:'Naturalist'}]),
        /Identical profiles for Epicureanism and Scientific Materialism/);
});

test('the v1.9 map preserves nearest neighbors', () => {
    const files = publicCatalogue();
    const positions = JSON.parse(files['data/map-v1.9.json']).points;
    const systems = JSON.parse(files['data/systems-v1.9.json']);
    assert.deepEqual(systems, catalogue());
    const coords = s => positions[Catalogue.id(s.name)];
    for (const s of systems) {
        const [x,y] = coords(s);
        const distance = t => Math.hypot(x - coords(t)[0], y - coords(t)[1]);
        const others = systems.filter(t => t !== s).sort((a,b) => distance(a) - distance(b));
        assert(Scoring.rank(s.profile, others)[0].matches.some(m => m.system === others[0]), s.name);
    }
});

test('all v1.9 profiles match the release digest and both catalogues validate their own leader sets', () => {
    const {createHash} = require('node:crypto');
    const dims = require('../data/dimensions.json');
    const {enumerate,allocation} = require('../scripts/community');
    const systems = catalogue(), groups = enumerate(systems);
    const hash = createHash('sha256');
    const bytes = Buffer.alloc(systems.length);
    const observed = new Map();
    let tied = 0, largest = 0;
    for (let i=0; i<65536; i++) {
        const answers = {};
        dims.forEach(({id,options},j) => { answers[id] = options[(i >> (2*(7-j))) & 3].value; });
        systems.forEach((s,j) => { bytes[j] = Scoring.compare(answers,s.profile).distance; });
        hash.update(bytes);
        const distance = Math.min(...bytes);
        const leaders = systems.filter((s,j)=>bytes[j]===distance).map(s=>Catalogue.id(s.name)).sort();
        if (leaders.length > 1) tied++;
        largest = Math.max(largest,leaders.length);
        const key = leaders.join(',');
        if (!observed.has(key)) observed.set(key, new Map());
        const frequencies = observed.get(key);
        frequencies.set(distance, (frequencies.get(distance) || 0)+1);
    }
    assert.equal(hash.digest('hex'),'93a54503d7abb05ed7bc6a1c9f80417837e7a54f56565628f84054f2562fde54');
    assert.deepEqual([tied, largest, groups.size], [29589,14,3218]);
    assert.deepEqual(new Map([...groups].map(([k,g])=>[k,g.frequencies])),observed);
    assert.throws(()=>allocation(['deism','subjective-idealism'],groups));
    for (const {leaders} of groups.values()) assert.ok(Number.isSafeInteger(allocation(leaders,groups).share));
});
