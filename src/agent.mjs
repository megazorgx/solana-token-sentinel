import { CoinGecko } from "./coingecko.mjs";
import { scoreToken } from "./risk.mjs";

const MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
export const isMint = (s) => MINT_RE.test(String(s || "").trim());

// The agent: gather live CoinGecko onchain data for one Solana mint, extract
// facts, score risk transparently, and return a memo where every figure names
// its source. It never invents numbers: missing fields stay missing.
export async function analyze(mint, apiKey) {
  if (!isMint(mint)) throw new Error("Not a valid Solana mint address");
  const cg = new CoinGecko(apiKey);
  const [token, info, holders, ohlcv] = await Promise.all([
    cg.token(mint), cg.tokenInfo(mint), cg.topHolders(mint), cg.ohlcv(mint),
  ]);
  if (!token && !info) {
    return { mint, ok: false, trail: cg.trail,
      error: apiKey ? "CoinGecko returned no token data for this mint"
                    : "COINGECKO_API_KEY is not set; add it to .env" };
  }

  const t = token?.data?.attributes ?? {};
  const i = info?.data?.attributes ?? {};
  const pools = (token?.included ?? []).filter((x) => x.type === "pool");
  const topPool = pools
    .map((p) => p.attributes)
    .sort((a, b) => num(b.reserve_in_usd) - num(a.reserve_in_usd))[0];

  const holderRows = holders?.data?.attributes?.holders ?? [];
  const top10Share = holderRows.length
    ? holderRows.slice(0, 10).reduce((s, h) => s + (num(h.percentage) ?? 0), 0)
    : num(i.holders?.distribution_percentage?.top_10);

  const candles = ohlcv?.data?.attributes?.ohlcv_list ?? [];
  const closes = candles.map((c) => c[4]).filter((v) => v > 0);
  const change30d = closes.length > 1
    ? ((closes[closes.length - 1] / closes[0]) - 1) * 100 : null;

  const facts = {
    name: t.name ?? i.name ?? null,
    symbol: t.symbol ?? i.symbol ?? null,
    priceUsd: num(t.price_usd),
    fdvUsd: num(t.fdv_usd),
    marketCapUsd: num(t.market_cap_usd),
    volume24hUsd: num(t.volume_usd?.h24),
    change24h: num(topPool?.price_change_percentage?.h24),
    liquidityUsd: topPool ? num(topPool.reserve_in_usd) : null,
    topPoolName: topPool?.name ?? null,
    holders: num(i.holders?.count ?? i.holders_count),
    gtScore: num(i.gt_score),
    honeypot: i.is_honeypot === "yes" ? true : i.is_honeypot === "no" ? false : null,
    mintAuthority: i.mint_authority === "yes" ? "active"
      : i.mint_authority === "no" ? null : undefined,
    freezeAuthority: i.freeze_authority === "yes" ? "active"
      : i.freeze_authority === "no" ? null : undefined,
    top10Share,
    change30d,
    missing: [
      !token && "token", !info && "token info",
      !holders && "top holders", !ohlcv && "OHLCV",
    ].filter(Boolean),
  };

  return { mint, ok: true, facts, risk: scoreToken(facts), trail: cg.trail,
    attribution: "Data by CoinGecko API" };
}

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) && v !== null && v !== "" ? n : null;
}
