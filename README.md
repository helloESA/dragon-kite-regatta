# DRAGON KITE REGATTA

[![Bounty badge](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
![Rank badge](https://make.fun/badge/best-kart-racer-game-20261222-1600/helloESA/dragon-kite-regatta/rank.svg)
![Reward badge](https://make.fun/badge/best-kart-racer-game-20261222-1600/helloESA/dragon-kite-regatta/reward.svg)

**Cut their kite string. Steal their boost.**

A festival kart racer on the river, entered in
[Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
on make.fun. Eight dragon-karts race three laps down a lantern-lit river,
each towing a big kite that pulls it faster. Grab a lantern item, line up
behind a rival, and fire the **Kite Cutter**: their string snaps, their kite
flies off, they spin once — and their boost becomes yours. The wind changes
every lap, and the forecast board tells you which lane it will favour next.

- **12 river circuits** — Sungai Lentera, Kanal Bambu, Muara Naga, Danau
  Kembang, Pasar Apung, Hutan Bakau, Tanjung Ombak, Kebun Teh, Kanal Kota
  Tua, Kawah Belerang, Pantai Pasir Hitam, Air Terjun Pelangi — each its own
  biome with a stage preview and track map, **144 named bends** signed on
  the banks, and golden drum boost pads on the racing line
- **8 dragon racers** with names, colours and temperaments
- **6 festival items**: Kite Cutter, Wind Gust, Lantern Shield, Drum Surge,
  Ink Splash, Anchor Drop (comeback-weighted for trailing racers)
- **4 kites** with speed/grip/toughness trade-offs, drift boost in two tiers,
  a golden-buoy canal shortcut, per-lap wind with next-lap forecast
- **Track hazards**: exploding drum barrels, whirlpools that drag you sideways, and river crocs swimming across the racing line
- **Festival Cup** over four races, **32 feats**, procedural gamelan
  ensemble (kendang, saron, suling, gong) plus string-snap and boost audio —
  no audio files; items show their shape in a lantern item bag

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. The game is plain
static files under `game/` — Three.js vendored locally, no build step, no
network request.

## Controls

- **W / ↑** — paddle (hold on GO for the drum start boost)
- **A D / ← →** — steer
- **S / ↓** — brake (gear drops with speed)
- **Space / Shift** — drift through a corner, release for boost
- **E** — use item (the Kite Cutter needs a rival ahead in range)
- **R** — reset to the river · **P** — pause · **M** — mute

## How it is put together

- `game/src/data.js` — circuits, named bends, racers, items, kites, feats
- `game/src/world.js` — Three.js river circuit, festival banks, dragon-karts
- `game/src/game.js` — spline kart physics, AI rivals, items, wind, cup
- `game/src/audio.js` — procedural festival audio (WebAudio, no files)
- `game/vendor/three.min.js` — vendored Three.js, loaded offline
- `main.ts` — hands the game in with the vendored make.fun library

## Screenshots

1. Cover — the kite cut, boost stolen, finish gate ahead
2. Circuit and kite select — the scale of the game
3. Final lap — wind forecast, shield ring, drift boost
4. Results — standings, times, new feats
