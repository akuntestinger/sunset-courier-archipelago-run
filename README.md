# Sunset Courier — Archipelago Run

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/akuntestinger/sunset-courier-archipelago-run/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/akuntestinger/sunset-courier-archipelago-run/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

An original golden-hour flight game. You are the courier pilot for a chain of
island clinics: the medicine is in the red-cross pod on your flank, the sun is
going down, and the route home threads twelve gold navigation rings over a
tropical archipelago — island hops, a strata-walled canyon slalom between
rock spires, a lighthouse leg in a crosswind beside a lightning storm cell,
and a final landing down the sequenced approach lights before dark. A coral
rival courier races the same rings beside you, and three flare crates ride
along: drop one on the clinic green for bonus points without leaving the
route.

## Fly it

Static files, no network, no build step; every pixel and sound is drawn and
synthesised in code (Canvas 2D + WebAudio):

```sh
node serve.ts        # then open http://localhost:8080
```

- **Mouse** is the stick (bank, climb, dive); arrow keys / A,D also fly.
- **W / S** work the throttle, **Shift** boosts, **Space** is the air brake.
- **F** drops a parachute flare crate — land it on the clinic green (+750).
- The coral rival flies the route offset east; beat her home for +600. The
  HUD tracks the race, wind, vertical speed and crates remaining.
- Skirt the storm cell east of the lighthouse or ride its turbulence.
- Take off past 52 kt; below 42 kt the wing stalls. Overspeed shakes the hull.
- Ring centres pay accuracy points; four missed rings lose the route.
- Canyon walls, terrain and the sea all bite: watch the hull gauge.
- After ring 12, slow below 74 kt, line up on the runway lights, and grease it.
- **P** pause, **H** help, **M** mute, **R** restart. Score blends ring
  accuracy, time left, hull remaining and landing quality.

## Layout

- `game/` — the playable game (`index.html` + ES modules in `game/src/`:
  `world.js` the archipelago, storm cell and ring route, `flight.js` the flight
  model, rival race, crate drops and mission rules, `render.js` the chase-view
  projector and terrain painter,
  `plane.js` the aircraft, `hud.js` tapes/compass/instruments/screens,
  `input.js`, `audio.js`, `shots.js`, `main.js` the loop)
- `main.ts` — hands `game/` and `screenshots/` to `/output` with the dossier
- `screenshots/` — four real renders: takeoff, canyon, lighthouse, landing
- `vendor/makefun-game.ts` — the kit library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
