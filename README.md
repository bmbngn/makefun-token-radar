# makefun-token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/bmbngn/makefun-token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/bmbngn/makefun-token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Launch Radar (model radar-2): a radar for token launches that have not happened yet. It reads the sealed DefiLlama snapshot, finds every protocol that records no token and is not a wrapped, staked or bridged product of one that trades, and ranks the whole field — all 40 watchlist protocols plus the early rows below the house's $50M floor — by a peer-anchored implied value: each protocol is priced at the median market-cap-to-TVL multiple the market already pays launched protocols in its own category, adjusted for its 7-day TVL growth, how long it has run without a token, and how many chains it runs on. The dashboard shows the ranked board with a confidence grade per row, a detail view per protocol with the model's full arithmetic and a seven-step farm plan, a Live view of token-bearing protocols at the market's own values, and the peer multiples the board was priced with, so any row can be recomputed by hand.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <path-to-snapshot.json>
```

Node 22.18 or later, standard library only; nothing is installed and no network is used. The program writes `board.json`, `data.js`, `dashboard/`, `screenshots/` and `dossier.json` to the output directory, deterministically: the same snapshot in, the same bytes out. Open `out/dashboard/index.html` in a browser to read the radar.

---

<sub>Entered on [make.fun](https://make.fun/) in the bounty [Build the best token launch radar](https://make.fun/bounty/token-radar-01).</sub>
