# Granary Thermopile

A 2D industrial adventure game built with HTML5, CSS3, JavaScript, and HTML5 Canvas.

## Project Structure

```text
Granary-Thermopile/
  index.html
  style.css
  game.js
  assets/
  README.md
```

- `index.html` — Entry HTML5 document hosting the responsive canvas viewport and Main Menu / sub-screen UI layers.
- `style.css` — CSS3 industrial styling, smooth hover sweep/elevation animations, level card states, and responsive 16:9 scaling.
- `game.js` — Core engine (`InputManager`, `GameState`, `EnvironmentScene`, `Renderer`, `MenuController`, `AudioFeedback`, and `Game`).
- `assets/` — Reserved directory for future sprites, tilemaps, audio, and fonts.
- `README.md` — Project documentation and architecture overview.

## Running the Game

1. Open `Granary-Thermopile/index.html` directly in any modern desktop web browser (Chrome, Edge, Firefox, Safari) — no build tools or dependencies required.
2. Or serve the `Granary-Thermopile/` directory with any local static web server (for example: `python -m http.server 8000` or VS Code Live Server) and open `http://localhost:8000`.

## How to Play

1. Click **Play Game** on the Main Menu to start **Level 1: THE FIRST SPARK**, or choose any unlocked sector in **Level Selection**.
2. Move and jump across terraced silo decks and grain chutes using `WASD` / Arrow keys and `Space` (`S` / `Down` to drop through elevated terraces).
3. Stand near a glowing orange **Cooling Ember** and press `E` to fire a heat pulse. Note: a **direct** ember pulse cannot charge a thermopile — it must rebound off at least one angled **Bumper Wall**!
4. Rotate **Bumper Walls** (`Q` / `E`, `Tab` to cycle, or click-drag / scroll with the mouse) and align **Thermopiles** (`Z` / `C`, `1`–`3`, or drag) until every required array reaches `100%`.
5. Avoid stationary and moving red-striped **Clogged Auger Hoppers** (contact costs 1 of your 3 lives and respawns you safely; losing all 3 lives ends the attempt with instant Retry).
6. Once all required Thermopile arrays are charged, walk into the unlocked **Auxiliary Door** to unlock the next level (progress, best scores, stars, rewards, and audio settings save automatically in `localStorage`). Clear all 7 levels and 20 gameplay phases to enter `VAULT-GATE` and earn the **"GRANARY MASTER!"** victory!

## Main Menu & Progression Features

- **Main Menu (`GRANARY THERMOPILE`)**: Rendered over the live animated granary elevator backdrop with smooth metallic sheen and elevation hover animations across **Play Game**, **Level Selection**, **How to Play**, **Settings**, and **Credits**.
- **7-Level Progression**:
  - `Play Game` launches **Level 1: THE FIRST SPARK** (`Beginner` tutorial) — a calm, beginner-friendly grain elevator room (no moving auger hoppers/conveyors) featuring 3 guided phases: *Granary Exploration*, *Cooling Ember Discovery*, and *Basic Thermopile Alignment*, with 1 Cooling Ember, 1 Angled Bumper Wall, 1 Thermopile Array, and 1 Auxiliary Door.
  - **Level 2: THE REBOUND CHALLENGE** (`Beginner`) — a multi-chute industrial grain storage room featuring Phases 4–6 (*First Energy Rebound*, *Precision Alignment*, *Auxiliary Door Activation*), 3 rotatable angled bumper walls, a longer 2-rebound energy path, and incorrect-reflection visual hints.
  - **Level 3: THE SILO PASSAGE** (`Easy`) — a larger terraced grain elevator with 5 terraced platforms, 5 grain chute structures, 4 angled bumper walls, dual Thermopile arrays (`TP-1` & `TP-2`) with separate charging meters and complete/incomplete indicators, and Phases 7–9 (*Terraced Chute Navigation*, *Multiple Bumper Walls*, *Dual Thermopile Collection*).
  - **Level 4: THE HOPPER HAZARD** (`Easy`) — introduces stationary `CloggedHopper` hazard obstacles with caution stripes, jammed auger blades, proximity danger alerts, collision detection with damage & safe respawn, Phases 10–12 (*Clogged Auger Introduction*, *Hopper Avoidance*, *Safe Energy Collection*), and dual-thermopile exit `EXIT-04`.
  - **Level 5: THE MOVING MACHINERY** (`Moderate`) — introduces cycling moving `CloggedHopper` rail hazards with pre-movement warning strobe/chevron animations, smooth cosine-eased patrol cycles, timing-based energy redirection past a moving barrier, 3 Cooling Embers, 6 angled bumper walls, 3 Thermopile arrays (`TP-1`, `TP-2`, `TP-3`), and Phases 13–15 (*Cycling Auger Hoppers*, *Timed Energy Rebounds*, *Multi-Point Thermopile Activation*).
  - **Level 6: THE THERMAL MAZE** (`Moderate`) — visually distinct furnace-slate labyrinth with central baffle pillar, 6 terraced platforms, 4 grain chutes, 6 energy pipes, 2 moving clogged hoppers, 3 Cooling Embers, 7 angled bumper walls, sequential thermopile unlocking (`TP-1` → `TP-2` → final 3-bounce `TP-3`), and Phases 16–18 (*Complex Bumper Arrangements*, *Multiple Cooling Embers*, *Precision Door Unlocking*).
  - **Level 7: THE FINAL HARVEST** (`Final Challenge`) — dramatic sunset finale combining all mechanics: 5 storage platforms, 4 grain chutes, 3 moving hoppers (including a timed pulse barrier), 3 Embers, 7 angled bumper walls, sequential + 3-bounce energy circuits (`TP-1` → timed `TP-2` → 3-bounce `TP-3`), the large `VAULT-GATE` (`78×118`), Phases 19–20 (*Ultimate Thermopile Challenge*, *Final Auxiliary Door*), and the **"GRANARY MASTER!"** victory screen with total score, completed levels, and congratulatory message.
  - **Level Selection** displays 7 distinct sector cards with difficulty labels and clear `LOCKED`, `UNLOCKED`, and `CLEARED` states.
  - Only Level 1 starts unlocked; completing each level unlocks the next sequential level (persisted in `localStorage`).
