const {test,expect,twoWay} = require('./browser');
const dimensions = require('../data/v2/dimensions.json');
const target = require('../data/v2/systems.json').find(s=>s.id==='spinozism');
const marker = 'metaphysics:leaderboard:community-v2-cornerstones';

async function answer(page) {
    await page.locator('#commitment-select').selectOption('deism');
    await page.locator('#confirm-commitment-btn').click();
    for (const d of dimensions) {
        await page.locator('[data-value="' + target.profile[d.id] + '"]').click();
        if (d !== dimensions.at(-1)) await page.locator('#next-btn').click();
    }
}

test('first shared completion reaches the local board and the first edition receipt stays intact', async ({page})=>{
    await page.goto('/v2/');
    await page.evaluate(()=>localStorage.setItem('metaphysics:leaderboard:v1.9-40','accepted'));
    const posts = [];
    page.on('request',r=>{if(r.method()==='POST')posts.push(r.postDataJSON())});
    await page.goto('/v2/quiz.html');
    await expect(page.locator('#participation input')).toBeChecked();
    await expect(page.locator('#contribution-note')).toContainText('eleven answers');
    await answer(page);
    await expect(page.locator('#participation-final input')).toBeChecked();
    await expect(page.locator('#commitment-sharing-final input')).not.toBeChecked();
    expect(posts).toHaveLength(0);
    await page.locator('#next-btn').click();
    await expect(page.locator('#contribution-status')).toContainText('was added');
    await expect(page.locator('#community-standing')).toContainText('Closest match for');
    expect(posts).toEqual([{series:'community-v2-cornerstones',answers:target.profile,receipt:expect.any(String)}]);
    expect(await page.evaluate(k=>localStorage.getItem(k),marker)).toBe('accepted');
    expect(await page.evaluate(()=>localStorage.getItem('metaphysics:leaderboard:v1.9-40'))).toBe('accepted');
    await expect(page.locator('#community-link')).toHaveAttribute('href','leaderboard.html#spinozism');
    await page.reload();
    await expect(page.locator('#participation-reminder')).toContainText('already contributed');
    await answer(page);
    await expect(page.locator('#participation-final')).toBeHidden();
    await expect(page.locator('#commitment-sharing-final')).toBeHidden();
    await page.locator('#next-btn').click();
    await page.goto('/v2/leaderboard.html#spinozism');
    await expect(page.locator('#spinozism[aria-current="location"]')).toBeInViewport();
    await expect(page.locator('#spinozism')).toContainText('1 match');
    await expect(page.locator('#identified-count')).toHaveText('0');
    await expect(page.locator('#spinozism td').last()).toContainText('—');
    await expect(page.locator('#findings')).toContainText('Awaiting more matches');
    expect(posts).toHaveLength(1);
});

test('sharing a commitment requires a separate choice for the selected system',async({page})=>{
    const posts=[];
    await page.route('**/v2/contributions',route=>{
        posts.push(route.request().postDataJSON());
        return route.fulfill({json:{status:'accepted'}});
    });
    await page.goto('/v2/quiz.html');
    const selected=page.locator('#commitment-select');
    const share=page.locator('#commitment-sharing input');
    const final=page.locator('#commitment-sharing-final input');
    await expect(share).toBeHidden();
    await selected.selectOption('spinozism');
    await expect(share).not.toBeChecked();
    await share.check();
    await selected.selectOption('deism');
    await expect(share).not.toBeChecked();
    await share.check();
    await page.locator('#participation input').uncheck();
    await expect(share).toBeHidden();
    await page.locator('#participation input').check();
    await expect(share).not.toBeChecked();
    await share.check();
    await answer(page);
    await expect(final).toBeChecked();
    await expect(page.locator('#commitment-sharing-final')).toContainText('Deism');
    await page.locator('#participation-final input').uncheck();
    await expect(final).toBeHidden();
    await page.locator('#participation-final input').check();
    await expect(final).not.toBeChecked();
    await final.check();
    expect(posts).toHaveLength(0);
    await page.locator('#next-btn').click();
    await expect(page.locator('#contribution-status')).toContainText('Human perspectives');
    expect(posts).toEqual([{series:'community-v2-cornerstones',answers:target.profile,receipt:expect.any(String),commitment:'deism'}]);
    expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain('deism');
    await expect(page.locator('#result-name')).toHaveText(target.name);
});

