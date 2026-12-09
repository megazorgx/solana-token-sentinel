// CoinGecko onchain client. Every call is recorded in a source trail so the
// memo can show exactly which endpoint produced which figure.
const BASE = "https://pro-api.coingecko.com/api/v3";

export class CoinGecko {
  constructor(apiKey) {
    this.apiKey = apiKey || "";
    this.trail = [];
  }

  async get(path, label) {
    const url = `${BASE}${path}`;
    if (!this.apiKey) {
      this.trail.push({ label, path, status: "no-key" });
      return null;
    }
    try {
      const res = await fetch(url, {
        headers: { "x-cg-pro-api-key": this.apiKey, accept: "application/json" },
      });
      this.trail.push({ label, path, status: res.status });
      if (!res.ok) return null;
      return await res.json();
    } catch (err) {
      this.trail.push({ label, path, status: `error: ${err.message}` });
      return null;
    }
  }

  // Token price, FDV/market cap, supply, 24h volume/change, top pools.
  token(mint) {
    return this.get(
      `/onchain/networks/solana/tokens/${mint}?include=top_pools&include_composition=true`,
      "token + top pools",
    );
  }

  // Metadata, GT score, holders, mint/freeze authority, honeypot flag.
  tokenInfo(mint) {
    return this.get(`/onchain/networks/solana/tokens/${mint}/info`, "token info");
  }

  // Top holder wallets with supply share (Analyst plan and above).
  topHolders(mint) {
    return this.get(
      `/onchain/networks/solana/tokens/${mint}/top_holders?holders=10`,
      "top holders",
    );
  }

  // 30 daily OHLCV candles from the most liquid pool.
  ohlcv(mint) {
    return this.get(
      `/onchain/networks/solana/tokens/${mint}/ohlcv/day?aggregate=1&limit=30`,
      "30d OHLCV",
    );
  }
}
