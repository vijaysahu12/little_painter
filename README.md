# Little Painter

A tap-to-colour game for small children (age 2-5). Pick a colour, tap a part of the picture, and it fills in.
28 pictures in four groups (Fruits, Animals, Birds, Cartoons), 18 colours, spoken picture and colour names,
no ads, no internet, no data collected.

## Layout

| Path | What it is |
|---|---|
| `android/` | Android Studio / Gradle project (package `com.littlepainter.kids`, min SDK 24, target SDK 36) |
| `android/app/src/main/assets/index.html` | The whole game: HTML + JS + SVG pictures, shown in a full-screen WebView |
| `android/app/src/main/java/.../MainActivity.java` | WebView host, text-to-speech bridge (English + Hindi), back handling, pause on background |
| `ios/` | iOS SwiftUI + WKWebView wrapper that loads the same `index.html` |
| `modules/` | Source for Back, settings, homework and lessons (built into `index.html` by `tools/build.py`) |
| `content_src/` | Lesson files, one JSON per topic (built into `assets/content/` by `tools/build_content.py`) |
| `tests/` | `node --test tests/*.test.js` |
| `games/shooting_star/` | Source, tests and build script for the Shooting Star game (built into `index.html`; see its README) |
| `store/` | Play Store listing text, icon, feature graphic, screenshots |
| `docs/index.html` | Privacy policy (served by GitHub Pages) |
| `build_play.command` | macOS: builds `LittlePainter.aab` + `LittlePainter.apk` and installs on a connected phone |
| `install_on_phone.command` | macOS: installs `LittlePainter.apk` on a connected phone with adb |

## Games

Under **Games** there are two games: **Colour Sort** (50 levels) and **Shooting Star** (100 levels, three skill tracks,
Endless and daily modes, ships, Parents' Zone with a daily play limit). See `games/shooting_star/README.md`.

## Build

Open `android/` in Android Studio, or run `./gradlew bundleRelease assembleRelease` inside it.
`android/local.properties` must point at your Android SDK (`sdk.dir=...`).

Release signing reads `keystore.properties` in the repo root (not committed):

```
storeFile=littlepainter.keystore
storePassword=...
keyAlias=...
keyPassword=...
```

Without that file the release build is left unsigned.

## Adding a picture

Add one entry to the `PICS` list in `index.html`. Shapes without a class can be coloured;
shapes wrapped in `S(...)` are background scenery; `xl` / `xf` / `xw` classes are outline details.

## Changing modules or lessons

    python3 tools/build_content.py   # after editing content_src/
    python3 tools/build.py           # after editing modules/ or games/shooting_star/
    node --test tests/*.test.js

Never edit between the `BEGIN` and `END` markers in `index.html`; the build overwrites it.
