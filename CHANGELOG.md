# Changelog

All notable changes to Solar System Live.

## 1.1.1 (versionCode 3)

- Fixed a crash on launch on Android 11 and newer in 1.1. It was caused by calling
  `Window.getInsetsController()` before `setContentView()`, when the window has no decor view yet.
  The status and navigation bar styling now runs after `setContentView()` and uses the decor view's
  insets controller.
- Hardened startup: window and system-bar setup steps are wrapped so a failure cannot close the app,
  and if the WebView cannot be created an error screen shows the details.
- If the app crashes, the next launch shows the crash report in a dialog.

## 1.1 (versionCode 2)

- Redesigned the interface for phones: compact action buttons at the top, a time-control bar at the
  bottom, labels that no longer overlap the controls, and portrait and landscape layouts.
- Object details moved into a bottom sheet (a side panel in landscape) with **Follow** and **Focus**.
- Search with suggestions and a list of objects by category.
- Added **Sky View**: the camera stands at your location on Earth and follows the direction your phone
  points, using the orientation sensors and approximate location, with manual coordinate entry
  (Jerusalem by default). Looking down shows the space on the other side of the Earth.
- The Android status bar stays visible instead of being covered by the app.

## 1.0 (versionCode 1)

- Initial release: a real-time 3D solar system as a web app and an Android app, with textured planets,
  day/night lighting, moons, dwarf planets, asteroids, comets, spacecraft, representative Earth
  satellites, time controls, search and tap to fly to objects.
