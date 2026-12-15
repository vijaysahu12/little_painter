# Shooting Star — Mobile Game Implementation Specification

**Version:** 1.0 | **Target:** iOS and Android | **Audience:** Children aged 3–10

## 1. Instructions to Codex

Act as a senior mobile game engineer, Flutter architect, child-focused UX designer and QA engineer. Implement Shooting Star as a production-quality second game in the existing application, not a mockup or separate demo. Preserve the existing game and all unrelated functionality.

Before editing, inspect the repository, package manifests, routing, existing Games screen, design system, storage, localization, native platform settings and test infrastructure. Identify the actual framework and follow existing conventions. Flutter + Flame is the preferred architecture if the app is Flutter; if it is not, use the existing compatible mobile stack and document the decision. Do not migrate the application or introduce a backend merely for this feature. Check dependency compatibility with the installed SDK before adding packages. Do not modify signing credentials, publish builds, or overwrite unrelated changes.

Execute in phases, implementing and testing each phase. Do not stop at a plan. If a requirement cannot be completed, report it explicitly with evidence and remaining work. Do not claim tests or device checks that were not performed.

## 2. Approved product scope

- Games hub containing exactly two game entries: the existing game (retain its actual name) and Shooting Star.
- Portrait-first, offline-capable, one-finger space adventure with automatic magical energy bubbles, star collection and friendly characters.
- 100 playable levels across 10 worlds; three independently accessible skill tracks; six unlockable ships; Classic, Endless and Daily Challenge modes.
- No advertisements, ad SDKs, in-app purchases, subscriptions, real-money rewards, loot boxes, public rankings, chat, mandatory accounts or third-party analytics for the new game.
- Local progress, personal bests, deterministic earned rewards, English/Hindi voice guidance, parental controls, accessibility and child-safe design.
- All levels and features free. No internet dependency for core functionality. No artificial waiting or pressure to return.

## 3. Navigation and screens

Keep the existing navigation conventions. Introduce a Games hub if necessary, with two large illustrated cards and accessible labels. Preserve existing route compatibility and back navigation. Suggested route names are illustrative: `/games`, `/games/shooting-star`, `/games/shooting-star/levels`, `/games/shooting-star/play`, `/games/shooting-star/ships`, `/games/shooting-star/parents`.

Screens: hub; Shooting Star home (Play, modes, ships, parent zone); skill selection; world/level map; interactive tutorial; gameplay HUD (stars, objective, pause, lives only when appropriate); pause/resume; positive results with replay/next/home; ship collection; local achievements; parent dashboard. Use original friendly visual assets, large readable controls, safe-area layouts and scalable text. No dead-end screens or fake buttons. Preserve progress when leaving gameplay.

## 4. Skill tracks and controls

Age bands are recommendations, not eligibility restrictions. Let parents select any skill track without collecting a birth date. Children may switch tracks unless parent settings lock difficulty. Each track starts at its first level; older children need not finish beginner content.

| Parameter | Little Explorer (3–5) | Space Adventurer (6–7) | Galaxy Champion (8–10) |
| --- | --- | --- | --- |
| Levels | 1–30 | 31–60 | 61–100 |
| Controls | Drag horizontally; optional tap-to-move | Drag; optional tap-to-move | Drag; optional tap-to-move |
| Firing | Automatic | Automatic | Automatic |
| Targets | Very large, slow | Medium | Mixed sizes and patterns |
| Lives | Unlimited; no failure screen | 5 | 3 |
| Time pressure | None | Optional | Bounded timed challenges, optional relaxed assist |
| Obstacles | Minimal, forgiving | Moderate | Advanced but non-frightening |
| Typical level | 30–60 s | 1–2 min | 2–3 min |
| Voice guidance | Default on | Default on | Optional |

Use relative drag movement or a finger offset so the ship remains visible. Clamp movement to play bounds; ignore secondary touches. No mandatory multi-touch, reading, precise tapping, tilt, or manual firing. Pause via a large button. For younger children, collisions produce a gentle sparkle and brief recovery, not a loss. Use shape, icon and voice cues as well as color. Every objective must be achievable with the selected assist settings.

### Initial tuning (adjust after supervised playtesting)

