# Solana Token Sentinel

Autonomous due-diligence agent for the Superteam Earn **Long Tail: AI Agents
with CoinGecko Data** track. Paste a Solana token mint address and the agent
builds a risk memo from live CoinGecko onchain data — pool liquidity, holder
concentration, mint/freeze authority, honeypot flags, price history — with
every figure traceable to its source, a transparent rule-based risk score,
and a source trail showing which endpoint produced what. It never invents
numbers: if the API key is missing or a field is not returned, the UI says so.

## Setup

Requirements: Node.js 20+ (no npm dependencies).

```bash
cp .env.example .env
# Edit .env and set COINGECKO_API_KEY to your CoinGecko Analyst key.
npm start
# Open http://localhost:8787
```

Try it with USDC: `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`

API:

- `GET /api/analyze?mint=<mint>` — full memo as JSON
- `GET /api/compare?mints=<mint1>,<mint2>` — compare 2–4 mints under the same rules
- `GET /api/watch?mint=<mint>` — add a mint to the watchlist with a risk snapshot
- `GET /api/watch/check` — re-analyze watched mints and report alerts (score
  move ≥10, liquidity halving, new flags) since the last snapshot

## How CoinGecko API is used

All requests are server-side `GET` calls to `https://pro-api.coingecko.com/api/v3`
with the `x-cg-pro-api-key` header. The key never reaches the browser.

| Endpoint | What it drives |
|---|---|
| `/onchain/networks/solana/tokens/{address}?include=top_pools` | Price, FDV, market cap, 24h volume/change, top DEX pools and reserves |
| `/onchain/networks/solana/tokens/{address}/info` | GT score, holder count, mint/freeze authority, honeypot flag |
| `/onchain/networks/solana/tokens/{address}/top_holders` | Top-10 holder concentration |
| `/onchain/networks/solana/tokens/{address}/ohlcv/day` | 30-day price trend |

Partial failures are tolerated: if one endpoint errors, the memo still renders
from the others and the source trail marks that endpoint. Data by CoinGecko API.

## Risk score

The score is computed by Sentinel from CoinGecko fields; it is not a CoinGecko
field. Deductions cover honeypot flags, active mint/freeze authority, holder
concentration, thin liquidity, volume/liquidity mismatch, few holders, low GT
score, and incomplete data. Every flag shows its evidence, its CoinGecko
source, and the next human check.

## Built during the hackathon

Built from scratch during the Long Tail build window (1–15 Dec 2026) by
[@musetask-1](https://superteam.fun/earn/t/musetask-1) with an AI agent partner.

## Tests

```bash
npm test
```
