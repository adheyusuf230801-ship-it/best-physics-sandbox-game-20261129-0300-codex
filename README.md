[![make.fun bounty](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![Leaderboard rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/adheyusuf230801-ship-it/best-physics-sandbox-game-20261129-0300-codex/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard)
[![Reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/adheyusuf230801-ship-it/best-physics-sandbox-game-20261129-0300-codex/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard)

# Tumbleworks

An original 2D Verlet-physics sandbox: build with planks, beams, wheels, and ropes, then set your inventions in motion. Play three challenges—Bridge the Gap, Topple the Tower, and Protect the Orb—or experiment in Free Play. Procedural WebAudio supplies the sounds. No libraries, no network.

Run with Node 22:

```sh
node serve.ts
```

Open http://localhost:8080. Choose a challenge or Free Play, select a tool, then click to place parts or drag to shape them. Nearby endpoints snap together. Use Grab to move or throw parts, and press Space to run or pause.

- **1–9:** plank, beam, ball, crate, wheel, rope, pin, wrecking ball, bomb.
- **G:** grab; **X:** delete tool.
- **Space:** run/pause; **R:** reset; **C:** clear placed parts.
- **B / Enter:** detonate bombs; **Left / Right arrows:** toggle wind; **M:** mute.

After the real browser screenshots are saved in `screenshots/`, create the hand-in:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` into `out/` and writes `out/dossier.json` with the vendored make.fun dossier builder.

Built for make.fun — referral code: 1k2ycn9n
