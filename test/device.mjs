/* Drives the installed debug app on a USB phone through its web view: node test/device.mjs <folder for pictures> */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const adb = join(process.env.ANDROID_HOME || join(process.env.LOCALAPPDATA, 'Android/Sdk'), 'platform-tools/adb');
const sh = (...a) => execFileSync(adb, a, { maxBuffer: 5e7 });
const dir = process.argv[2] || '.';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (n) => writeFileSync(join(dir, `dev_${n}.png`), sh('exec-out', 'screencap', '-p'));
const front = () => /mCurrentFocus=.*?\s(\S+)\}/.exec(sh('shell', 'dumpsys', 'window').toString())?.[1] || '';
const key = (k) => sh('shell', 'input', 'keyevent', k);
const start = () => sh('shell', 'am', 'start', '-n', 'com.farmxlabs.vet/.MainActivity');
let failed = 0;
const ok = (n, good, note = '') => { if (!good) failed++; console.log(good ? 'ok  ' : 'FAIL', n, note); };

start();
await wait(1500);
const pid = sh('shell', 'pidof', 'com.farmxlabs.vet').toString().trim();
sh('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
const target = (await (await fetch('http://localhost:9333/json')).json()).find((t) => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map(), errors = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id) waiting.get(d.id)?.(d);
  else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 200));
  else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(JSON.stringify(d.params.args.map((a) => a.value ?? (a.preview?.properties.map((q) => q.name + '=' + q.value).join() || a.description))).slice(0, 200));
};
const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;
await send('Runtime.enable');

await ev(`localStorage.fx_auth ??= JSON.stringify({phone:'9000000000',at:1});document.querySelector('.itr [data-i=end]')?.click()`);
await wait(900);
await ev(`FX.nav('feed:home')`);
await wait(500);
shot('home');
console.log('safe area', await ev(`(()=>{const c=getComputedStyle(document.querySelector('.abr'));return c.paddingTop+' / tab '+getComputedStyle(document.querySelector('.tbr')).bottom+' / '+innerWidth+'x'+innerHeight})()`));

const S = ['feed:home', 'feed:farms', 'vet:cal', 'vet:cases', 'vet:vac', 'vet:rxs', 'vet:labs', 'vet:chat', 'vet:gal', 'vet:me', 'feed:check', 'feed:need', 'feed:ing', 'feed:premix', 'feed:form', 'feed:plan', 'feed:buy', 'feed:flock', 'feed:profit', 'feed:safe', 'feed:res', 'feed:copi', 'feed:nir', 'feed:bio', 'feed:mill', 'feed:set'];
const bad = [];
for (const s of S) {
  await ev(`FX.nav('${s}')`);
  await wait(250);
  const r = JSON.parse(await ev(`JSON.stringify((()=>{const m=document.querySelector('#main');return{over:m.scrollWidth-m.clientWidth,dead:/could not open/i.test(m.innerText),img:[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.getAttribute('src')).length}})())`));
  if (r.over > 1 || r.dead || r.img) bad.push(s + JSON.stringify(r));
}
ok('26 screens on the phone', !bad.length, bad.join(' '));

await ev(`FX.nav('feed:home')`); await wait(300);
await ev(`FX.nav('vet:cal')`); await wait(400);
key('KEYCODE_BACK'); await wait(700);
ok('Back key returns to Home', await ev(`!!document.querySelector('.abr .lgo')`));
await ev(`document.querySelector('.tbr .add').click()`); await wait(500);
shot('create');
key('KEYCODE_BACK'); await wait(600);
ok('Back key closes the sheet first', (await ev(`!document.querySelector('dialog[open]')`)) && /farmxlabs/.test(front()));
key('KEYCODE_BACK'); await wait(900);
ok('Back key on Home leaves the app', !/farmxlabs\.vet/.test(front()), front());
start(); await wait(1200);

const click = (t) => ev(`[...document.querySelectorAll('#main button,dialog[open] button')].find(b=>b.innerText.includes(${JSON.stringify(t)})).click()`);
await ev(`FX.nav('feed:check')`); await wait(400);
await click('FarmX layer formula.pdf'); await wait(5000);
ok('PDF formula is read inside the app', await ev(`document.querySelector('#main').innerText.includes('From FarmX layer formula.pdf')`));
await ev(`FX.nav('feed:plan')`); await wait(400);
await click('Closing stock.xlsx'); await wait(3500);
ok('Excel stock list is read inside the app', await ev(`document.querySelector('#main').innerText.includes('18 items')`));

await ev(`FX.act('vet','open:'+JSON.parse(localStorage.fx_vet_rx_v1).rx[0].id)`); await wait(600);
await click('Download PDF'); for (let i = 0; i < 20 && /farmxlabs\.vet/.test(front()); i++) await wait(400);
shot('share');
ok('PDF opens the share sheet', !/farmxlabs\.vet/.test(front()), front());
key('KEYCODE_BACK'); await wait(900);
if (!/farmxlabs\.vet/.test(front())) { start(); await wait(900); }

const look = `getComputedStyle(document.body).getPropertyValue('--bg')+getComputedStyle(document.querySelector('.abr')).color+getComputedStyle(document.body).color`;
const before = await ev(look);
await ev(`FX.act('feed','theme')`); await ev(`FX.nav('feed:home')`); await wait(900);
ok('Light or dark changes the look on the first tap', before !== (await ev(look)));
shot('theme');
await ev(`localStorage.removeItem('fx_theme');location.reload()`);
await wait(500);
await wait(2500);
// The camera asks when it is used, not at the start.
ev(`navigator.mediaDevices.getUserMedia({video:true}).then(s=>s.getTracks().forEach(t=>t.stop()),()=>{})`);
await wait(1500);
const granted = /CAMERA: granted=true/.test(sh('shell', 'dumpsys', 'package', 'com.farmxlabs.vet').toString());
ok('Camera asks for permission', granted || /permissioncontroller/i.test(front()), front());
if (!granted) { key('KEYCODE_BACK'); await wait(700); }
ev(`FX.nav('vet:cal');{const a=document.createElement('a');a.href='https://www.farmxlabs.com/';a.target='_blank';document.body.append(a);a.click();a.remove()}`);
await wait(2500);
ok('An outside link leaves the app page alone', !/farmxlabs\.vet/.test(front()), front());
start(); await wait(900);
ev(`window.open('https://www.farmxlabs.com/','_blank','noopener')`);
await wait(2500);
ok('window.open goes to the browser', !/farmxlabs\.vet/.test(front()), front());
start(); await wait(900);
ok('The app is still on its own page', await ev(`location.hostname==='localhost'&&!!window.FX`));
// Closing the share sheet is reported by Capacitor as an error; it is what the test did.
const real = errors.filter((e) => !/share canceled/i.test(e));
ok('No page errors', !real.length, real.join('\n     '));
ws.close();
console.log(failed ? `${failed} failed` : 'All passed');
process.exit(failed ? 1 : 0);
