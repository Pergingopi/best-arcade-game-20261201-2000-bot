# best-arcade-game-20261201-2000-bot

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/pergingopi/best-arcade-game-20261201-2000-bot/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/pergingopi/best-arcade-game-20261201-2000-bot/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**VOIDHARVEST — Neon Salvage Run** is a complete, original 2D arcade game
that runs entirely offline in a desktop browser. You pilot a salvage skiff
through a derelict asteroid field: harvest energy shards in chains to grow
a combo multiplier, blast asteroids apart (big ones split), pop blinking
mines from a safe distance — a near miss pays extra — and grab power-ups
(shield, magnet, overcharge) while the waves escalate in readable
patterns. Three hulls, instant restart, and a score that pays for risk.
All art is drawn procedurally on canvas and all sounds are synthesized
live with WebAudio; no libraries, no network requests.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Fly with WASD or
the arrow keys, aim with the mouse, fire with Space or a click, pause
with P, restart instantly with R, mute with M.

## Hand in

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` there with `buildDossier` from `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=pergingopi&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
