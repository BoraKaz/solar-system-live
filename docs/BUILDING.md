# Building Solar System Live

The project has two build steps:

1. **Web bundle:** `build-web.sh` compiles the React/TypeScript source in `web-src/` into
   `web-src/www/app.js` and copies it, with `index.html`, into `project/assets/www/`.
2. **Android APK:** `build.sh` packages `project/` into an APK using the Android SDK command-line
   tools directly (aapt2, javac, d8, zipalign, apksigner). There is no Gradle.

The built web files are committed, so you only need step 1 if you change the web source.

## Prerequisites

| Tool | Used for | Version used for 1.1.1 |
| --- | --- | --- |
| Node.js | Running esbuild | 24.x (any current LTS should work) |
| esbuild | Bundling the web app | 0.28.2 |
| React / react-dom | UI library, bundled into `app.js` | 18.3.1 |
| JDK (`javac`) | Compiling the Java code (compiled as Java 8) | OpenJDK 21 |
| Android SDK build-tools | aapt2, d8, zipalign, apksigner | 35.0.0 |
| Android SDK platform | `android.jar` | android-35 |
| `zip` | Adding `classes.dex` to the APK | any |
| Android SDK platform-tools (optional) | `adb` to install and test | any recent |

Install the SDK packages with the Android SDK command-line tools, for example:

```sh
sdkmanager "build-tools;35.0.0" "platforms;android-35" "platform-tools"
```

## 1. Build the web bundle

From the repository root:

```sh
npm install esbuild react@18 react-dom@18
./build-web.sh
```

`build-web.sh` runs:

```sh
esbuild web-src/main.tsx --bundle --minify --format=iife --target=es2019 \
  --alias:grok/canvas=./web-src/shim.ts --define:process.env.NODE_ENV='"production"' \
  --outfile=web-src/www/app.js
```

and then copies `web-src/www/index.html` and `web-src/www/app.js` to `project/assets/www/`.

- The source imports React through a module named `grok/canvas`. `web-src/shim.ts` provides that
  module from plain React, so the same source builds outside its original environment.
- If `esbuild` is not on your `PATH`, point to it: `ESBUILD=/path/to/esbuild ./build-web.sh`.
- The repository contains a `web-src/node_modules` symlink that points outside the repository. If it
  does not resolve on your machine, remove it and let `npm install` create a normal
  `node_modules` folder.
- To try the web app, open `web-src/www/index.html` in a browser.

## 2. Build the Android APK

```sh
SDK=/path/to/android-sdk ./build.sh
```

`build.sh` looks for the SDK in `$SDK`, or in `$HOME/android-sdk` if `SDK` is not set. You can also
override the versions with `BT_VERSION` (default `35.0.0`) and `PLATFORM` (default `android-35`).

What the script does:

1. `aapt2 compile` compiles the resources in `project/res/`.
2. `aapt2 link` links them with `project/AndroidManifest.xml` and the assets in `project/assets/`,
   producing `base.apk` and the generated `R.java` (min SDK 24, target SDK 35).
3. `javac -source 8 -target 8` compiles `project/src/**/*.java`.
4. `d8` converts the classes to `classes.dex`, which `zip` adds to the APK.
5. `zipalign` aligns the APK.
6. `apksigner` signs it if a keystore is available (see below).

Output:

- `SolarSystemLive.apk` in the repository root, if signed.
- `SolarSystemLive-unsigned.apk`, if no keystore was found.

Temporary files go to `work/`, which is recreated on every build.

## Signing

Android only installs an update over an existing installation if the new APK is signed with the same
key. To update an installed copy of a released version, sign with the same key that signed it.

The release keystore is **not** in this repository and must be kept private. `build.sh` signs the APK
when both the keystore and its password file exist. Defaults:

| Setting | Environment variable | Default |
| --- | --- | --- |
| Keystore file | `KS` | `keystore/solarsystemlive.jks` |
| File containing the keystore password | `KS_PASS_FILE` | `keystore/keystore-password.txt` |
| Key alias | `KS_ALIAS` | `solarsystemlive` |

The password is also used as the key password.

To use your own key, create a keystore and point the variables at it:

```sh
keytool -genkeypair -v -keystore my-release.jks -alias solarsystemlive \
  -keyalg RSA -keysize 2048 -validity 10000
printf '%s' 'your-password' > my-password.txt

KS=$PWD/my-release.jks KS_PASS_FILE=$PWD/my-password.txt KS_ALIAS=solarsystemlive \
  SDK=/path/to/android-sdk ./build.sh
```

Without a keystore, the script writes the unsigned, zipaligned `SolarSystemLive-unsigned.apk`. You can
sign it later yourself:

```sh
apksigner sign --ks my-release.jks --out SolarSystemLive.apk SolarSystemLive-unsigned.apk
apksigner verify --print-certs SolarSystemLive.apk
```

`.gitignore` excludes `keystore/`, `*.jks`, `*.keystore`, files with "password" in the name and
`*.apk`, so signing files and build output are not committed by accident. Still check
`git status` before committing.

## Installing with adb

```sh
adb install -r SolarSystemLive.apk      # install, or update an existing install signed with the same key
adb shell am start -n com.boriskats.solarsystem/.MainActivity
adb logcat -s SolarSystemLive           # app log messages
```

If `adb install` fails with a signature mismatch, the installed copy was signed with a different key;
uninstall it first (`adb uninstall com.boriskats.solarsystem`), which also removes its data.

## Versioning

The version is set in `project/AndroidManifest.xml`:

```xml
<manifest ...
    android:versionCode="3"
    android:versionName="1.1.1">
```

- `versionCode` is an integer that must increase with every release.
- `versionName` is the version shown to users.

For a new release, bump both, rebuild the web bundle if the web source changed, build and sign the
APK, and add an entry to [CHANGELOG.md](../CHANGELOG.md).
