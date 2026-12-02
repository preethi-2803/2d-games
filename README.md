# G1465 – Luthier Theodolite

A 2D side-view **Steampunk Acoustic Engineering Puzzle & Resource-Management** browser game rendered on an HTML5 Canvas (`1200x700`) with zero external dependencies.

Operate brass theodolites across workshop benches, fire laser viaducts across chasms through moving clockwork obstacles, route acoustic signals through soundboards and strings, and tune harmonic resonance—all while managing boiler pressure, string tension, time, and limited shots.

---

## Game Objective & Two-Step Gameplay Loop

Every bench challenges you to bridge a workshop chasm and energize a target acoustic node before time, shots, or boiler pressure run out:

1. **Step 1 — Aim & Lock the Laser Viaduct**
   - Aim the brass theodolite scope across the chasm toward the target node.
   - Time your shot through any sliding shutters or rotating gear gaps (and track moving target nodes).
   - Once a shot strikes the target node, the straight **laser viaduct locks** into place and remains anchored for the rest of the level.
2. **Step 2 — Route Acoustic Signals & Tune Resonance**
   - With the viaduct locked, acoustic waves propagate from the `emitter` through connected strings and active soundboards (`200–800 Hz`).
   - Use the **Resonance Tuner** dial (or keyboard/mouse-wheel tuning controls) to match the target frequency.
   - Keep `resonanceStrength` at or above the level's activation threshold continuously for **0.6 seconds** (`LOCK_DURATION = 0.6s`) while the acoustic path is unobstructed to complete the bench.

---

## Core Mechanics

### Strings & Soundboards
- **Acoustic Routing:** Signals travel from `emitter` along taut strings and active soundboards (`gain` attenuation) to the target node. Multi-hop benches attenuate the signal slightly at each board and string.
- **Offline / Decoy Boards:** Some benches include `OFFLINE` soundboards (`enabled: false`, `gain: 0`) connected to decoy strings; these carry zero signal and do not form valid routes.
- **HUD Path Feedback:** When the viaduct is locked but no signal reaches the target, the HUD clearly distinguishes between `WAITING FOR SHUTTER / GEAR`, `STRING SNAPPED — Vent to Recover`, and `NO ACOUSTIC PATH` (for disconnected routes).

### Frequency Tuning & Harmonic Resonance
- **Frequency Range:** `200.0–800.0 Hz`, displayed to `0.1 Hz` precision on the Resonance Tuner (`FREQ`, `TARGET`, and approach mismatch).
- **Resonance Calculation:** Within a target's configured `tolerance`, `frequencyMatch` scales linearly (`1 - mismatch / tolerance`). Combined resonance strength is `frequencyMatch * pathAttenuation`.
- **Sustained Lock-In:** Holding `resonanceStrength >= activationThreshold` fills the `0.6s` harmonic lock ring (`HOLD STEADY — LOCKING %`). If an obstacle blocks the path, a string snaps, or resonance drops below threshold, `lockProgress` resets immediately to `0`.

### Moving Targets, Shutters & Rotating Gears
- **Moving Targets:** Oscillate deterministically along `x`, `y`, or `both` axes. Once hit, a locked viaduct tracks the moving node dynamically.
- **Sliding Shutters:** Cycle open and closed along a guide rail (`OPEN` / `CLOSED`). Both laser shots and acoustic links passing through the closed zone are blocked whenever `openAmount < openThreshold`.
- **Rotating Gears:** Spin continuously and block laser rays or acoustic links crossing their radius unless the gear's safe sector wedge (`ALIGNED`) lines up with the reference angle.
- **Combined Timing Windows (Benches 07–10):** When both a gear and a shutter guard the path, both must be open/aligned simultaneously (`1.25s–1.31s` steady-state windows) to lock the viaduct and sustain the `0.60s` resonance hold.

### Boiler Pressure, Venting & String Tension
- **Boiler Pressure (`0–100%`):** Firing adds `fireSpike` pressure. Pressure cools passively whenever no beam is active, or cools much faster while holding **`V`** (`activeVentRate`). Active venting temporarily prevents firing while `V` is held.
- **Redline Overload:** Reaching `redlineThreshold` triggers a `CRITICAL REDLINE` countdown (`overloadDuration`). Failing to vent below redline in time causes **Game Over** (`BOILER OVERLOAD — Pressure Exceeded Redline`).
- **String Tension (`0–100%`):** When boiler pressure stays at or above `highPressureThreshold`, string tension rises; below it, tension decays:
  - **Above `45%` tension:** String acoustic transmission decays (`1.0` → `0.65` up to `70%`, dropping to `0.25` above `70%`).
  - **Above `blockThreshold` (`70%`):** Strings turn red (`(BLOCKING)`) and block laser firing rays.
  - **At `100%` tension:** Active strings snap (`snapRecoveryTime = 3.0s`), cutting acoustic signal to `0` until recovery lowers tension to `40%`.