Use logical game coordinates and delta-time movement. Express speeds in fractions of playfield height/width per second so behavior is consistent across screens. Initial falling speed ranges: beginner 0.10–0.18 heights/s, intermediate 0.18–0.30, advanced 0.25–0.45. Initial spawn intervals: 1.4–2.2 s, 0.9–1.5 s, 0.55–1.1 s respectively. Beginner targets approximately 14–20% of playfield width, intermediate 10–15%, advanced 7–13%; adjust hitboxes for forgiving play. Initial bubble firing interval 350 ms; cap active projectiles/entities. These are starting values, not validated child-development benchmarks.

## 5. Level catalog and progression

| Levels | World | Core objective |
| --- | --- | --- |
| 1–10 | Rainbow Galaxy | Match colors with redundant symbol cues |
| 11–20 | Shape Planet | Recognize shapes |
| 21–30 | Magic Stars | Count small groups of stars |
| 31–40 | Candy Universe | Hand-eye coordination |
| 41–50 | Dinosaur Planet | Match friendly objects |
| 51–60 | Ocean Galaxy | Recognize patterns |
| 61–70 | Robot World | Make simple choices |
| 71–80 | Mystery Planet | Remember short sequences |
| 81–90 | Cosmic Adventure | Solve simple logic challenges |
| 91–100 | Infinity Galaxy | Combine previously introduced skills |

Create 100 explicit, validated level definitions (data-driven, bundled locally). Within each world: introduce mechanic in level 1, practice in levels 2–4, mix in 5–7, consolidate in 8–9 and finish with a friendly guardian challenge in 10. Do not simply duplicate a level and increase speed. Guardian challenges use matching, collecting or clearing magical obstacles, never harm to characters. Stars transform into sparkles when hit; no frightening destruction.

Level definition fields: id, worldId, skillTrack, objectiveType, targetCount, targetTypes, spawnPattern, spawnInterval, speedRange, targetSizeRange, obstacleRules, assistBounds, optionalTimeLimit, rewards, tutorialKey, guardianRules, assetTheme. Validate unique IDs 1–100, reachable objectives, valid assets, nonnegative rewards and legal difficulty ranges. Unlock next level on completion within each track; allow replay of unlocked levels. No coin requirement to access levels. Save completion and best results separately for each level.

### Modes

- Classic: 100 curated levels with progression.
- Endless: untimed relaxed mode for younger children; optional skill challenge for older children; personal best only.
- Daily Challenge: locally generated deterministic challenge from local calendar date and track; optional, no streak loss, expiry pressure, notifications or penalty for missing a day. Prevent repeat reward claims for the same challenge ID. Core play remains offline.

## 6. Adaptive difficulty

Implement locally, within track-specific limits. Evaluate recent completed attempts using objective success, missed targets and obstacle contacts; never infer age, disability or intelligence. Suggested rule: after two difficult attempts enable assistance (larger hitboxes, slower targets, fewer obstacles, clearer cues); after three comfortable completions gently increase challenge within bounds. Use hysteresis to avoid oscillation. Never raise difficulty mid-level except explicitly designed gradual waves. Parent can disable adaptation and select relaxed mode. Beginner never loses lives. Provide skip/help option for repeated difficulty. Store only the minimum local state needed.

## 7. Scoring, rewards and ships

Initial scoring: regular star +10, special star +50, rare star +100. No negative scores. Points and coins are distinct. Suggested earned coin rewards: first level completion 50, first no-life-loss completion 100 bonus (age-appropriate equivalent for beginner), first guardian completion 250, daily challenge 200 once per day, 10 distinct levels completed 500 once per milestone, achievement 100–1,000 once. Replay may improve best score without repeatedly granting one-time rewards. Make all reward transactions idempotent; use atomic persistence. No purchases, random paid rewards, scarcity timers, or real value. Never require coins to recover in beginner mode or continue core levels.

Ships: Bubbles (default), Sparkle, Sunny, Dino, Turbo, Rainbow. All obtainable through transparent earned milestones or coins. Use gentle visual customization and modest optional abilities; no ship required to finish a level. Suggested unlock costs 0/250/500/750/1000/1500 coins, subject to playtesting. Clearly show progress. Power-ups: shield, gentle slow-motion, wider bubble beam, star magnet, bonus stars, speed assist, extra life (older tracks). Avoid flashing and excessive particles. Personal bests and achievements stay local. No public leaderboard.

## 8. Child UX, audio and accessibility

