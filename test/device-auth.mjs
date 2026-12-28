/* Signs in on a USB phone and turns the lock on: node test/device-auth.mjs <folder for pictures>
   Ends signed out, with the records untouched. The finger itself cannot be tested by a script. */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const adb = join(process.env.ANDROID_HOME || join(process.env.LOCALAPPDATA, 'Android/Sdk'), 'platform-tools/adb');
const sh = (...a) => execFileSync(adb, a, { maxBuffer: 5e7, stdio: ['ignore', 'pipe', 'ignore'] });
const dir = process.argv[2] || '.';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (n) => writeFileSync(join(dir, `au_${n}.png`), sh('exec-out', 'screencap', '-p'));
let failed = 0;
const ok = (n, good, note = '') => { if (!good) failed++; console.log(good ? 'ok  ' : 'FAIL', n, good ? '' : note); };
const connect = async () => {
  sh('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${sh('shell', 'pidof', 'com.farmxlabs.vet').toString().trim()}`);
  const t = (await (await fetch('http://localhost:9333/json')).json()).find((x) => x.type === 'page');
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const q = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); q.get(d.id)?.(d); };
  return (expression) => new Promise((r) => { q.set(++id, (d) => r(d.result?.result?.value)); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true, userGesture: true } })); });
};
const start = async () => {
  sh('shell', 'input', 'keyevent', 'KEYCODE_HOME'); // as a person closes it; storage is written when the app leaves the screen
  await wait(700);
  sh('shell', 'am', 'force-stop', 'com.farmxlabs.vet');
  sh('shell', 'am', 'start', '-W', '-n', 'com.farmxlabs.vet/.MainActivity');
  await wait(900);
  return connect();
};
/** A real tap in the middle of an element. */
const tap = async (ev, sel) => {
  const [x, y] = JSON.parse(await ev(`(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return JSON.stringify([(r.x+r.width/2)*devicePixelRatio,(r.y+r.height/2)*devicePixelRatio])})()`));
  sh('shell', 'input', 'tap', String(Math.round(x)), String(Math.round(y)));
};
const prompt = () => /samsung\.android\.biometrics|BiometricPrompt/.test(sh('shell', 'dumpsys window windows | grep "Window #"').toString());

let ev = await start();
await ev(`['fx_auth','fx_lock','fx_intro'].forEach(k=>localStorage.removeItem(k));location.reload()`);
await wait(4500); // the opening screen first
shot('0_intro');
ok('Intro comes first', await ev(`!!document.querySelector('.itr.go')&&!document.querySelector('#auth[open]')`));
await tap(ev, '.itr [data-i=end]');
await wait(1000);
shot('1_phone');
ok('Then sign-in', await ev(`!!document.querySelector('#auth[open] #auP')`));
await tap(ev, '#auP');
await wait(1300);
sh('shell', 'input', 'text', '9000000000');
await wait(700);
shot('2_keyboard');
ok('The button stays above the keyboard', await ev(`document.querySelector('.go7').getBoundingClientRect().bottom<=visualViewport.height+1`));
await tap(ev, '#auth .go7');
await wait(1300);
shot('3_code');
sh('shell', 'input', 'text', await ev(`document.querySelector('#auth .demo b').textContent`));
await wait(1500);
ok('The code opens PIN setup', await ev(`!!document.querySelector('#auth .pad')`));
shot('4_pin');
for (let n = 0; n < 2; n++) {
  for (const k of '2580') { await tap(ev, `#auth [data-k="${k}"]`); await wait(130); }
  await wait(900);
}
const has = await ev(`Capacitor.Plugins.VetBiometric.check().then(r=>r.ok)`);
console.log('     fingerprint on this phone:', has);
shot('5_bio');
if (has) {
  ok('Fingerprint is offered', await ev(`!!document.querySelector('#auth .glow')`));
  await tap(ev, '#auth .go8');
  await wait(1500);
  shot('6_prompt');
  ok('The phone’s own fingerprint window opens', prompt());
  sh('shell', 'input', 'keyevent', 'KEYCODE_BACK');
  await wait(1200);
  ok('Closing it does not turn it on', await ev(`!JSON.parse(localStorage.fx_lock).bio`));
  await ev(`document.querySelector('#auth [data-au=end]')?.click()`);
}
await wait(2000);
ok('The app is open', await ev(`!document.querySelector('#auth[open]')`));
ev = await start();
await wait(4500); // the opening screen first
shot('7_lock');
ok('A new start asks for the PIN', await ev(`!!document.querySelector('#auth .pad')`));
await ev(`(()=>{const l=JSON.parse(localStorage.fx_lock);l.bio=true;localStorage.fx_lock=JSON.stringify(l)})()`);
await wait(6000); // the web view writes storage to disk a few seconds later
ok('No fingerprint window when it is off', !prompt());
ev = await start();
await wait(4500);
if (has) {
  shot('8_lock_bio');
  ok('With fingerprint on, it asks by itself', prompt());
  sh('shell', 'input', 'keyevent', 'KEYCODE_BACK');
  await wait(900);
}
for (const k of '2580') { await tap(ev, `#auth [data-k="${k}"]`); await wait(130); }
await wait(1200);
ok('The PIN opens it as well', await ev(`!document.querySelector('#auth[open]')`));
await ev(`document.querySelector('.tbr [data-x=more]').click();document.querySelector('#auM').scrollIntoView()`);
await wait(700);
await tap(ev, '#auM');
await wait(800);
shot('9_signout');
ok('Sign out asks first', await ev(`document.querySelector('#auQ').open`));
sh('shell', 'input', 'keyevent', 'KEYCODE_BACK');
await wait(600);
ok('Back key keeps the vet signed in', await ev(`!document.querySelector('#auQ').open&&!!localStorage.fx_auth`));
await tap(ev, '#auM');
await wait(700);
await tap(ev, '#auQ [data-au=outYes]');
await wait(900);
ok('Sign out returns to sign-in', await ev(`!!document.querySelector('#auth[open] #auP')&&!localStorage.fx_auth`));
await ev(`(()=>{const v=FX.tools.vet.me();if(v.tel==='+91 9000000000')delete v.tel;FX.nav('vet:me');FX.nav('feed:home');['fx_auth','fx_lock','fx_intro'].forEach(k=>localStorage.removeItem(k))})()`);
await wait(400);
sh('shell', 'input', 'keyevent', 'KEYCODE_HOME');
await wait(6000);
sh('shell', 'am', 'force-stop', 'com.farmxlabs.vet');
console.log(failed ? `${failed} failed` : 'All passed');
process.exit(failed ? 1 : 0);
