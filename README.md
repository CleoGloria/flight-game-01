# LANTERN POST — thread the rings, land the mail

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200) [![rank](https://make.fun/badge/best-flight-game-20261219-1200/CleoGloria/flight-game-01/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200) [![reward](https://make.fun/badge/best-flight-game-20261219-1200/CleoGloria/flight-game-01/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

Entered in [Make the best flight game](https://make.fun/bounty/best-flight-game-20261219-1200) on make.fun.

**Your tank always drains — only a glowing ring refills it. The route is the fuel.**

A complete, original, offline chase-view flight game in vanilla JS. No build
step, no network, no images: the archipelago, the mail plane and every
instrument are drawn with canvas shapes, every sound is a WebAudio synth
(engine drone that follows your throttle, wind, ring chimes).

## The twist

Fuel burns constantly, and full throttle burns it fastest — so every leg is
a decision: sprint and arrive thirsty, or cruise and arrive late. Thread
the giant gold ring to refill **+24**. Miss the hoop and you must come
around on fumes; run dry and you glide, hoping a ring restarts your engine.
After the last ring there is no more fuel coming: line up on the lit strip,
slow down, sink gently, and grease the landing for up to 300 bonus points.

- **3 missions**: Morning Post (5 fat rings, gentle air), Crosswind Courier
  (7 rings, gusting crosswind that shoves you off the line), Dusk Lantern
  Run (9 narrow rings at last light, low tank). Best grade/score/time per
  mission persist in localStorage; the title screen flies itself as a demo.
- **Real flight feel**: throttle with speed/height trade-offs, banking
  turns that cost lift, stall when you get slow and greedy, hull damage
  from scraping sea or island, wind gusts, a final approach with
  speed/sink guidance and a graded touchdown (GREASED IT → HEAVY).
- **Parcel drops**: 3 parcels per route; drop them on orange village
  circles for +70 each — optional, risky, worth it.
- **A living archipelago**: 20+ islands with villages, forests, a striped
  lighthouse with a sweeping beam, sailboats, clouds, plane shadow, and a
  big built-looking mail plane — roundels, lantern tail emblem, spinning
  prop, nav lights, parcel under the belly.
- **Huge instruments**: ALT ft + climb rate, SPEED kt, FUEL and HULL bars,
  throttle gauge, compass strip with HDG, ring counter, objective arrow,
  stall / fuel-low / engine-out warnings. Readable at thumbnail size.
- Pause, help overlay, crash screen with retry, results screen with grade
  S–D and stars, mute, seeded routes (`?seed=123` replays a route exactly).

## Controls

| Key | Action |
|---|---|
| ← → or A / D | bank left / right (banking turns you) |
| ↑ / ↓ | climb / dive |
| W / S (or Shift / Ctrl) | throttle up / down |
| Space | drop parcel |
| P / Esc | pause · H help · R retry · M mute · 1–3 pick mission |

Drag to steer, mouse wheel for throttle.

## Run it

Open `game/index.html` in any browser (or serve the folder statically).
Screenshot staging: `?shot=cover|title|dusk|won`.

## Structure

`game/src/` — one job per file (12 modules, ~1,680 lines with `index.html`
and `main.ts`): `config.js` (missions/skies/grades), `random.js` (seeded
RNG), `world.js` (archipelago + analytic terrain), `physics.js` (pure
flight model: throttle/stall/fuel/rings/damage/landing), `autopilot.js`
(title demo + test bot), `scene.js` (perspective renderer), `plane-art.js`,
`hud.js` (instruments), `screens.js` (title/help/results), `input.js`,
`audio.js` (synth), `shots.js` (staged frames), `main.js` (app shell).

Verified by a Node logic suite (74 checks, including a bot autopilot that
flies and lands all 3 missions on 24 seeds each) and a headless-Chromium
play test (title → fly → steer/throttle/climb → parcel → ring refill →
pause/help → crash/retry → win, zero console errors).