### Time & Shot Limits
- **Countdown Timer (`60s–95s`):** Expiring time ends the run (`TIME EXPIRED — Workshop Cycle Ended`).
- **Shot Allowance (`3–6` shots):** Running out of shots before locking a viaduct automatically triggers **Game Over** (`OUT OF SHOTS — No Viaduct Locked`) after the final shot beam finishes. If your final shot successfully locks the viaduct, play continues so you can tune resonance and clear the bench.

---

## Playable Levels (All 10 Benches)

| # | Bench Name | Target Freq | Time / Shots | Main Challenges |
| :-: | --- | :-: | :-: | --- |
| **1** | **Bench 01 – Calibration Gap** | `440 Hz` | `75s` / `6` | Introduces aiming, locking a viaduct, basic pressure/tension, and resonance tuning (`±20 Hz` tolerance). |
| **2** | **Bench 02 – Narrow Aperture** | `520 Hz` | `60s` / `4` | Introduces a sliding shutter, vertically moving target, and an offline decoy board. |
| **3** | **Bench 03 – The Echo Chamber** | `610 Hz` | `65s` / `4` | Multi-hop soundboard routing (`sb-low → sb-high → sb-rx → node-1`) with a decoy branch and tight tuning margin. |
| **4** | **Bench 04 – The Clockwork Crossing** | `375 Hz` | `70s` / `4` | Introduces a rotating gear obstacle and a fast horizontally moving target (`±45 px`). |
| **5** | **Bench 05 – The Resonance Foundry** | `715 Hz` | `75s` / `3` | Combines a rotating gear, sliding shutter, `2`-axis moving target, `3`-shot limit, and `12 Hz` tolerance. |
| **6** | **Bench 06 – The Pressure Regulator** | `345 Hz` | `70s` / `3` | High fire spike (`48%` per shot), `80%` redline, `40%` tension threshold, and slow passive venting (`V` key essential). |
| **7** | **Bench 07 – The Pendulum Relay** | `665 Hz` | `75s` / `3` | Synchronized gear + shutter combined window (`~1.25s` cyclic), fast `2`-axis moving target, and `12 Hz` tolerance. |
| **8** | **Bench 08 – The Harmonic Network** | `485 Hz` | `80s` / `3` | Four-soundboard harmonic network with two decoys and combined gear + shutter gating (`~1.29s` cyclic). |
| **9** | **Bench 09 – The Grand Harmonic Engine** | `565 Hz` | `85s` / `3` | Four-board routing, vertical moving node, `38%` fire spike, `82%` redline, and combined gear + shutter gating (`~1.28s`). |
| **10** | **Bench 10 – The Luthier's Final Trial** | `295 Hz` | `95s` / `4` | Finale combining 4-board routing, two decoys, `2`-axis moving target, `82%` redline, and gear + shutter timing (`~1.31s`). |

---

## Controls

### Menus, Level Select & Achievements
| Screen | Input | Action |
| --- | --- | --- |
| **Main Menu** | `Enter`, `Space`, or click **NEW GAME** | Start from Bench 01 |
| **Main Menu** | `L` or click **LEVEL SELECT** | Open bench selection grid |
| **Main Menu** | `A` or click **ACHIEVEMENTS** | View workshop achievements |
| **Level Select** | `W` / `A` / `S` / `D` or Arrow Keys | Move selection highlight across the 5×2 bench grid |
| **Level Select** | `Enter`, `Space`, or click unlocked bench | Launch selected unlocked bench |
| **Level Select** | `Esc`, `B`, or click **BACK** | Return to Main Menu |
| **Level Select** | Click **RESET PROGRESS** → `Y` (or click **CONFIRM RESET**) | Confirm clearing all saved progress (`Esc`, `N`, or **CANCEL** aborts) |
| **Achievements** | `Esc`, `B`, or click **BACK** | Return to Main Menu |

### Gameplay — Step 1: Aiming & Firing (Before Viaduct Lock)
| Input | Action |
| --- | --- |
| **Mouse Move** | Aim the theodolite toward the cursor (updates when cursor is to the right of the emitter) |
| `A` / `D` or `ArrowLeft` / `ArrowRight` | Rotate aim angle continuously via keyboard |
| **Left Click** or `Space` | Fire laser viaduct (blocked while holding `V`, once locked, or with `0` shots left) |
| Hold `V` | Actively vent boiler pressure faster |

