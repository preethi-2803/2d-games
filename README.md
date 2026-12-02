# G1465 – Luthier Theodolite

A 2D side-view **Steampunk Adventure Platformer & Acoustic Engineering Puzzle** browser game built on an HTML5 `<canvas>` (`1200x700`) with zero external dependencies.

Play as a trapped workshop engineer exploring ancient clockwork halls, jumping across broken bridges and moving lifts, avoiding spinning gears and steam pressure traps, repairing broken acoustic strings, tuning harmonic stations, and restoring the Grand Acoustic Machine across 10 handcrafted levels.

---

## Gameplay Loop

**Explore → Run → Jump → Collect → Repair & Tune → Activate Mechanisms → Unlock & Escape**

1. **Explore & Platform:** Navigate multi-screen steampunk workshop benches (`2000–3350px` wide) with smooth camera tracking, wooden lofts, broken bridges, moving lifts, and puzzle-revealed bridges.
2. **Collect & Repair:** Gather musical energy notes, hidden workshop relics, brass keys, and brass string coils to unlock key doors and repair snapped acoustic strings.
3. **Solve Acoustic & Mechanical Puzzles:** Time movements past rotating gears, cyclic steam traps (or shut them off via valves), and timed shutters, then synchronize **Harmonic Tuning Stations** (`200–800 Hz`) so acoustic waves flow through soundboards and strings to power doors, bridges, and hazard brakes.

---

## Playable Levels (All 10 Workshop Benches)

| # | Level Name | Time Limit | Core Objective & Challenge |
| :-: | --- | :-: | --- |
| **1** | **Level 1 – Workshop Awakening** | `120s` | Contextual movement/jump/interact onboarding, Brass Key, hidden relic, and Workshop Door. |
| **2** | **Level 2 – Broken Bridges** | `125s` | Staggered broken bridge gaps, upper rafters, Bridge Key, and hidden blueprint. |
| **3** | **Level 3 – Rotating Gears** | `130s` | Spinning gear hazards with alignment cues, high Cog Key shelf, and checkpoint pacing. |
| **4** | **Level 4 – Steam Factory** | `135s` | Cyclic steam pressure vents (warning gauge flicker + bursts) and interactive Cutoff Valve. |
| **5** | **Level 5 – Frequency Chamber** | `145s` | Interactive Tuning Station (`480 Hz`), acoustic soundboard propagation, locked door, and puzzle bridge. |
| **6** | **Level 6 – Moving Workshop** | `150s` | Horizontal shuttles, vertical lifts, dual-axis moving platforms carrying the player, and gear hazard. |
| **7** | **Level 7 – Shutter Escape** | `155s` | Timed shutters with closing warnings, Brass String Coil pickup, broken-string repair, and dual tuners (`560 Hz` / `640 Hz`). |
| **8** | **Level 8 – The Dark Workshop** | `165s` | Lantern-lit shadowy chambers (`isDark`), upper/lower exploration routes, two secret relics, steam/gear hazards, and bridge tuner (`390 Hz`). |
| **9** | **Level 9 – Acoustic Core** | `175s` | Moving shuttle, shutter, Harmonic Coil repair, decoy soundboard, and dual synchronized stations (`360 Hz` & `620 Hz`). |
| **10** | **Level 10 – The Final Machine** | `190s` | Multi-stage finale combining broken bridges, moving carrier, steam vents, spinning gears, Gold String Coil repair, Core Master Key, and dual core tuners (`440 Hz` & `690 Hz`). |

---

## Controls

### Desktop Keyboard & Mouse
| Context | Input | Action |
| --- | --- | --- |
| **Menus** | Click / `Enter` / `Space` / `L` / `A` / `Esc` | Start game, open Level Select, open Achievements, or go back |
| **Level Select** | `W`/`A`/`S`/`D` or Arrows + `Enter` | Navigate and start unlocked benches; `RESET PROGRESS` (`Y`/`N`) |
| **Platforming** | `A` / `D` or `ArrowLeft` / `ArrowRight` | Move engineer left / right |
| **Platforming** | `Space` | Jump (coyote time & jump buffer enabled; no mid-air double jump) |
| **World Objects** | `E` (when not tuning) or Tap | Repair broken string, turn valve, unlock door, or open nearby Tuning Station |
| **Tuning Station Open** | `Q` / `E` (`Shift` for `±1 Hz`), Mouse Wheel, or Drag Dial | Adjust frequency (`±5 Hz`, `±1 Hz` integer-snapped, or `0.50 Hz/px` smooth drag); `Space`/`Esc`/walk away exits |
| **HUD & Pause** | `P` / `Esc`, or top-right Pause & Speaker icons | Pause/Resume, Restart Bench (`R`), toggle Audio Mute, or Main Menu (`M`) |
| **End / Failure Screens** | `Enter` / `R` / `L` / `M` | Next Bench (`Enter`), Retry/Replay (`R`), Level Select (`L`), or Main Menu (`M`) |