test('opting out on the final question persists without sending answers or requesting standings',async({page})=>{
    const calls=[];
    page.on('request',r=>{if(/\/v2\/(leaderboard|contributions|resolve)$/.test(r.url()))calls.push(r.url())});
    await page.goto('/v2/quiz.html');
    await answer(page);
    await page.locator('#participation-final input').uncheck();
    await page.locator('#next-btn').click();
    await expect(page.locator('#contribution-status')).toContainText('stays on this device');
    await expect(page.locator('#community-link')).toHaveAttribute('href','leaderboard.html');
    await page.reload();
    await expect(page.locator('#participation input')).not.toBeChecked();
    expect(await page.evaluate(k=>localStorage.getItem(k),marker)).toBeNull();
    expect(calls).toEqual([]);
});

test('four metrics sort on desktop and phone, with no effect on local counters',async({page})=>{
    await page.goto('/v2/leaderboard.html?demo=1');
    await expect(page.locator('h1')).toHaveText('Human perspectives');
    await expect(page.locator('footer a[href="leaderboard.html"]')).toHaveText('Human perspectives');
    await expect(page.locator('#count-label')).toHaveText('simulated results');
    await expect(page.locator('#identified-count')).toHaveText('140');
    await expect(page.locator('#findings h2')).toHaveCount(3);
    const first=page.locator('#community-table tbody tr').first();
    await expect(page.locator('#community-table tbody tr')).toHaveCount(44);
    for(const key of ['matched','overall','identification','rate']){
        await page.locator('[data-sort="'+key+'"]').click();
        await expect(first.locator('td').first()).toHaveText('1');
        await expect(page.locator('th[aria-sort="descending"] button')).toHaveAttribute('data-sort',key);
    }
    for(const width of [1280,768,390,320]){
        await page.setViewportSize({width,height:800});
        expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    }
    await page.locator('#sort-metric').selectOption('identification');
    await expect(first.locator('td').last()).toContainText('5.71%');
    await expect(first.locator('td').last()).toContainText('8 choices');
    await page.locator('#sort-metric').selectOption('overall');
    const sample = require('../leaderboard/preview').example();
    const highest = sample.rows.reduce((a,b)=>a.overallBits >= b.overallBits ? a : b);
    await expect(first).toHaveId(highest.id);
    await page.locator('#sort-direction').click();
    await expect(first).not.toHaveId(highest.id);
    await page.reload();
    await expect(page.locator('#sort-metric')).toHaveValue('overall');
    await expect(page.locator('th[aria-sort="ascending"] button')).toHaveAttribute('data-sort','overall');
    await first.locator('a').click();
    await expect(page).toHaveURL(/\/v2\/explore.html#/);
});

test('the new board never falls back to v1 and handles empty data and outages',async({page})=>{
    const second=require('../leaderboard/second');
    await page.route('**/v2/leaderboard',r=>r.fulfill({json:second.project(second.empty())}));
    await page.goto('/v2/leaderboard.html');
    await expect(page.locator('#empty-board')).toBeVisible();
    await page.route('**/v2/leaderboard',r=>r.fulfill({json:{series:'community-v1',total:980}}));
    await page.reload();
    await expect(page.locator('#loading')).toContainText('unavailable');
    await expect(page.locator('#total-count')).toBeEmpty();
});

test('first edition preserves its quiz, reports, data and links without posting',async({page})=>{
    const writes=[];
    page.on('request',r=>{if(r.method()==='POST')writes.push(r.url())});
    await page.goto('/v2/');
    await expect(page.locator('main a[href*="/v1/"]')).toHaveCount(0);
    await page.locator('footer').getByText('Quiz archive (v1)',{exact:true}).click();
    await expect(page).toHaveURL(/\/v1\/$/);
    for(const path of ['','quiz','improve','dimensions','explore','compare','contribute','map','leaderboard','llm_results']){
        if(path)await page.goto('/v1/'+path+'.html');
        await expect(page.locator('.edition-notice')).toContainText('Archived');
        await expect(page.locator('meta[name="community-api"]')).toHaveCount(0);
        if(path==='quiz'){
            await expect(page.locator('#participation')).toBeHidden();
            await page.locator('#skip-commitment-btn').click();
            for(const dim of require('../data/dimensions.json')){
                await page.locator('[data-value="'+twoWay.answers[dim.id]+'"]').click();
                await page.locator('#next-btn').click();
            }
            await expect(page.locator('#result-choices button')).toHaveCount(2);
        }
        if(path==='map')await expect(page.locator('.system-node')).toHaveCount(40);
        if(path==='leaderboard')await expect(page.locator('#total-count')).toHaveText('980');
        if(path==='llm_results')await expect(page.locator('.ai-index-row').first()).toBeVisible();
    }
    await page.locator('.edition-notice a').click();
    await expect(page).toHaveURL(/\/v2\/quiz.html$/);
    expect(writes).toEqual([]);
});
