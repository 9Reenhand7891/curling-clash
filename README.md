# curling-clash

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/9Reenhand7891/curling-clash/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/9Reenhand7891/curling-clash/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Curling Clash** — a complete, offline curling game in plain HTML/CSS/JS: no
libraries, no images, no network requests. Play a full match against a
shot-planning AI (Rookie / Club / Skip) or a friend on the same screen, over
2, 4 or 6 ends with hammer rotation, blank ends and an extra-end decider.

![Curling Clash mid-match, sweeping a draw toward the house](screenshots/1-cover.jpg)

## How to play

- **Aim** with the mouse, touch-drag or `←` `→` — the dotted guide previews the
  stone's path including its late curl, and marks where it will stop or make
  contact.
- **Weight** with the slider or `↑` `↓`: ~46% is draw weight to the button,
  ~36% lays a guard, 70%+ is a takeout.
- **Curl** with the slider or `Q` `E`: spin bends the stone late in its travel,
  just like real ice.
- **Throw** by clicking the ice, tapping THROW, or pressing `Space`. Then
  **sweep** by holding `Space`, the ice, or the SWEEP button — sweeping cuts
  friction and straightens the line.
- Each end both teams throw 4 stones, alternating. The team with the stone
  closest to the button scores one point for every stone closer than the
  opponent's best; the loser of an end gets the hammer (last stone) next end.
  Stones that stop before the hog line untouched are removed; stones past the
  back line or off the side are out of play.

## What's inside

- A small rigid-body simulation (`game/src/physics.js`): ice friction, late
  curl, sweeping, elastic stone-on-stone collisions with spin transfer, and
  hog/back/side-line rules.
- A shot-planning AI (`game/src/rules-ai.js`) that reads the house and chooses
  draws, guards and takeouts, compensates for its own curl, sweeps its draws,
  and misses by a skill-based margin.
- Canvas-rendered arena under the spotlights (`game/src/render.js`): layered
  pebbled ice with light pools and frost, painted house rings, polished
  granite stones with contact shadows and reflections, a twinkling crowd,
  animated sweepers, a glowing aim guide, ice spray and confetti — plus
  synthesized WebAudio sound (collision clacks, sweeping, chimes), zero
  external assets.
- Keyboard, mouse and touch controls, an in-game help card, per-end score
  table, and a rematch flow. Source is split by responsibility under
  `game/src/` (`config`, `state`, `audio`, `physics`, `rules-ai`, `match`,
  `render`, `hud-input`, `main`) with `game/styles.css` for presentation.
- Self-check: open `game/index.html?autotest=1` and the game plays a full
  scripted match plus scoring / hog-line / takeout checks, reporting PASS/FAIL
  on screen. `window.__curling` exposes state and controls for console poking.

## Run it

```sh
# No build step and no dependencies: double-click game/index.html,
# or serve the folder and open http://localhost:8080
python3 -m http.server 8080 --directory game
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=3ax79b9f&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