- **Player Character (`Player`)**: 2D industrial explorer wearing a safety helmet with headlamp, denim coveralls over a work shirt, steel-toed boots, and a utility backpack; features smooth horizontal acceleration/deceleration, gravity, responsive jumping (coyote time & jump buffering), and idle/walk/jump/land animations.
- **Platform & Collision System (`CollisionUtils` & `EnvironmentScene.getColliders()`)**: Separated-axis AABB, one-way platform, sloped grain chute, and platform edge detection across solid ground (`Main Granary Floor`), industrial walls (outer hall walls, ceiling truss, `Silo-01`, `Silo-02`), terraced storage floors, elevated conveyor/pedestal platforms, and sloped grain chutes.
- **Cooling Ember & Silo-Chute Thermopile System (`CoolingEmber`, `EnergyPulse`, `BumperWall`, `Thermopile`)**:
  - **Cooling Embers**: Glowing orange ember sources with status rings, interactive `[E]` activation, spark particles, and visible energy trails.
  - **Silo-Chute Thermopiles**: Multiple reusable `Thermopile` arrays positioned along silo chutes and the central elevator shaft with `inactive`, `charging`, and `fully_charged` states, individual charging percentages (`0%`–`100%`), glowing charge animations, and keyboard (`Q`/`C`, `1`–`3`) + mouse (click/drag/wheel) alignment controls.
  - **Angled Bumper Wall Reflection System (`ReflectionUtils` & `BumperWall`)**:
  - Rotatable angled bumper walls controlled via **Q** / **E** (with **Tab** to cycle) or direct **mouse dragging** / scroll wheel.
  - Specular normal reflection (`ReflectionUtils.reflectCircleFromOBB`) supporting multiple successive rebounds, recoil/ripple rebound animations, glowing energy trails, and live valid/invalid path tracing (`ReflectionUtils.traceEnergyPath`).
  - Solid walls (`ReflectionUtils.reflectCircleFromAABB`) block and reflect energy without counting as angled bumper rebounds; direct ember pulses never charge thermopiles.
- **Auxiliary Door Unlocking System (`AuxiliaryDoor`)**:
  - Each level configures one or two reusable metallic auxiliary doors (`LEVELS[i].doors`) connected to specific required `Thermopile` arrays.
  - Doors start locked, display live charging progress and linked thermopile LEDs, animate open with sliding blast shutters and glowing portal beacons once required arrays reach `100%`, and trigger level completion (unlocking the next level) when entered.
- **Complete Heads-Up Display (HUD) & Rewards**:
  - Top HUD module sits inside the `y = 8..102` ceiling truss zone (`minY = 112`) and bottom objective banner inside `y = 656..704` (`floorY = 608`) so no gameplay object is ever covered.
  - Displays current level & 7-sector progress pips, current gameplay phase (`1–20`), live player score with floating score popups, animated energy collected progress bar (`kJ` & `%`), individual thermopile percentages & activation state LEDs (`IDLE`, `CHG⚡`, `ON ✓`, `WAIT`), player lives (`3/3` with Out-of-Lives retry modal), level completion status badge, and clickable **Pause (`P`)** / **Restart (`R`)** buttons.
  - Level completion screen awards rank stars (`★`), score reward breakdown, and sector reward badges persisted alongside unlocked levels & best scores in `localStorage`.
- **Audio, Animations & Game States**:
  - Procedural Web Audio soundtrack & full SFX suite (walking footsteps, jump, land, ember ignition, bumper rebounds, thermopile charge/activation, hopper warning/movement, door unlock, hazard damage, and level/grand-victory fanfares) with independent **Background Music** and **Sound Effects** toggles in Settings.
  - Polished visual animations (ember shimmer glow, energy pulse trails, dual-ring bumper reflection bursts, orbiting thermopile charge plasma arcs, doorway portal shimmer, rolling hopper wheels, explorer locomotion dust, and smooth screen transition wipes) across all 7 game states (Main Menu, Level Selection, Playing, Paused, Level Completed, Game Over, and Final Victory).
- **Settings & Persistence**: Adjustable master volume, background music toggle, sound effects toggle, atmospheric dust/sparks toggle, debug telemetry toggle, and progress reset, persisted in `localStorage`.

## Controls

- `A` `D` or `Left` `Right` Arrows: Move Left / Right
- `W` / `Up` Arrow / `Space`: Jump
- `S` / `Down` Arrow: Drop Through Terraced Platform
- `E` (near Cooling Ember): Activate Ember & Launch Energy Pulse
- `Q` / `E` (or `Tab` + Mouse Drag / Wheel): Select & Rotate Angled Bumper Walls
- `Z` / `C` (or `1`–`3` + Mouse Drag / Wheel): Align Thermopile Intake Angle
- `F` (near Central Core): Stabilize Core & Complete Level
- `P` or `Esc`: Pause / Return to Menu
- `R`: Restart Current Level
- `` ` `` (Backquote): Toggle Debug Telemetry Overlay
