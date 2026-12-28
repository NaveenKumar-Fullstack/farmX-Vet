# FarmX Vet app

The Android app for vets, built from the client's phone handout (27 December 2026) with Capacitor 9.
Needs Node 24, JDK 21 and Android SDK 37.

The page itself lives in the panel's repo, so both folders must sit side by side with these names:

```bash
git clone -b feat/client-handout-app https://github.com/NaveenKumar-Fullstack/farmX-Vet.git vetApp
git clone -b feat/client-handout-design https://github.com/NaveenKumar-Fullstack/farmX-VetApp.git vetPanel
cd vetApp
```

```bash
npm install
npm run dev      # in a browser, http://localhost:5178
npm test         # needs Chrome; 26 screens at phone sizes, readers, PDF
npm run sync     # builds the page and copies it into android/
npm run apk      # android/app/build/outputs/apk/debug/app-debug.apk (set JAVA_HOME to JDK 21)
```

- The page comes from `../vetPanel/front`. `build.mjs` puts the PDF and Excel libraries inside the app.
- `native.js` is the Android part: saving and sharing files, the back key, outside links, status bar colours.
- `VetBiometric.java` opens the phone's own fingerprint window. Sign-in itself is in `../vetPanel/auth`.
- With a phone on USB: `node test/device.mjs <folder>` and `node test/device-auth.mjs <folder>`.
- `com.farmxlabs.vet` is the client's suggested package name. It cannot change after the first release.
- iPhone: `npx cap add ios` on a Mac, then follow the handout.

There is no server yet; see `../vetPanel/README.md`.

## Opening screen

`SplashView.java` draws it. It starts from the same picture as Android's own splash (`drawable-xxxhdpi/splash_icon.png`) and leaves when `native.js` calls `VetSplash.ready()`, at most 9 seconds later. `node tools/splash-art.mjs` draws the pictures again if the wordmark or colours change.
