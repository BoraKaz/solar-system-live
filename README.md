# Solar System Live

**Solar System Live** is a real-time 3D model of the solar system. It shows the Sun, the planets,
moons, dwarf planets, asteroids, comets and spacecraft at their actual positions for the current
date and time, and you can speed up, slow down or reverse time to watch them move.

It is written as a hand-made WebGL web app (no 3D framework) and is available in two forms:

- **Web app:** open `web-src/www/index.html` in any modern browser with WebGL.
- **Android app:** a small native WebView app that bundles the same web app and works fully offline.

Current Android version: **1.2.0** (versionCode 4), package `com.boriskats.solarsystem`,
requires Android 7.0 (API 24) or newer, target SDK 35.

<p float="left">
  <img src="docs/images/overview-portrait.png" width="260" alt="Overview of the solar system in portrait mode">
  <img src="docs/images/info-sheet-portrait.png" width="260" alt="Jupiter with the info panel open">
  <img src="docs/images/sky-view-sun.png" width="260" alt="Sky View looking toward the Sun from Jerusalem">
  <img src="docs/images/sky-view-constellations.png" width="420" alt="Sky View looking north with Ursa Major and Ursa Minor around Polaris">
</p>

## Features

- **Planets with real surface textures**, lit by the Sun with a day side and a night side. Earth has
  city lights on its night side and drifting clouds; Saturn has rings; Uranus is tilted on its side.
- **Many kinds of objects:**
  - Moons of Mars, Jupiter, Saturn, Uranus, Neptune and Pluto (for example Phobos, Io, Titan, Triton and Charon).
  - Dwarf planets: Pluto, Ceres, Eris, Haumea and Makemake.
  - Asteroids (Vesta, Pallas, Hygiea, Apophis), comets (1P/Halley, 67P/Churyumov–Gerasimenko, 2P/Encke),
    the asteroid belt, and the Perseid and Geminid meteor streams.
  - Spacecraft: Voyager 1 and 2, Pioneer 10 and 11, New Horizons, Parker Solar Probe, JWST, Juno,
    Lucy, Psyche and Europa Clipper.
  - Earth satellites: the ISS, Hubble, and representative Starlink, GPS and geostationary shells
    (**representative orbits, not live tracking**).
- **Time controls:** play/pause, reverse time, a speed slider from real time up to one year per second,
  and **Now** to return to the current time.
- **Navigation:** drag to orbit, pinch or scroll to zoom, tap an object to fly to it, double-tap empty
  space to zoom in, and **Reset view**.
- **Search and browse:** a search box with suggestions, plus a list of all objects by category.
- **Info panel:** a bottom sheet (a side panel in landscape) with distances, orbital period, radius and
  a short description, plus **Follow** and **Focus** buttons.
- **Display options:** turn object layers, label categories, orbit lines and the distance scale
  (compressed or true scale) on or off. Labels are placed automatically so they don't overlap each
  other or the controls.
- **Sky View:** stand at your location on Earth and point your phone; the view follows where the phone
  is aimed. Pointing down, you look through the Earth to the space on the other side. Uses the phone's
  orientation sensors and approximate location, with a manual coordinate entry (Jerusalem by default).
- **Constellations (Sky View):** all 88 constellations are drawn as subtle lines between their real
  stars, with names, and 91 bright stars are named. Sky View uses a real star catalog (about 5,000
  stars down to magnitude 6). A **Constellations** button in the Sky View panel turns the lines and
  names on or off.
- **Languages:** English (default), Russian, Hebrew (right-to-left), Spanish, German and French,
  chosen under **Display → Language**, with an **Auto (device language)** option.
- **Phone-friendly interface:** works in portrait and landscape, with large touch targets.
- **Visible status bar (Android):** the system status bar (clock, battery) stays visible, and the layout
  keeps clear of system bars and display cutouts.
- **Crash report (Android):** if the app ever crashes, the next launch shows the crash report so it can
  be shared.

## Download and install (Android)

Download **SolarSystemLive-1.2.0.apk** from the
[v1.2.0 release](https://github.com/BoraKaz/solar-system-live/releases/tag/v1.2.0).

The app is not distributed through Google Play, so Android asks you to allow installing apps from
outside the Play Store:

1. Open the APK on your phone (for example from the download notification or the Files app).
2. If Android says your browser or file manager isn't allowed to install unknown apps, tap
   **Settings** in that message and turn on **Allow from this source**, then go back.
3. Tap **Install**, then **Open**.

Newer versions install over older ones as long as they are signed with the same key.
If the app closes unexpectedly, the next launch shows a crash report; a screenshot of it helps when
reporting the problem.

## Build it yourself

Short version (see [docs/BUILDING.md](docs/BUILDING.md) for details):

```sh
# Web bundle (Node.js, esbuild, React 18)
npm install esbuild react@18 react-dom@18
./build-web.sh

# Android APK (JDK 8+, Android SDK build-tools 35.0.0 and platform android-35)
SDK=/path/to/android-sdk ./build.sh
```

Without a signing key, `build.sh` produces an unsigned APK that can be signed with your own key.

## Documentation

- [User guide](docs/USER_GUIDE.md): controls, time controls, search, the info panel, display options,
  Sky View and known limitations.
- [Building](docs/BUILDING.md): prerequisites, building the web bundle and the APK, signing, installing
  with adb, and versioning.
- [Architecture](docs/ARCHITECTURE.md): repository layout, how the web app and the Android shell work,
  and the data sources.
- [Changelog](CHANGELOG.md): what changed in each version.

## Repository layout

```
build.sh          Build (and sign, if a keystore is available) the Android APK
build-web.sh      Rebuild web-src/www/app.js from web-src/app.tsx and copy it into project/
docs/             Documentation and screenshots
icon/             Launcher icon source images (and a preview)
project/          Android project
  AndroidManifest.xml
  src/com/boriskats/solarsystem/MainActivity.java   WebView host, system bars, location permission, crash log
  res/            Icons, strings, colours, theme
  assets/www/     Bundled web app (index.html + app.js) loaded by the WebView
web-src/          Web app source
  app.tsx         The app (React + WebGL), planet textures embedded as base64
  skydata.ts      Star catalog, constellation lines and names (generated from d3-celestial data)
  i18n.ts         Interface translations and object names for the six languages
  main.tsx        Entry point
  shim.ts         Small stand-in for the "grok/canvas" module the source imports
  www/            Built web app: open index.html in a browser
  app.v10.tsx     Earlier (1.0) version of the source
  patch/          Scripts used while developing the 1.1 UI and Sky View changes
```

## Credits and data sources

- Planet textures: Solar System Scope (https://www.solarsystemscope.com/textures/), licensed CC BY 4.0.
  The maps were downscaled for this app.
- Planet positions: JPL "Approximate Positions of the Planets" (Keplerian elements valid 1800–2050).
- The Moon uses a truncated lunar series (ELP/Meeus), accurate to a few arcminutes.
- Moons of other planets and small bodies use fixed orbits fitted to JPL Horizons data; spacecraft
  tracks are interpolated from JPL Horizons trajectory samples.
- Stars, constellation lines, constellation names and star names: [d3-celestial](https://github.com/ofrohn/d3-celestial)
  by Olaf Frohn, BSD-3-Clause. Its star catalog is based on Hipparcos.

## License

The source code and documentation are released under the [MIT License](LICENSE), Copyright (c) 2026
Boris Kats. The planet textures are an exception: they are by Solar System Scope and licensed
under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The star and constellation data comes from
d3-celestial and is BSD-3-Clause (see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).