*Note: Frequency adjustment via `Q`/`E` is only active while engaged at a Tuning Station so moving and jumping never cause accidental frequency changes.*

### Touch & Mobile Controls
- Responsive viewport scaling (`touch-action: none`).
- Automatically displays virtual on-screen **LEFT**, **RIGHT**, **USE**, and **JUMP** buttons on touch input.
- Supports **swipe-up** to jump and **direct tap** on nearby tuning stations, broken strings, valves, or buttons.

---

## Progression, Scoring & Persistence

- **Scoring (`ProgressionSystem`):** Combines base bench points, remaining time (`×8/s`), collected musical notes (`×90`), hidden relics (`×200`), activated mechanisms (`×150`), remaining health (`×140`), and tuning precision (`up to 250`).
- **Stars & Achievements:** `0–3` vector stars per bench (`starThresholds`), plus 6 achievements (`First Awakening`, `Perfect Tuning`, `Unbroken Engineer`, `Note Collector`, `Clockwork Survivor`, `Three-Star Engineer`).
- **Checkpoints & Respawn:** Activated workshop lantern pedestals save respawn positions; pit falls cost 1 heart and return you to the latest checkpoint until health reaches `0`.
- **Saved Progress (`localStorage`):** Preserves backwards-compatible keys `g1465_luthier_theodolite_unlocked`, `g1465_luthier_scores`, and `g1465_luthier_achievements`, with two-step **Reset Progress** confirmation in Level Select.

---

## Running Locally

Because the game uses native JavaScript ES Modules (`<script type="module" src="js/main.js">`), serve the folder via a local HTTP server rather than opening `index.html` over `file://`:

1. **VS Code Live Server:** Open the project folder, right-click `index.html`, and click **Open with Live Server** (or **Go Live**).
2. **Python HTTP Server:**
   ```bash
   python -m http.server 8080
   ```
   Then open `http://localhost:8080` in your browser.

---

## Project Structure

```text
2d games/
├── index.html                  # 1200x700 Canvas shell and ES module bootstrap
├── README.md                   # Project documentation
├── css/
│   └── style.css               # Responsive viewport centering and touch-safe styling
└── js/
    ├── main.js                 # Application startup
    ├── input.js                # Keyboard, mouse, out-of-canvas drag, wheel & touch controls
    ├── engine.js               # Game loop, camera, state machine, interactions & checkpoints
    ├── levels.js               # All 10 adventure platformer benches & puzzle configs
    ├── systems/
    │   ├── player.js           # Gravity, jumping, platform carrying, AABB collisions & health
    │   ├── obstacles.js        # Platforms, shutters, gears, cyclic steam traps & doors
    │   ├── resonance.js        # Tuning stations, string repair, soundboards & wave lock-in
    │   ├── progression.js      # Collectibles, scoring, 3-star ratings & achievements
    │   ├── audio.js            # Procedural Web Audio SFX, tuning cues & mute control
    │   ├── pressure.js         # Legacy boiler pressure module preserved in repository
    │   ├── tension.js          # Legacy string tension module preserved in repository
    │   ├── theodolite.js       # Legacy fixed-turret aiming module preserved in repository
    │   └── viaduct.js          # Legacy raycast viaduct module preserved in repository
    └── render/
        ├── renderer.js         # Parallax camera pass, HUD & vector-icon UI overlays
        ├── workshop.js         # Animated character, parallax layers, machines, traps & darkness
        ├── hud.js              # Vector health/collectibles/timer, tuner modal & touch buttons
        └── effects.js          # Steam plumes, sparks, dust, screen shake & overlay fades
```
