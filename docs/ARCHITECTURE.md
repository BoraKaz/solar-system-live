# Architecture

Solar System Live is a web app written in TypeScript and React that draws the solar system with
hand-written WebGL (no 3D framework). The Android app is a thin native shell that shows the same web
app in a WebView, served from the app's own assets so it works offline.

## Repository layout

```
build.sh            Builds the APK from project/ with the Android SDK command-line tools
build-web.sh        Bundles web-src/main.tsx into web-src/www/app.js and copies it to project/assets/www/
README.md           Overview
CHANGELOG.md        Version history
docs/               Documentation and screenshots (docs/images/)
icon/               Launcher icon sources
project/            Android project
  AndroidManifest.xml                                Package, version, permissions, activity
  src/com/boriskats/solarsystem/MainActivity.java    The whole native side (one activity)
  res/values/                                        App name, colours, theme
  res/mipmap-*/                                      Launcher icons (including adaptive icons)
  assets/www/                                        Bundled web app (index.html, app.js)
web-src/
  app.tsx             The whole web app: data, orbit math, WebGL renderer, UI
  main.tsx            Mounts the React app into #root
  shim.ts             Stand-in for the "grok/canvas" module (re-exports React hooks)
  www/                Built web app for browsers
  app.v10.tsx         The 1.0 source, kept for reference
  patch/              Scripts used while developing the 1.1 changes
```

## Web app

Almost everything is in `web-src/app.tsx`, in one React component (`SolarSystemLive`). It keeps the
simulation state in a mutable ref and draws every frame with `requestAnimationFrame`; React is used
for the interface on top of the canvas.

There are two canvases: a WebGL canvas for the 3D scene, and a 2D overlay canvas for labels, selection
rings and the Sky View horizon and grid.

### Data and orbit math

- **Planets (and Pluto):** JPL "Approximate Positions of the Planets", Table 1, valid 1800–2050, in
  J2000 ecliptic coordinates. `elementsAt` advances the elements by the time in Julian centuries,
  `solveKepler` solves Kepler's equation by Newton iteration, and `orbitPoint` turns the result into a
  3D position.
- **The Moon:** `moonGeo` uses a truncated lunar series (ELP/Meeus), good to a few arcminutes, then
  precesses it to J2000 and adds it to Earth's position.
- **Moons of other planets:** fixed Keplerian orbits (`SAT_MOONS`) fitted to JPL Horizons on
  16 December 2026, propagated from that epoch.
- **Dwarf planets, asteroids, comets and meteor streams:** fixed Keplerian orbits (`SMALL`) from JPL
  orbital elements at 16 December 2026.
- **Spacecraft:** heliocentric positions sampled from JPL Horizons (`CRAFT_TRACKS`, 2024–2029),
  linearly interpolated between samples.
- **Earth satellites:** representative circular orbits (`EARTH_SATS`) around Earth's equator/pole,
  not live tracking data.
- **Time:** the simulation keeps a time in milliseconds; the speed setting multiplies real elapsed
  time, and reverse negates it.
- **Scale:** in *compressed distances* mode, `toScene` maps a distance `r` to
  `log(1 + r / 0.3)`, keeping direction; in *true scale* mode positions are used as they are.
  Body sizes are exaggerated in the overview so that planets stay visible.

### Rendering

The WebGL renderer compiles a few small shader programs:

- textured spheres for the Sun, planets and moons, with lighting from the Sun (day/night terminator),
  Earth's night-side city lights and cloud layer, and a procedural Milky Way background;
- Saturn's rings, with shadows;
- lines for orbits, points for stars, belts and small markers, comet tails, and glows;
- a sky background pass.

Spheres are generated at two detail levels, and touch devices (coarse pointers) use lower detail and
smaller textures. The planet textures are embedded in the source as base64 JPEG data, so the app needs
no network access.

Each frame also projects objects to screen coordinates to build the list of tap targets and the label
candidates. Labels are sorted by priority and placed so that they do not overlap each other or the
interface panels; they fade in and out smoothly.

### Camera and interaction

The camera is an orbit camera (`yaw`, `pitch`, `dist`, `target`). Pointer events handle one-finger
drag (orbit), two-finger pinch (zoom) and two-finger drag (pan), right/middle or Shift + drag (pan),
and the wheel (zoom). Taps are matched against the projected tap targets; selecting an object starts a
smooth flight of the camera to it. Follow keeps the camera target on the selected object.

### Sky View math

- **Observer position:** `skyObserver` places the camera on the Earth's surface at the chosen
  latitude and longitude, using the WGS-84 ellipsoid and Earth's current spin orientation, and
  computes the local up, north and east directions.
- **Phone direction:** device orientation events (`deviceorientationabsolute`, or
  `deviceorientation` with `absolute` or `webkitCompassHeading`) give the angles alpha, beta and
  gamma. `deviceQuatENU` converts them to a device-to-world quaternion (East-North-Up), correcting for
  the screen rotation. The orientation is smoothed with quaternion interpolation (slerp). Only
  absolute (compass-referenced) readings are used; otherwise the view falls back to drag-to-look.