Create a friendly original visual identity: rounded ships, colorful planets, smiling stars, soft gradients and restrained particles. Use original or commercially licensed assets; keep an asset manifest with attribution and license. No copyrighted character imitation or unlicensed internet imagery. Use bundled vector/sprite assets with consistent style. No realistic weapons, gore, scary monsters, aggressive sounds or rapid flashing. Avoid text-heavy screens. Minimum interactive control target 48 logical pixels, with generous spacing; larger primary buttons for preschoolers. Support safe areas, text scaling, screen readers for menus and meaningful non-color cues during play. Provide reduced motion, mute, independent music/effects/voice controls and optional gentle haptics (off by default for younger children).

Bundle or otherwise provide offline English and Hindi instruction audio with verified pronunciation; use existing localization architecture. If recordings are unavailable, use a documented temporary offline-capable fallback and report missing final assets rather than silently relying on network TTS. Include text equivalents. Avoid requiring reading. Example prompts: “Slide your finger to guide your rocket!”, “Find the blue star with the circle!”, “Wonderful effort!”, “Ready for another adventure?” Hindi equivalents must be natural and reviewed. Pause/stop audio on lifecycle events. No microphone permissions.

## 9. Parents’ Zone

Protect with a genuine adult-level gate (existing suitable mechanism or a parent-created PIN with a safe setup/reset flow); do not use a trivial child-solvable gate. No external links or settings changes bypass the gate. Gate must not block a child's ability to exit or pause the game. Store PIN verifier securely, not plaintext; no account required. Do not present the gate as legal parental consent.

Settings: skill track, adaptation toggle, language, voice/music/effects, haptics, reduced motion, daily play limit (5/10/15/20/30 min or parent-selected unlimited), local activity summary, progress reset with confirmation. Default proposed 15-minute daily limit; parent can change. Track active gameplay only using monotonic elapsed time; persist accrued duration and handle local date changes, restarts and backgrounding. Enforce shared limit across the two games where compatible, without breaking existing game behavior. At limit, pause safely, save progress and show a friendly break screen; only parent can change limit. No automatic next-level start. Keep activity local; show minutes, completed levels, stars and optional weekly summary; no medical or educational assessment claims.

## 10. Architecture and persistence

For Flutter, use compatible Flame and audio packages, Flutter widgets for menus/overlays, and existing local storage abstraction (SQLite/Hive or equivalent). Keep gameplay independent of UI, persistence and networking. Example feature folders (adapt to repository):

```text
lib/features/games/
  hub/
  shared/{audio,accessibility,storage,parental_controls}/
  shooting_star/
    domain/{level_definition,progress,rewards,difficulty}/
    application/{game_session,progress_service,reward_service}/
    engine/{game,components,systems,input}/
    data/{level_repository,local_progress_repository}/
    presentation/{screens,overlays,widgets}/
assets/shooting_star/{sprites,audio,levels,localization}/
test/features/games/shooting_star/
```

Game loop: fixed-step simulation or bounded delta-time with deterministic test hooks; rendering decoupled from persistence. Use explicit states loading/tutorial/playing/paused/completed/results/disposed. Pool bullets and particles; bounded spawn counts; efficient collision detection; cancel timers/subscriptions and dispose audio/resources. No duplicate loops after navigation. Pause on app lifecycle interruption, reset delta on resume, require intentional resume where appropriate. Save at safe checkpoints, pause, completion and app background; support recovery without duplicate reward grants. No per-frame disk writes or network calls.

Data models: versioned GameProgress, LevelProgress, ShipInventory, CoinLedger (unique transaction ID), GamePreferences, DailyActivity, DailyChallengeProgress, AdaptiveState, and optional resumable checkpoint. Store anonymous local profile only, no names, DOB, contacts, IDs or telemetry. Isolate new storage keys/tables from existing game. Provide non-destructive schema migrations and recovery for corrupt data. Reset only selected game data unless parent explicitly requests broader reset. No new backend, Redis, cloud sync or Firebase SDK for this scope.

## 11. Privacy, safety and store readiness

