// Structural checks only. No output from reviewers is executed or applied to the site.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {dimensions, systems: catalogue, reviewers} = require('./input');
const editorial = ['name', 'description', 'primary_source'];
const text = s => typeof s === 'string' && s.trim().length > 0 && !s.trim().startsWith('<');
const same = (a, b) => assert.deepEqual([...a].sort(), [...b].sort());

function check(result) {
    const {catalogueVersion, systems, reviewer, model, date, research, limitations} = result;
    assert.equal(catalogueVersion, 'v1.8.0', 'Wrong catalogue version');
    assert(reviewers.includes(reviewer), 'Expected codex, claude or gemini');
    assert(text(model) && text(date) && typeof limitations === 'string', 'Missing review metadata');
    assert(['full', 'limited', 'none'].includes(research), 'Invalid research access');
    same(systems.map(s => s.id), catalogue.map(s => s.id));
    let unchecked = 0;
    for (const s of systems) {
        assert(text(s.reading), s.id + ' needs a reading');
        assert(s.sources && typeof s.sources === 'object' && !Array.isArray(s.sources), s.id + ' needs sources');
        for (const [key, ref] of Object.entries(s.sources)) {
            assert(text(ref.work) && (ref.locator === null || text(ref.locator)) &&
                (ref.url === null || /^https?:\/\//.test(ref.url)) &&
                (ref.access === 'lead' || (ref.access === 'checked' && research !== 'none' && text(ref.locator))),
                s.id + ' invalid source ' + key);
        }
        same(Object.keys(s.dimensions), dimensions.map(d => d.id));
        same(Object.keys(s.editorial), editorial);
        function reason(key, row) {
            assert(text(row.why) && Array.isArray(row.refs) &&
                row.refs.every(k => text(k) && Object.hasOwn(s.sources, k)), s.id + ' reason or refs for ' + key);
            if (!row.refs.some(k => s.sources[k].access === 'checked')) unchecked++;
        }
        for (const {id: key, options} of dimensions) {
            const row = s.dimensions[key];
            const {status, pick, alternative} = row;
            const valid = value => options.some(o => o.value === value);
            const ok = ['gap', 'unknown'].includes(status) ? pick === null && alternative === null
                : ['fit', 'partial', 'disputed'].includes(status) && valid(pick) && pick !== alternative &&
                    (valid(alternative) || (status !== 'disputed' && alternative === null));
            assert(ok, s.id + ' invalid ' + key + ' decision');
            reason(key, row);
        }
        for (const key of editorial) {
            const row = s.editorial[key];
            assert(row.action === 'revise' ? text(row.replacement)
                : ['keep', 'uncertain'].includes(row.action) && row.replacement === null, s.id + ' invalid ' + key);
            reason(key, row);
        }
    }
    return {reviewer, unchecked};
}

if (require.main === module) {
    const seen = new Set();
    const args = process.argv.slice(2);
    const complete = args[0] === '--complete';
    if (complete) args.shift();
    assert(args.length, 'Pass one or more review JSON files');
    for (const file of args) {
        try {
            const {reviewer, unchecked} = check(JSON.parse(fs.readFileSync(file, 'utf8')));
            assert.equal(path.basename(file), reviewer + '.json', 'Filename must match reviewer');
            assert(!seen.has(reviewer), 'Duplicate ' + reviewer);
            seen.add(reviewer);
            console.log(reviewer, '40 systems, 440 judgments,', unchecked, 'without a checked reference');
        } catch (error) {
            console.error(file, error.message);
            process.exitCode = 1;
        }
    }
    if (complete) same(seen, reviewers);
}
module.exports = check;