### Gameplay — Step 2: Frequency Tuning (After Viaduct Lock)
| Input | Action |
| --- | --- |
| **Left-Drag on Resonance Dial** (top-left) | Smooth frequency adjustment (`0.50 Hz/px` at 1:1 canvas scale; dragging continues cleanly if pointer moves outside the canvas) |
| **Mouse Wheel** | Adjust frequency by `±1 Hz` per notch (snapped to the nearest integer Hz) |
| `Q` / `E` | Coarse frequency tuning (`-5 Hz` / `+5 Hz` per press) |
| `Shift + Q` / `Shift + E` | Fine frequency tuning (`-1 Hz` / `+1 Hz`, snapped to the nearest integer Hz) |
| Hold `V` | Actively vent boiler pressure to keep string tension low |

### Pause & End Screens
| State | Input | Action |
| --- | --- | --- |
| **Playing** | `P` or `Esc` | Pause the game |
| **Paused** | `P` or `Esc` | Resume gameplay (`M` returns to Main Menu) |
| **Level Complete** | `Enter` or click **NEXT LEVEL** | Advance to next bench (`R` replays current bench; `M` returns to Menu) |
| **Game Completed** (Bench 10) | `R` / **REPLAY LEVEL 10**, `L` / **LEVEL SELECT**, `M` / `Esc` / **MAIN MENU** | Replay finale, browse benches, or return to Main Menu |
| **Game Over** | `R` / **RETRY**, `M` / **MAIN MENU** | Retry failed bench or return to Main Menu (`R` is disabled during active play) |

---

## Scoring, Stars, Achievements & Progression

### Score Breakdown
Upon completing a bench, `ProgressionSystem.calculateScore` computes a rounded non-negative integer score from 8 metrics:
- **Base Completion:** `500` default (`550` on Benches 03–04, `650` on Benches 05, `700`–`950` on Benches 06–10)
- **Time Bonus:** `timeRemaining × 10`
- **Shot Bonus:** `shotsRemaining × 120`
- **Tuning Accuracy:** `avgFrequencyMatch × 300`
- **Signal Strength:** `avgSignalStrength × 200`
- **Pressure Management:** `(1 - peakPressure / 100) × 200`
- **Tension Management:** `(1 - peakTension / 100) × 150`
- **Obstacle Mastery Bonus:** `obstacleMasteryBonus` (`250–400` on benches with shutters, gears, or moving targets)

### Star Ratings
Each bench awards `0` to `3` stars based on its configured `[1★, 2★, 3★]` `starThresholds` (up to `30 ★` total across all 10 benches).

### Achievements
1. **First Resonance** — Complete your first acoustic viaduct puzzle.
2. **Perfect Tuning** — Activate targets within `2 Hz` of exact resonance.
3. **Pressure Engineer** — Complete a level without entering critical redline.
4. **Resource Saver** — Complete a level with at least `2` shots remaining.
5. **Mechanical Master** — Solve a level with moving targets or obstacles.
6. **Three-Star Engineer** — Earn a `3`-star rating on any workshop bench.

### Sequential Progression & Persistence
- On a fresh save, **only Bench 01 is unlocked**.
- Completing each bench legitimately unlocks the next bench sequentially (`1 → 2 → ... → 10`); completing Bench 10 ends the campaign on the **Grand Luthier** (`GAME_COMPLETED`) screen (no Level 11).
- Progress persists automatically in browser `localStorage` under:
  - `g1465_luthier_theodolite_unlocked` (highest unlocked bench index)
  - `g1465_luthier_scores` (per-bench best score and best stars)
  - `g1465_luthier_achievements` (unlocked achievement IDs)

---

## Audio & Visual Feedback

- **Procedural Web Audio (`js/systems/audio.js`):** Synthesizes all SFX without external audio files (`click`, `aim`, `fire`, `vent`, `vibration`, `snap`, `resonance`, `complete`, `gameover`) plus cooldown-gated tuning pitch cues (`playTuningCue`), initialized automatically on the first mouse/keyboard gesture.
- **Current Audio / Settings Limitation:** Although `AudioSystem` internally implements `setMuted()` and `setVolume()`, **there is currently no in-game mute toggle, volume slider, or settings menu**. Audio can be muted or adjusted through your browser tab or OS mixer.
- **Canvas Feedback (`js/render/`):**
  - Dashed cyan sightline & brass reticle during aiming; timed laser flash & spark bursts on shot impact.
  - Standing acoustic waves pulsing along active viaducts, strings, and soundboards (`%` efficiency labels, `OFFLINE` markers, and red `X` indicators on blocked paths).
  - Rotating gear safe-sector highlights (`ALIGNED`), shutter gate rails (`OPEN` / `CLOSED`), moving target guide tracks, boiler steam particles, restrained screen shake, dynamic redline warning banners, and smooth end-overlay fade transitions.