The audience is children aged 3–10; review the entire application, including existing games and shared SDKs, before claiming child-directed compliance. Do not silently delete unrelated functionality; flag existing tracking, ad SDKs, permissions, external links, accounts or incompatible features as release blockers and propose remediation. New game must make no network calls by default, collect no personal information, and request no location, camera, microphone, contacts, advertising ID or unnecessary permission. Audit dependency manifests and actual network behavior. No external links in child flow, social features, push engagement reminders or manipulative reward mechanisms. Keep privacy policy accessible to parents. Prepare accurate store age rating, target audience, privacy labels/Data Safety disclosures, asset rights and actual gameplay screenshots. Verify current SDK/API requirements and applicable Apple/Google testing requirements at submission; do not assume approval.

Official references to verify at release:

- Apple App Review Guidelines: <https://developer.apple.com/app-store/review/guidelines/>
- Google Play Families Policy: <https://support.google.com/googleplay/android-developer/answer/9893335>
- Flutter games guidance: <https://flutter.dev/games>
- Flame documentation: <https://docs.flame-engine.org/>

## 12. Performance and device targets

- Target 60 FPS on supported devices; stable 30 FPS fallback for low-end devices; gameplay timing remains equivalent. Profile release builds, not debug mode. Record frame times, memory, loading and battery/thermal behavior during at least 20 minutes of representative gameplay.
- Target game entry under 2 seconds after initial asset load and incremental download size under 50 MB; measure rather than assert.
- Test small Android screens, budget Android devices, modern Android, supported older and newer iPhones, tablets where supported, notches, aspect ratios and orientation changes. Respect existing app orientation elsewhere. No clipped controls, audio overlap, input lag, memory growth or crashes. Target 99.9% crash-free sessions as a quality goal; do not add tracking to measure it. Use permitted QA and aggregate platform diagnostics if available.

## 13. Testing and acceptance criteria

Automated unit tests: level catalog and progression, seeded spawn logic, collision boundaries, scoring, one-time rewards, difficulty bounds, assist rules, daily challenge deduplication, pause/resume, screen-time accounting and migration/recovery. Widget tests: game hub two entries, original game navigation, skill selection, settings gate, level map, accessibility labels and results. Integration tests: complete representative levels from every world; validate all 100 definitions and use deterministic simulation to check reachability; restart/resume, offline mode, background/foreground, back navigation, app termination, reward persistence, reset, parental limit and switching games. Use mocked clock and seeded randomness for reproducibility. Test rapid repeated taps and lifecycle races.

Manual QA: play all 100 levels; verify both games in airplane mode; test every ship/power-up/mode and both languages; test real Android/iOS devices, audio interruptions, safe areas, reduced motion and screen time. Conduct supervised usability sessions with parent permission across ages 3–5, 6–7 and 8–10; no collection of identifying child data. Verify children can understand the initial tutorial and controls, younger children can play without reading, older children find challenge, and no repeated frustration occurs. Adjust tuning from observations. Do not claim educational efficacy or perfect accessibility without evidence.

Release gates: static analysis and applicable tests pass; existing game regression checks pass; builds succeed for both platforms or documented environment blockers exist; privacy audit completed; all assets licensed; no known critical/high-severity defects; actual device and supervised testing completed before production submission. Store review remains external and cannot be guaranteed.

## 14. Implementation sequence

1. Repository audit and baseline tests; record existing issues and framework decision.
2. Games hub integration and regression tests; independent game module and navigation.
3. Core engine, touch input, lifecycle, tutorial, first playable level and local persistence.
4. Full 100-level catalog, three tracks, adaptation, guardian challenges and all modes.
5. Ships, earned rewards, achievements, original assets, voice and accessibility.
6. Parent zone, daily limit, offline/privacy audit, migration and recovery.
7. Automated tests, physical-device profiling, supervised usability and release checklist.

## 15. Required final Codex report

Return: summary of implemented features; architecture and changed files; dependency changes and licenses; commands executed and actual test/build outputs; catalog validation (100 levels, 10 worlds, three tracks); performance measurements with device details; existing-game regression results; privacy audit findings; remaining bugs, placeholders, platform blockers and manual QA items; instructions to run the application and test both games. Do not mark the release ready until all mandatory external/manual checks are complete. Never publish or submit without explicit owner authorization.

**Owner decisions already made:** second game, mobile-first, ages 3–10, no advertising. **Working defaults from the design discussion:** free offline gameplay, no IAP, local-only data, 100 levels, three tracks, six ships, English/Hindi, parental controls. Numeric tuning, routes, storage and asset implementation are proposed engineering defaults and may be adapted to the actual repository with a documented rationale.
