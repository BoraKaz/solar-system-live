# Solar System Live

A real-time 3D model of the solar system that runs in a web browser and as an Android app.
The planets, moons and other bodies are shown at their actual positions for the current
date and time, drawn with WebGL (hand-written, no 3D framework) and lit by the Sun.

- Web version: a standalone page (`web-src/www/`), originally built as a web Page.
- Android version: a small native app (`project/`) that shows the same web app in a
  full-screen WebView and works fully offline.

Current Android version: **1.1.1** (versionCode 3), package `com.boriskats.solarsystem`,
min Android 7.0 (API 24), target SDK 35.

## Features

- Real-time positions of the Sun, planets and dwarf planets, with day/night lighting,
  Earth city lights on the night side, drifting clouds and Saturn's rings.
- Moons, asteroids and dwarf planets, comets, meteor showers, and spacecraft
  (for example the ISS, JWST and the Voyagers).
- Time controls: pause, change speed, jump to a date, return to "now".
- Search, and a list of objects by category; tap an object to fly to it and see its details.
- Follow / focus on a selected object, and display options for labels, orbits and layers.
- Mobile-friendly interface with touch controls (drag, pinch to zoom, tap).
- **Sky View**: stand at your location on Earth and point your phone; the view follows
  where the phone is aimed. Pointing down makes the Earth see-through so you can see the
  space on the other side of the planet. Uses the phone's orientation sensors and
  approximate location (or a manually chosen place, Jerusalem by default).
- **Visible status bar**: the Android status bar (clock, battery) stays visible and is not
  covered by the app; the layout respects system bars and display cutouts.
- If the app ever crashes, the next launch shows the crash report so it can be shared.

## Repository layout

```
build.sh          Build (and sign, if the keystore is present) the Android APK
build-web.sh      Rebuild web-src/www/app.js from web-src/app.tsx and copy it into project/
icon/             Launcher icon source images (and a preview)
project/          Android project
  AndroidManifest.xml
  src/com/boriskats/solarsystem/MainActivity.java   WebView host, status bar, sensors, location, crash log
  res/            Icons, strings, colours, theme
  assets/www/     Bundled web app (index.html + app.js) loaded by the WebView
web-src/          Standalone web app source
  app.tsx         The app (React + WebGL), planet textures embedded as base64
  main.tsx        Entry point
  shim.ts         Small stand-in for the "grok/canvas" module the source imports
  www/            Built standalone web app: open index.html in a browser
  app.v10.tsx     Earlier (1.0) version of the source
  patch/          Scripts used while developing the 1.1 UI and Sky View changes
```

## Building the web app

Needs Node.js with esbuild and React 18:

```
npm install esbuild react@18 react-dom@18
./build-web.sh
```

This writes `web-src/www/app.js` and copies `index.html` and `app.js` to `project/assets/www/`.
To use the web version, open `web-src/www/index.html` in a browser (Sky View sensors need the Android app).

## Building the Android APK

Requirements:

- JDK 8 or newer (`javac`)
- Android SDK with **build-tools 35.0.0** and **platform android-35**
- `zip`

```
SDK=/path/to/android-sdk ./build.sh
```

The script compiles resources with aapt2, compiles the Java code, converts it to dex with d8,
zipaligns the APK and signs it if the release keystore is available.

### Signing

The release keystore is **not** included in this repository and must be kept privately.
Android only installs an update over an existing installation if it is signed with the same key,
so every future release must be signed with that same keystore.

To sign, put the keystore at `keystore/solarsystemlive.jks` and its password in
`keystore/keystore-password.txt` (key alias `solarsystemlive`), or set `KS`, `KS_PASS_FILE` and
`KS_ALIAS`. Without them, `build.sh` writes an unsigned `SolarSystemLive-unsigned.apk`.

## Attribution

Planet textures: Solar System Scope (https://www.solarsystemscope.com/textures/), CC BY 4.0
