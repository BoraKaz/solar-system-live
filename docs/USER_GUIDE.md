# Solar System Live: user guide

This guide describes version 1.2.0 of the Android app and the matching web app. The interface is the
same in both; Sky View's phone sensors and location permission are meant for the Android app.

## Screen layout

- **Top left: the clock.** Shows the simulated date and time in your local time and in UTC, and the
  current state (for example *Running · Real time*, *Paused* or *Rewinding*). If the simulated date is
  outside 1800–2050, a warning says the positions are less reliable.
- **Top right: action buttons.**
  - 🔍 **Search**: search and browse objects.
  - **Display**: show or hide objects, labels, orbit lines, choose the distance scale and the language.
  - **Reset view**: return the camera to the default overview.
  - 🌐 **Sky View**: enter or leave Sky View.
  - ⓘ **About**: a short description and the texture credits.
- **Bottom: time controls.** See [Time controls](#time-controls).
- On the first launch, a short **Welcome** card explains the basic gestures. You can show it again with
  **Display → Show tips again**.

![Overview in portrait](images/overview-portrait.png)

## Moving around the view

| Action | Touch | Mouse |
| --- | --- | --- |
| Rotate (orbit) the camera | Drag with one finger | Drag with the left button |
| Zoom in / out | Pinch with two fingers | Scroll wheel |
| Move (pan) the view | Drag with two fingers | Drag with the right or middle button, or Shift + drag |
| Select an object and fly to it | Tap the object | Click the object |
| Zoom in on a spot | Double-tap empty space | Double-click empty space |
| Clear the selection | Tap empty space | Click empty space |

Tapping empty space also closes the info panel. Single taps are delayed by a fraction of a second so
that a double-tap is not mistaken for two single taps.

## Selecting objects

When you tap an object (a planet, moon, comet, spacecraft and so on), the camera flies to it and the
**info panel** opens. You can also select an object through **Search**.

In the info panel:

- **Follow** keeps the camera centred on the object as it and the camera move. The button reads
  **Following** while it is on; tap it again to stop.
- **Focus** flies the camera back to the selected object.
- The panel shows distances from the Sun and from Earth, the orbital period, the radius (for planets),
  and a short description. Notes explain how accurate the position of that kind of object is.
- The **×** button closes the panel.

In portrait mode the panel is a bottom sheet with three heights: a small peek, half height and full
height. Drag the handle at the top to resize it, swipe it down to close it, or tap the handle to step
between heights. In landscape mode it is a side panel on the right.

![Info panel for Jupiter](images/info-sheet-portrait.png)

## Time controls

The bar at the bottom controls the simulated time:

- **Play / Pause**: start or stop the flow of time.
- **Reverse time** (the ⏪ button): make time run backwards. Tap again to go forward.
- **Speed**: use the slider, the **−** and **+** buttons, or (in portrait) the labels under the slider.
  The steps are **1×** (real time), **1 h/s**, **1 d/s**, **1 wk/s**, **1 mo/s** and **1 yr/s**.
- **Now**: jump back to the current date and time.

![Overview in landscape](images/overview-landscape.png)

## Search and browse

Tap the 🔍 **Search** button.

- **Search:** start typing a name (for example "titan" or "voyager") or a type (for example "comet").
  Matching objects appear with their type. Tap one, or press Enter to pick the first match, to fly to it.
- **Browse:** with an empty search box, the panel lists categories: *Sun & planets*, *Dwarf planets*,
  the moons of each planet, *Asteroids*, *Comets*, *Meteor showers*, *Spacecraft* and
  *Earth satellites*. Tap a category to see its objects, and tap an object to fly to it.

If the object you pick belongs to a layer that is hidden, that layer is switched on automatically.

## Display options

Tap the **Display** button:

- **Objects:** show or hide *Moons*, *Asteroids*, *Comets*, *Dwarf planets*, *Spacecraft*,
  *Earth satellites*, *Belts*, *Meteor showers* and *Pluto*.
- **Labels:** show or hide labels for *Planets & Sun*, *Moons*, *Dwarf planets*,
  *Asteroids & comets* and *Spacecraft*. Labels are placed automatically so they avoid each other and
  the controls.
- **Orbits & scale:**
  - **Orbit lines** turns the orbit paths on or off.
  - **Compressed distances** keeps the inner planets readable while still showing the outer planets.
  - **True scale** uses distances proportional to the real ones.
- **Show tips again** brings back the welcome card.

## Language

The app starts in **English**. To change the language, open **Display** and choose one under
**Language**:

- **Auto (device language)** uses the phone's (or browser's) language if it is one of the supported
  languages, otherwise English.
