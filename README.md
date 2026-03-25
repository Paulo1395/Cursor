# Neon Shift Tetris

A browser-based Tetris game with two modes:

- Classic: standard Tetris progression.
- Shift: every 30 seconds, an 8-second modifier changes behavior.

## MVP Rules

- Board: 10x20
- Randomization: 7-bag
- Actions: move, rotate CW/CCW, soft drop, hard drop, hold
- Preview: ghost piece + next 3 queue + hold slot
- Scoring:
  - Single: 100 x level
  - Double: 300 x level
  - Triple: 500 x level
  - Tetris: 800 x level
  - Combo: +50 x combo chain count
  - Soft drop: +1 per cell
  - Hard drop: +2 per cell
- Leveling: +1 level every 10 lines

## Neon Shift Modifiers

- TurboGravity: gravity speed increases by ~1.8x.
- SideDrift: piece drifts left/right every few ticks.
- StickyLock: lock delay is extended for more spin setups.

## Run

1. Start a local server:
   - `npm run start`
2. Open:
   - `http://localhost:8080`

## Test

- `npm test`
