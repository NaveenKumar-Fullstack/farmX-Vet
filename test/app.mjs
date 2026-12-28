/* Opens every screen of the phone app at phone sizes in Chrome and tries the main jobs: node test/app.mjs
   Pictures go to test/shots. Android-only parts (share sheet, back key, camera) are checked on a device. */
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { serve } from '../../vetPanel/serve.mjs';

const SCREENS = ['feed:home', 'feed:farms', 'vet:cal', 'vet:cases', 'vet:vac', 'vet:rxs', 'vet:labs', 'vet:chat', 'vet:gal', 'vet:me', 'feed:check', 'feed:need', 'feed:ing', 'feed:premix', 'feed:form', 'feed:plan', 'feed:buy', 'feed:flock', 'feed:profit', 'feed:safe', 'feed:res', 'feed:copi', 'feed:nir', 'feed:bio', 'feed:mill', 'feed:set'];
const shots = fileURLToPath(new URL('shots/', import.meta.url));
mkdirSync(shots, { recursive: true });
const URL0 = 'http://localhost:5188/';
const server = await serve(fileURLToPath(new URL('../www', import.meta.url)), 5188);
const browser = await chromium.launch({ channel: 'chrome' });
let failed = 0;
const ok = (name, good, note = '') => {
  if (!good) failed++;
  console.log(good ? 'ok  ' : 'FAIL', name, good ? '' : note);
};
const open = async (width, height, colorScheme = 'light', intro = false) => {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme, acceptDownloads: true });
  if (!intro) await ctx.addInitScript(() => localStorage.setItem('fx_intro', '1'));
  await ctx.addInitScript(() => (localStorage.fx_auth ??= JSON.stringify({ phone: '9000000000', at: 1 }))); // signed in; vetPanel/test/auth.mjs covers signing in
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
  page.on('request', (r) => /^https?:/.test(r.url()) && !r.url().startsWith(URL0) && errors.push('outside request ' + r.url()));
  page.on('response', (r) => r.status() >= 400 && errors.push(r.status() + ' ' + r.url()));
  await page.goto(URL0);
  await page.waitForFunction(() => window.FX && document.querySelector('#main').innerText.length > 200);
  if (!intro) await page.waitForFunction(() => !document.querySelector('.itr'));
  return { ctx, page, errors };
};
const layout = async (w, h, scheme) => {
  const { ctx, page, errors } = await open(w, h, scheme);
  const bad = [];
  for (const s of SCREENS) {
    await page.evaluate((k) => FX.nav(k), s);
    await page.waitForTimeout(w === 390 ? 480 : 60);
    await page.waitForFunction(() => !document.querySelector('#main.in7, #main.bk7')); // the slide between screens is over
    const r = await page.evaluate(() => {
      const m = document.querySelector('#main');
      return { over: m.scrollWidth - m.clientWidth, dead: /could not open/i.test(m.innerText), broken: [...document.images].filter((i) => i.complete && !i.naturalWidth && i.getAttribute('src')).map((i) => i.getAttribute('src')), bar: !!document.querySelector('.tbr button') };
    });
    if (r.over > 1 || r.dead || r.broken.length || !r.bar) bad.push(s + ' ' + JSON.stringify(r));
    if (w === 390) await page.screenshot({ path: `${shots}${s.split(':')[1]}${scheme === 'dark' ? '_dark' : ''}.png` });
  }
  ok(`26 screens ${w}x${h} ${scheme}`, !bad.length && !errors.length, [...bad, ...errors].join('\n     '));
  await ctx.close();
};
const jobs = async () => {
  const { ctx, page, errors } = await open(390, 844, 'light', true);
  await page.screenshot({ path: shots + 'splash.png' });
  await page.waitForSelector('.itr .go, .itr.go, .spl.go', { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(700);
  for (const n of [1, 2, 3]) {
    await page.screenshot({ path: `${shots}intro${n}.png` });
    await page.click('.itr [data-i=next]');
    await page.waitForTimeout(800);
  }
  ok('Intro ends on Get started', !(await page.$('.itr')));
  await page.click('.tbr .add');
  await page.waitForTimeout(450);
  ok('Create sheet has 9 items', (await page.locator('#crt .cr7 button').count()) === 9);
  await page.screenshot({ path: shots + 'create.png' });
  await page.click('#crt .x7');
  await page.click('.tbr [data-x=more]');
  await page.waitForTimeout(450);
  await page.screenshot({ path: shots + 'alltools.png' });
  await page.click('#allX');
  await page.click('.tbr [data-x="nav:vet:cal"]');
  await page.waitForTimeout(400);
  await page.click('.abr [data-x=back]');
  await page.waitForTimeout(500);
  ok('Back returns to Home', !!(await page.$('.abr .lgo')));

  const click = (t) => page.evaluate((x) => [...document.querySelectorAll('#main button,dialog[open] button')].find((b) => b.innerText.includes(x)).click(), t);
  const has = (t) => page.waitForFunction((x) => document.querySelector('#main').innerText.includes(x), t, { timeout: 15000 }).then(() => true, () => false);
  await page.evaluate(() => FX.nav('feed:check'));
  await page.waitForTimeout(400);
  await click('FarmX layer formula.pdf');
  ok('PDF formula is read', await has('From FarmX layer formula.pdf'));
  await page.evaluate(() => FX.nav('feed:plan'));
  await page.waitForTimeout(400);
  await click('Closing stock.xlsx');
  ok('Excel stock list is read', await has('18 items'));
  for (const [k, n] of [['rx', 'rx'], ['cr', 'case'], ['vx', 'vsch']]) {
    await page.evaluate((x) => FX.act('vet', 'open:' + JSON.parse(localStorage.fx_vet_rx_v1)[x][0].id), k);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${shots}${n}.png` });
    if (k !== 'rx') continue;
    const [pdf] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), click('Download PDF')]);
    ok('Prescription PDF downloads', /\.pdf$/.test(pdf.suggestedFilename()));
  }
  ok('No page errors while working', !errors.length, errors.join('\n     '));
  await ctx.close();
};
await Promise.all([layout(390, 844, 'light'), layout(390, 844, 'dark'), layout(360, 740, 'light'), layout(430, 932, 'light'), jobs()].map((p) => p.catch((e) => ok('run', false, e.message))));
await browser.close();
server.close();
console.log(failed ? `${failed} failed` : 'All passed');
process.exit(failed ? 1 : 0);
