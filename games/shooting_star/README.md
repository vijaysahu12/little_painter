# Shooting Star (second game under Games)

A one-finger space game for ages 3–10. Slide to steer the rocket; it blows bubbles by itself.
Pop the stars the friendly voice asks for. Offline, no ads, no purchases, no accounts, no tracking.

## Where the code lives

The app is one shared `android/app/src/main/assets/index.html` (Android WebView + iOS WKWebView),
so Shooting Star is built into that file. These are the editable sources:

| File | What it is |
|---|---|
| `core.js` | Pure game logic, no screen code: 100 levels, 3 tracks, objectives, simulation, coins ledger, ships, trophies, daily challenge, adaptive difficulty, play-time accounting, PIN hashing, save-data migration |
| `ui.js` | Screens, canvas drawing, touch, voice (English/Hindi), music, Parents' Zone, break screen |
| `ui.css`, `ui.html` | Styles and screen markup |
| `build.py` | Copies the four files above into `index.html` between `SS-*-BEGIN/END` markers. Safe to re-run |
| `tests/ss_core.test.js` | 34 automated checks; reads the code straight out of `index.html` |
| `tests/browser_check.py` | Headless Chrome walk-through of every screen with screenshots |

After editing anything here:

```
python3 games/shooting_star/build.py android/app/src/main/assets/index.html
node games/shooting_star/tests/ss_core.test.js android/app/src/main/assets/index.html
```

## Game design in short

* Tracks (ages are a guide, parents can pick any): Little Explorer levels 1–30 (no lives, no timers),
  Space Adventurer 31–60 (5 lives, time limit only as a bonus), Galaxy Champion 61–100 (3 lives, some timed levels).
* 10 worlds × 10 levels: colours with symbols, shapes, counting, candy catching, dino matching, ocean patterns,
  robot choices, memory sequences, number logic, and a mixed final galaxy. Level 10 of each world helps a friendly
  guardian by clearing magic clouds. Nothing is ever destroyed; stars turn into sparkles.
* Modes: Classic (100 levels), Endless (relaxed, or with lives for older kids; personal best only), Today's challenge
  (made from the date, 200 coins once per day, no streaks, no reminders).
* Coins are earned only, each reward has a unique id and is paid once. Six ships (0/250/500/750/1000/1500 coins).
* Adaptive help: two hard tries in a row make the track easier (slower, bigger hit area, fewer clouds); three easy
  wins make it a little harder, always inside the track's limits. After 3 hard tries on one level the child is offered
  "Make it easier" or "Skip".
* Parents' Zone: grown-up question in words, then a 4-digit PIN (stored as a salted hash). Settings: track, lock track,
  adaptation, relaxed mode, English/Hindi voice, voice/music/effects, vibration, reduced motion, daily play limit
  (default 15 min, shared with Colour Sort), last 7 days, progress reset.

Numbers like speeds and sizes are starting values, to be tuned after watching children play.

## Assets

No image, sound or font files were added. Every picture (rocket, stars, shapes, clouds, planets) is drawn in code,
sounds are generated with Web Audio, voice uses the phone's built-in text-to-speech, and pictures such as 🦕 🍎 🐟
are the phone's own emoji font. Nothing comes from outside sources, so there is nothing extra to license.