---

## Pause, Retry, Replay & Progress Reset

- **Pause (`P` / `Esc`):** Freezes elapsed time, countdown timer, obstacle cycles, pressure/tension simulation, and input actions cleanly without losing state.
- **Retry / Replay (`R`):** Only active on `GAME_OVER`, `LEVEL_COMPLETE`, and `GAME_COMPLETED` overlays so pressing `R` during active play cannot cause an accidental reset.
- **Progress Reset:** In **Level Select**, click **RESET PROGRESS** to open a two-step confirmation dialog (`CONFIRM RESET (Y)` / `CANCEL (ESC / N)`). Confirming clears all three `localStorage` keys, wipes in-memory scores/stars/achievements, resets unlocked progression back to Bench 01 only, and reports a warning if browser storage blocks removal.

---

## Running Locally

Because the game uses native JavaScript ES Modules (`<script type="module" src="js/main.js">`), browsers block module loading when opening `index.html` directly via `file://`. Serve the project folder over a local HTTP server instead.

### Option 1: VS Code Live Server (Recommended)
1. Open the `2d games` project folder in Visual Studio Code.
2. Install the **Live Server** extension (`ritwickdey.LiveServer`) if not already installed.
3. Open [index.html](index.html) (or right-click it in the Explorer) and select **Open with Live Server** (or click **Go Live** in the bottom status bar).
4. Your browser will open `http://127.0.0.1:5500/index.html` (or the configured port).

### Option 2: Python HTTP Server
1. Open a terminal inside the `2d games` folder.
2. Start Python's built-in static server:
   ```bash
   python -m http.server 8080
   ```
   *(On some systems, use `python3 -m http.server 8080`.)*
3. Open `http://localhost:8080` in any modern desktop browser.

---

## Technologies Used

- **HTML5 (`<canvas>`)** — `1200x700` 2D rendering surface
- **CSS3** — Viewport centering, reset, and responsive canvas scaling
- **Vanilla JavaScript (ES Modules)** — Zero frameworks or third-party runtime dependencies
- **Web Audio API** — Procedural sound effects and tuning pitch synthesis
- **Web Storage API (`localStorage`)** — Local persistence of unlocked benches, best scores/stars, and achievements

---

## Project Structure

```text
2d games/
├── index.html                    # Canvas container (1200x700) and ES module entry point
├── README.md                     # Project documentation
├── css/
│   └── style.css                 # Page layout reset and steampunk frame styling
└── js/
    ├── main.js                   # DOMContentLoaded bootstrap for InputHandler & GameEngine
    ├── input.js                  # Normalized keyboard, mouse, out-of-canvas drag & wheel input
    ├── engine.js                 # Fixed-clamped RAF loop, game state machine & progression wiring
    ├── levels.js                 # Data-driven definitions for all 10 workshop benches
    ├── systems/
    │   ├── theodolite.js         # Scope angle clamping (right-side aim / keyboard) & fire trigger
    │   ├── viaduct.js            # Laser raycasting, obstacle/tension intersection & viaduct lock
    │   ├── obstacles.js          # Moving nodes, sliding shutters & rotating gear safe windows
    │   ├── resonance.js          # Acoustic wave graph propagation, tuning & 0.6s target lock-in
    │   ├── pressure.js           # Boiler firing spikes, passive/active venting & redline overload
    │   ├── tension.js            # High-pressure string tension, beam blocking & snap recovery
    │   ├── progression.js        # 8-metric score formula, 3-star thresholds & 6 achievements
    │   └── audio.js              # Procedural Web Audio API SFX & tuning cue synthesizer
    └── render/
        ├── renderer.js           # Main canvas coordinator, sightline, beam & UI screen overlays
        ├── workshop.js           # Benches, chasms, soundboards, waves, shutters, gears & rig
        ├── hud.js                # Pressure gauge, resonance dial, tension bar & resource counters
        └── effects.js            # Sparks, boiler steam, completion bursts, screen shake & fades
```
