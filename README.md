# Little Painter

A tap-to-colour game for small children (age 2-5). Pick a colour, tap a part of the picture, and it fills in.
28 pictures in four groups (Fruits, Animals, Birds, Cartoons), 18 colours, spoken picture and colour names,
no ads, no internet, no data collected.

## Layout

| Path | What it is |
|---|---|
| `android/` | Android Studio / Gradle project (package `com.littlepainter.kids`, min SDK 23, target SDK 36) |
| `android/app/src/main/assets/index.html` | The whole game: HTML + JS + SVG pictures, shown in a full-screen WebView |
| `android/app/src/main/java/.../MainActivity.java` | WebView host, text-to-speech bridge, back handling |
| `store/` | Play Store listing text, icon, feature graphic, screenshots |
| `docs/index.html` | Privacy policy (served by GitHub Pages) |
| `build_play.command` | macOS: builds `LittlePainter.aab` + `LittlePainter.apk` and installs on a connected phone |
| `install_on_phone.command` | macOS: installs `LittlePainter.apk` on a connected phone with adb |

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
