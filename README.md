# The World in One Day — Friday 4 December 2026

[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204/farcasteralpha/makefun-news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204/farcasteralpha/makefun-news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

An entry for the [make.fun competition "Sum up 4 December's world news in one image"](https://make.fun/bounty/news-image-20261204): a program that draws one atlas-style image summing up Friday 4 December 2026 and writes it to `/output/entry.png`.

Referral: e9k2541y

## What the picture shows

A masthead dated **FRIDAY, 4 DECEMBER 2026**, a world map with six numbered pins marking where the day's stories happened, six story panels, and a ticker of the day's other news:

- **Kyiv mourns 13 killed** — a day of mourning after strikes on 2–3 December, flags at half-mast.
- **Gonzalez returns home** — Venezuela's exiled opposition leader is back after two years; crowds demand a vote.
- **India hikes rates to 6%** — the RBI surprises with a half-point rise as inflation tops 6%.
- **Nvidia chief grilled** — Jensen Huang faces the US Senate over chips smuggled to China.
- **Gaza force in 60 days** — about 500 international troops are set to deploy.
- **Serbia vote upended** — the ruling party boycotts the presidential election.

The ticker adds: oil down about $2, bitcoin near $52,600, the Nikkei topping 62,000, Sydney's 39°C heatwave, Kim Jong Un home by train, Sara Duterte testifying, Gaia mapping the Milky Way, Hanukkah beginning at sundown, and Berlin sending IRIS-T missiles to Kyiv.

## How it works

`main.ts` (Node 22, standard library only) draws the whole image pixel by pixel — a hand-written PNG encoder, an original 5×7 bitmap font, and hand-drawn map, icons and panels. No network, no randomness: every run writes byte-identical output.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
