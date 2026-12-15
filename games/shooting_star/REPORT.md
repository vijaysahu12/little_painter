# Shooting Star — implementation report (app version 2.8)

Spec: `Shooting_Star_Codex_Implementation.md`. Date: 15 Dec 2026.

## Framework decision

The app is not Flutter. It is one HTML/JS page (`android/app/src/main/assets/index.html`) shown in a
full-screen Android WebView and in an iOS SwiftUI + WKWebView wrapper that loads the same file.
As the spec allows, Shooting Star uses that existing stack (HTML menus + a canvas game engine) instead of
adding Flutter/Flame. No packages, SDKs, backend or network code were added.

The rest of the app stays locked to landscape. Shooting Star screens also turn upright (portrait): the page asks
the wrapper to allow rotation while a Shooting Star screen is showing (`Android.setOrientation`, iOS `orient`
message) and locks back to landscape when you leave. Sizes follow the short side of the screen, so both work.

After the first phone test: bubbles now reach only about half way up the screen and stars can't be popped until
they are fully in view below the goal bar, so children see each star falling before popping it.

## What changed

| File | Change |
|---|---|
| `android/app/src/main/assets/index.html` | Shooting Star added between `SS-*` markers; Games screen now has two cards (Colour Sort, Shooting Star); screen list, back button and start-up hooks; Colour Sort now respects the shared daily play limit |
| `android/.../MainActivity.java` | New `speakLang(text, lang, fallback)` (Hindi with English fallback) and `stopSpeech()`; tells the page on pause/resume; keeps English as the default voice |
| `ios/LittlePainter/LittlePainterApp.swift` | Same `speakLang` / `stopSpeech` bridge; tells the page when the app goes to the background and back |
| `android/app/build.gradle` | versionCode 10, versionName 2.8 |
| `ios/LittlePainter.xcodeproj/project.pbxproj` | Build 10, version 2.8 |
| `games/shooting_star/*` | Sources, build script, tests, this report |

## Tests actually run (cloud workspace, Node 22 + headless Chrome 158)

`node games/shooting_star/tests/ss_core.test.js android/app/src/main/assets/index.html` → **35 passed, 0 failed** (portrait playfields included):
catalog (100 levels, ids 1–100, 10 worlds × 10, guardians, track ranges, no two levels identical),
a bot completes every level on 3 seeds at 800×370, plus samples at 640×360 and 1024×700, and every guardian in
relaxed mode; deterministic seeded spawning; collisions; scoring (10/50/100, never negative); no lives lost in
Little Explorer; lives and timed endings for older tracks; bounded entities over 4 minutes of Endless; assist bounds;
one-time rewards and milestones; replay best score; unlocks; ships; daily challenge determinism and once-per-day
reward; trophies; adaptive rules with hysteresis and help/skip; screen-time accounting; save migration and
corrupt-data recovery; PIN hashing (SHA-256 test vector); Hindi + English prompt for every level.

`python3 games/shooting_star/tests/browser_check.py …` (headless Chrome, 800×370 landscape, touch) → **no JS errors**:
two game cards; Colour Sort level opens and back works (regression); track pick → map → tutorial (drag) →
level 1 played to a 3-star result; 10 sample levels across all worlds drawn; guardian cloud phase; pause;
app-background pauses the game; ships; trophies; Parents' Zone set-up (grown-up question + PIN, stored hashed);
5-minute limit shows the break screen and also blocks Colour Sort; Hindi menus and prompts; re-entering a level
5 times leaves one game loop; live resize to a 1024×768 tablet.
Extra check: Hindi prompts go to `Android.speakLang(..., 'hi-IN', English)`, and speech stops on pause.

`MainActivity.java` compiled with `javac` against stub Android classes (syntax/type check only).

## Not done / needs you

* **Not built or run on a phone yet.** Gradle and Xcode builds, install, and 20-minute profiling on real devices
  still need to happen on the Mac. No FPS, memory, battery or size figures have been measured.
* Swift change was not compiled here (no Swift compiler in the workspace). Xcode will confirm it.
* Hindi voice relies on the phone's own Hindi text-to-speech (no recorded audio). If a phone has no Hindi voice,
  it speaks the English line. The Hindi wording should be checked by a native speaker.
* Parents' Zone screens are in English only (children's screens and voice are bilingual).
* Supervised play-testing with children (ages 3–5, 6–7, 8–10) has not happened; tuning numbers are starting values.
* All 100 levels were played by the test bot, not by a person.
* Store listing: update screenshots and description to mention the second game; Data Safety / privacy labels
  stay "no data collected" since nothing new is collected or sent.
* The rest of the app was not re-audited beyond what the earlier store work covered; no ads, trackers or
  network permissions were found in the manifest (only VIBRATE).