- **English**, **Русский** (Russian), **עברית** (Hebrew), **Español** (Spanish), **Deutsch** (German),
  **Français** (French).

The choice is remembered on the device. The language applies to the whole interface: menus, buttons,
Sky View hints and readouts, the clock's date format, object names and types, and the names of
constellations and bright stars. With Hebrew the interface switches to a right-to-left layout.
The short descriptions in the info panel stay in English.

## Sky View

Sky View puts the camera at your position on Earth and looks in the direction your phone is pointing.
The Sun, Moon and planets appear where they are in the real sky at that moment, and the horizon,
compass points (N, NE, E, …) and an altitude/azimuth grid are drawn on top. The background stars are
the real stars of the night sky, sized by brightness. The readout shows the
altitude and azimuth the phone is aimed at.

![Sky View looking toward the Sun](images/sky-view-sun.png)

### Constellations

Sky View draws all 88 constellations as thin lines between their stars, with each constellation's
name (for example *Ursa Major* and *Ursa Minor*), and names 91 of the brightest stars, such as
Polaris, Sirius and Vega. Names follow the app language (see [Language](#language)); in English the
constellations use their Latin names. Labels are placed so they don't cover the planets or the
controls, and some are left out when the view is crowded.

![Sky View looking north: Ursa Major and Ursa Minor around Polaris](images/sky-view-constellations.png)

- **Turn constellations on or off:** tap the **Constellations** button (the icon of connected stars)
  in the Sky View panel. It is on by default, and the choice is remembered. The stars themselves
  stay visible either way.

- **Enter:** tap the 🌐 **Sky View** button in the top right.
- **Look around:** on a phone, just point the phone; the view follows its direction. If no orientation
  sensor is available (for example on a desktop computer), drag to look around. The status line under
  the readout says *Following phone direction* or *Drag to look*.
- **Look down:** when you aim below the horizon, the Earth is not drawn, so you can see the space on
  the other side of the planet.
- **Location:** the first time you enter Sky View, the app asks for permission to use your
  **approximate location**. It is used only to place the observer on Earth.
  - If you allow it, the status line shows *Your location* and the coordinates.
  - If you deny it, or location is unavailable, the **Observer location** panel opens so you can type a
    **Latitude** and **Longitude** in degrees (north and east are positive). It defaults to Jerusalem
    (31.77°, 35.21°). Tap **Use these coordinates**, **Jerusalem**, or **Use my location** to try the
    device location again.
  - The location button (pin icon) next to **Exit** reopens this panel at any time.
  - The chosen location is remembered on the device for next time.
- **Exit:** tap **Exit** in the Sky View panel, or the Sky View button again.

Positions in Sky View were checked against JPL Horizons for Jerusalem and agreed to within about 0.3°.

## Android app notes

- The Android status bar (clock, battery) and navigation bar stay visible; the app does not use
  full-screen or immersive mode.
- The app works fully offline.
- If the app crashes, the next launch shows a dialog with the crash report. The text can be selected;
  a screenshot of it helps when reporting the problem.

## Known limitations

- **Earth satellites are not live.** The ISS, Hubble and the satellite shells follow representative
  orbits, not real-time tracking data.
- **Star positions are J2000.** Precession since 2000 (about 0.4° by 2026) and atmospheric
  refraction are not applied, and the compass uses true north, not magnetic north.
- **Object descriptions stay in English** in every language.
- **Sky View always shows a dark sky.** There is no daytime sky colour, even when the Sun is up.
- **Links in About don't open.** Tapping the Solar System Scope or CC BY 4.0 links in the About panel
  does nothing in the Android app.
- **Label tap precision.** Tapping works on the objects themselves (within a small area around each
  one), not on their text labels. When a label has been moved aside to avoid overlap, tap the object,
  or use Search.
- **Approximate positions.** Planet positions use JPL's approximate elements (valid 1800–2050); moons
  of other planets, small bodies and spacecraft use approximate orbits or sampled tracks.
- Outside 1800–2050 the planet positions become less reliable; the clock shows a warning.