- **Looking through the Earth:** in Sky View, bodies are drawn at their true physical sizes, and the
  Earth itself is left out of the drawing, so aiming below the horizon shows what is on the other side.
- **Overlay:** the horizon, compass labels and altitude/azimuth grid are drawn on the 2D overlay, and
  the readout shows altitude and azimuth.
- **Stars and constellations (1.2.0):** in Sky View the random background stars are replaced by a
  real catalog of about 5,000 stars down to magnitude 6 (`web-src/skydata.ts`). Each star's J2000
  right ascension and declination is converted to the J2000 ecliptic scene frame and placed 1,500 AU
  from the Sun, so the parallax from Earth is below 0.04°. Constellation lines are segments between
  catalog stars, drawn on the 2D overlay by projecting those directions with the Sky View camera;
  constellation names and bright-star names are placed with overlap checks. The names use the
  selected language.
- **Languages (1.2.0):** `web-src/i18n.ts` holds a translation table for English, Russian, Hebrew,
  Spanish, German and French, plus localized object names. The setting (`ssl_lang` in
  `localStorage`) is English by default, or `auto` to follow the device language. Hebrew sets
  `dir="rtl"` on the root element.
- **Location:** the browser Geolocation API (`navigator.geolocation`) provides the position; in the
  Android app the shell handles the permission prompt. Manual coordinates are the fallback. The chosen
  location is stored in `localStorage`.

### Interface layers

The interface is React DOM positioned over the canvases:

- top bar: clock (local time, UTC, status) and the action buttons;
- bottom dock: time controls;
- info bottom sheet (side panel in landscape) with Follow and Focus;
- Search & browse panel;
- Display options panel;
- About panel;
- Sky View HUD and the observer location panel;
- first-launch welcome card.

Safe-area insets (`env(safe-area-inset-*)`) keep the controls clear of notches. Layout switches between
portrait and landscape.

## Android shell

`project/src/com/boriskats/solarsystem/MainActivity.java` is the only Java class. It creates a
hardware-accelerated `WebView` with JavaScript and DOM storage enabled, and loads the bundled web app.

### In-app https origin

The WebView loads `https://appassets.solarsystem.local/www/index.html`. A `WebViewClient` overrides
`shouldInterceptRequest` and answers requests for that host from the APK's `assets/` folder, with the
right MIME type. This gives the page a secure context, which browsers require for geolocation and
motion/orientation sensors, while everything is served locally and works offline. Paths containing
`..` are rejected, and file and content access are disabled.

- `shouldOverrideUrlLoading` keeps navigation inside the app's own origin, which is why external
  links (such as the ones in About) do not open.
- If the main page fails to load from the https origin, the app falls back to
  `file:///android_asset/www/index.html`.

### System bars and insets

The app does not use immersive mode: the status bar and navigation bar stay visible and are coloured
to match the app background.

- `applySystemBars` makes sure the bars are shown (clearing fullscreen, hide-navigation and immersive
  flags) and uses light icons on the dark background.
- `applyInsetsPadding` keeps the content clear of the bars: on Android 11 (API 30) and newer it draws
  edge to edge and pads the root view by the system bars, display cutout and keyboard; on older
  versions it uses `fitsSystemWindows`.

Version 1.1 called `Window.getInsetsController()` before `setContentView`, when the window's decor
view does not exist yet; this threw a `NullPointerException` and crashed the app on launch on
Android 11 and newer. Since 1.1.1, the bar styling runs after `setContentView`, uses the decor view's
insets controller, and every startup step is wrapped so a failure cannot close the app. If the WebView
cannot be created, an error screen shows the stack trace instead.

### Location permission bridge

The manifest requests only `ACCESS_COARSE_LOCATION`. When the web app asks for geolocation, the
`WebChromeClient.onGeolocationPermissionsShowPrompt` callback checks that the request comes from the
app's own origin, then either grants it (permission already held, or Android older than 6.0) or asks
the user with the system permission dialog. `onRequestPermissionsResult` passes the answer back to
the WebView.

### Crash handler

At startup the activity installs a default uncaught-exception handler. On a crash it writes a report
(time, thread, device and Android version, stack trace) to `last_crash.txt` in the app's private
files directory, then lets the previous handler finish the crash. On the next launch the report is
read, deleted, and shown in a dialog with selectable text.

### Other behaviour

- The screen is kept on while the app is open.
- Orientation and size changes are handled without recreating the activity (`configChanges`), and the
  WebView state is saved and restored.
- The Back button goes back in the WebView history if possible.

## Data sources and credits

- Planet textures: Solar System Scope (https://www.solarsystemscope.com/textures/), licensed CC BY 4.0,
  downscaled for this app.
- Planet positions: JPL "Approximate Positions of the Planets" (1800–2050).
- Moon: truncated ELP/Meeus lunar series.
- Other moons, dwarf planets, asteroids, comets and spacecraft: JPL Horizons (fitted orbits and sampled
  trajectories).
- Earth satellites: representative orbits, not live data.
