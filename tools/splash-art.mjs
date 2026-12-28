/* Draws the splash pictures from the client's own wordmark and Ember colours: node tools/splash-art.mjs
   Run it again only if the wordmark or the colours change. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { serve } from '../../vetPanel/serve.mjs';

const res = (p) => fileURLToPath(new URL('../android/app/src/main/res/' + p, import.meta.url));
const server = await serve(fileURLToPath(new URL('../www', import.meta.url)), 5189);
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 720, height: 1600 } });
await page.goto('http://localhost:5189/');
const got = await page.evaluate(() => {
  const el = document.querySelector('.itr');
  const mark = el.querySelector('.spl .wm7').outerHTML;
  const css = getComputedStyle(el);
  return { mark, image: css.backgroundImage, color: css.backgroundColor };
});
const save = (dir, name, data) => (mkdirSync(res(dir), { recursive: true }), writeFileSync(res(`${dir}/${name}`), data));

// the same gradient as the pages behind it, so the splash melts into them
await page.setContent(`<body style="margin:0;height:100vh;background:${got.image},${got.color}">`);
const png = await page.screenshot();
save('drawable-nodpi', 'splash_ember.webp', Buffer.from(await page.evaluate(async (b) => {
  const i = new Image();
  i.src = 'data:image/png;base64,' + b;
  await i.decode();
  const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height });
  c.getContext('2d').drawImage(i, 0, 0);
  return c.toDataURL('image/webp', 0.96).split(',')[1];
}, png.toString('base64')), 'base64'));

const mark = (box, w, glow = '') => `<style>body{margin:0;width:${box[0]}px;height:${box[1]}px;display:grid;place-items:center;color:#fff;background:${glow || 'none'}}svg{width:${w}px;height:auto;display:block}</style>${got.mark}`;
const draw = async (box, w, glow) => {
  await page.setViewportSize({ width: box[0], height: box[1] });
  await page.setContent(mark(box, w, glow));
  return page.screenshot({ omitBackground: true });
};
save('drawable-nodpi', 'splash_mark.png', await draw([1168, 408], 1168));
// Android's own first picture: 288dp at xxxhdpi, only the middle 192dp circle is shown. SplashView starts from the same picture.
save('drawable-xxxhdpi', 'splash_icon.png', await draw([1152, 1152], 176 * 4, 'radial-gradient(circle 384px, rgb(255 154 31 / 0.6), rgb(255 154 31 / 0.22) 55%, transparent)'));
console.log('base colour', got.color);
await browser.close();
server.close();
