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

Open `Granary-Thermopile/index.html` directly in any modern web browser without a build step, or serve the `Granary-Thermopile/` folder via any static HTTP server.

## Main Menu & Progression Features

- **Main Menu (`GRANARY THERMOPILE`)**: Rendered over the live animated granary elevator backdrop with smooth metallic sheen and elevation hover animations across **Play Game**, **Level Selection**, **How to Play**, **Settings**, and **Credits**.
- **7-Level Progression**:
  - `Play Game` launches **Level 1** (`Outer Silo Intake`).
  - **Level Selection** displays 7 distinct sector cards with clear `LOCKED`, `UNLOCKED`, and `CLEARED` states.
  - Only Level 1 starts unlocked; completing each level unlocks the next sequential level (persisted in `localStorage`).
- **Settings & Audio**: Adjustable master volume, UI sound effects (`AudioFeedback`), atmospheric dust/sparks toggle, debug telemetry toggle, and progress reset.

## Controls

- `W` `A` `S` `D` or `Arrow Keys`: Move Explorer
- `E` (near the central Thermopile Core): Stabilize Core & Complete Level
- `P` or `Esc`: Pause / Return to Menu
- `` ` `` (Backquote): Toggle Debug Telemetry Overlay
