/* Joins the client's page to Android. In a browser it does nothing. */
(() => {
  const cap = window.Capacitor;
  if (!cap?.isNativePlatform?.()) return;
  const { App, Filesystem, Share, SystemBars, VetSplash } = cap.Plugins;

  /* Files. A web view cannot save a "download" link, so the file is written to the phone and offered in the share sheet. */
  const click = HTMLAnchorElement.prototype.click;
  const base64 = (blob) =>
    new Promise((done, fail) => {
      const r = new FileReader();
      r.onload = () => done(String(r.result).split(',')[1]);
      r.onerror = () => fail(r.error);
      r.readAsDataURL(blob);
    });
  const save = async (href, name) => {
    const data = await base64(await (await fetch(href)).blob());
    const { uri } = await Filesystem.writeFile({ path: name.replace(/[\\/:*?"<>|]+/g, '-'), data, directory: 'CACHE' });
    await Share.share({ title: name, files: [uri], dialogTitle: name }).catch(() => {}); // closing the sheet is not an error
  };
  HTMLAnchorElement.prototype.click = function () {
    if (!this.download || !this.href.startsWith('blob:')) return click.call(this);
    save(this.href, this.download).catch((e) => console.error('save', e));
  };

  /* WhatsApp, meeting and payment pages open in their own app; the page itself stays. */
  window.open = (url) => {
    if (url) location.href = url;
    return null;
  };

  /* Back: an open sheet first, then the screen before, then leave the app. */
  App.addListener('backButton', () => {
    if (window.FXAUTH?.back()) return;
    const sheet = [...document.querySelectorAll('dialog[open]')].at(-1);
    if (sheet) {
      const x = sheet.querySelector('#dX,#allX,[data-pk=x],.x7');
      return x ? x.click() : sheet.close();
    }
    const back = document.querySelector('.itr') ? null : document.querySelector('.abr [data-x=back]');
    back ? back.click() : App.minimizeApp();
  });

  /* The opening screen leaves when the first page behind it is complete: the intro pages, sign-in, the lock or home. */
  const intro = document.querySelector('.itr');
  const opened = setInterval(async () => {
    if (intro?.isConnected && !intro.classList.contains('go')) return;
    clearInterval(opened);
    const pic = document.querySelector('.itr img, #auth[open] img');
    await Promise.all([document.fonts.ready, pic?.decode().catch(() => {})]);
    setTimeout(() => VetSplash.ready(), intro?.isConnected ? 400 : 60); // the intro fades in for 350 ms
  }, 40);

  /* Clock and battery stay readable in light and dark, and on the Ember pages. */
  const bars = () => {
    const t = document.documentElement.dataset.theme;
    const ember = document.querySelector('.itr:not(.bye), #auth[open]:not(.off)');
    const dark = ember || (t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
    SystemBars?.setStyle({ style: dark ? 'DARK' : 'LIGHT' }).catch(() => {});
  };
  new MutationObserver(bars).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  for (const el of [intro, document.getElementById('auth')])
    if (el) new MutationObserver(bars).observe(el, { attributes: true, attributeFilter: ['class', 'open'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', bars);
  bars();
})();
