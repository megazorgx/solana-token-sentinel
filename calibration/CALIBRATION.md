# Calibration snapshot — 2026-12-09

Live CoinGecko onchain data, scored by Sentinel's rule set. This is a
snapshot-separation test, not a prediction: fully rugged tokens may no longer
be indexed, and fresh tokens are labeled by age/venue, not by outcome.
Reproduce with `COINGECKO_API_KEY=... node calibration/run.mjs`.

| Label | Token | Score | Band | Confidence | Liquidity | Holders |
|---|---|---|---|---|---|---|
| established | USDC | 80 | LOW | medium | $5,905,159,683 | 9,684,122 |
| established | USDT | 75 | LOW | medium | $8,433,877 | 2,966,493 |
| established | wSOL | 85 | LOW | medium | $1,937,186,215 | 4,370,721 |
| established | JUP | 85 | LOW | medium | $1,389,453 | 824,775 |
| established | RAY | 85 | LOW | medium | $5,331,703 | 214,293 |
| established | PYTH | 90 | LOW | medium | $249,195 | 297,398 |
| established | JTO | 85 | LOW | medium | $464,925 | 89,462 |
| established | ORCA | 80 | LOW | medium | $581,122 | 82,832 |
| established | HNT | 90 | LOW | medium | $191,250 | 536,472 |
| established | RENDER | 80 | LOW | medium | $230,303 | 131,912 |
| established | DRIFT | 45 | HIGH | medium | $7,032 | 27,372 |
| established | KMNO | 65 | MEDIUM | medium | $1,176,664 | 55,741 |
| memecoin | BONK | 75 | LOW | medium | $185,554 | 1,015,311 |
| memecoin | WIF | 90 | LOW | medium | $3,365,123 | 264,938 |
| fresh | RICK | 35 | HIGH | low | $3,357 | — |
| fresh | TREND | 35 | HIGH | low | $1,267 | — |
| fresh | q◡ant | 35 | HIGH | low | $2,292 | — |
| fresh | fg | 35 | HIGH | low | $1,779 | — |
| fresh | Oi | 35 | HIGH | low | $2,223 | — |
| fresh | Drycoin | 35 | HIGH | low | $1,352 | — |
| fresh | Fox | 35 | HIGH | low | $84 | — |
| fresh | MARS | 35 | HIGH | low | $747 | — |
| fresh | SXSN | 35 | HIGH | low | $4,635 | — |
| fresh | HI | 35 | HIGH | low | $4,186 | — |
| fresh | Clavtoshi | 35 | HIGH | low | $1,225 | — |
| fresh | MARS | 35 | HIGH | low | $1,350 | — |

- established: n=12, min 45, median 85, max 90
- memecoin: n=2, min 75, median 90, max 90
- fresh: n=12, min 35, median 35, max 35

Sensitivity: scaling every deduction by ±20% changes the band for 15 of 26 tokens.

Data by CoinGecko API. Scores are computed by Sentinel, not CoinGecko fields.
