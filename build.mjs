/* Makes www/ from the client's phone build in ../vetPanel/front and adds what an Android app needs. */
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { fix, swap } from '../vetPanel/build.mjs';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const front = at('../vetPanel/front');
const out = at('www');

execFileSync(process.execPath, [join(front, 'build.mjs')], { stdio: 'inherit' });
rmSync(out, { recursive: true, force: true });
cpSync(join(front, 'dist/phone'), out, { recursive: true });
// PDF, Excel and QR libraries travel inside the app, so they work on a farm without a signal.
cpSync(join(front, 'desktop/lib'), join(out, 'lib'), { recursive: true });
rmSync(join(out, 'sw.js')); // the files are already on the phone
rmSync(join(out, 'manifest.webmanifest'));

let html = fix(readFileSync(join(out, 'index.html'), 'utf8'));
html = swap(html, 'https://cdnjs.cloudflare.com/ajax/libs/', 'lib/');
html = swap(html, '<link rel="manifest" href="manifest.webmanifest">', '');
html = swap(html, "navigator.serviceWorker.register('sw.js').catch(() => {});", 'void 0;');
html = swap(html, '</body>', `<script>\n${readFileSync(at('native.js'), 'utf8')}</script>\n</body>`);
// Android's opening screen (SplashView) already showed the logo, so the page does not show it a second time.
html = swap(html, 'still() ? 500 : 1500,', '!again && window.Capacitor?.isNativePlatform?.() ? 0 : still() ? 500 : 1500,');
writeFileSync(join(out, 'index.html'), html);
console.log('www: vet app page');
