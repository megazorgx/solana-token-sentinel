// Transparent rule-based risk score. Every deduction names its evidence, its
// CoinGecko source, and the next human check. The score is ours, computed
// from CoinGecko fields — it is not a CoinGecko field.
export function scoreToken(facts) {
  const flags = [];
  let score = 100;
  const deduct = (points, flag, evidence, source, nextCheck) => {
    score -= points;
    flags.push({ points, flag, evidence, source, nextCheck });
  };

  if (facts.honeypot === true) {
    deduct(60, "Honeypot flag set", "is_honeypot = true", "token info",
      "Do not buy; verify sellability independently");
  }
  if (facts.mintAuthority) {
    deduct(15, "Mint authority active", `mint authority ${short(facts.mintAuthority)}`,
      "token info", "Check whether supply can still be inflated");
  }
  if (facts.freezeAuthority) {
    deduct(15, "Freeze authority active", `freeze authority ${short(facts.freezeAuthority)}`,
      "token info", "Check whether wallets can be frozen");
  }
  if (facts.top10Share != null && facts.top10Share > 50) {
    deduct(20, "Holder concentration", `top 10 holders own ${facts.top10Share.toFixed(1)}%`,
      "top holders", "Inspect whether top wallets are pools, team, or snipers");
  } else if (facts.top10Share != null && facts.top10Share > 30) {
    deduct(10, "Holder concentration", `top 10 holders own ${facts.top10Share.toFixed(1)}%`,
      "top holders", "Inspect whether top wallets are pools, team, or snipers");
  }
  if (facts.liquidityUsd != null && facts.liquidityUsd < 10000) {
    deduct(20, "Thin liquidity", `top-pool reserves $${fmt(facts.liquidityUsd)}`,
      "token + top pools", "Estimate slippage for your intended size");
  } else if (facts.liquidityUsd != null && facts.liquidityUsd < 50000) {
    deduct(10, "Thin liquidity", `top-pool reserves $${fmt(facts.liquidityUsd)}`,
      "token + top pools", "Estimate slippage for your intended size");
  }
  if (facts.volume24hUsd != null && facts.liquidityUsd > 0 &&
      facts.volume24hUsd / facts.liquidityUsd > 5) {
    deduct(10, "Volume/liquidity mismatch",
      `24h volume is ${(facts.volume24hUsd / facts.liquidityUsd).toFixed(1)}x reserves`,
      "token + top pools", "Look for wash trading in recent trades");
  }
  if (facts.holders != null && facts.holders < 100) {
    deduct(10, "Few holders", `${facts.holders} holders`, "token info",
      "Check holder growth trend before sizing");
  }
  if (facts.gtScore != null && facts.gtScore < 30) {
    deduct(10, "Low GT score", `GT score ${facts.gtScore}`, "token info",
      "Read the GT score breakdown on GeckoTerminal");
  }
  if (facts.missing?.length) {
    deduct(5, "Incomplete data", `missing: ${facts.missing.join(", ")}`,
      "source trail", "Re-run when the API returns full data");
  }

  score = Math.max(0, score);
  const grade = score >= 80 ? "LOW" : score >= 55 ? "MEDIUM" : score >= 30 ? "HIGH" : "EXTREME";
  return { score, grade, flags };
}

function short(addr) {
  return addr.length > 12 ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : addr;
}
function fmt(n) {
  return Math.round(n).toLocaleString("en-US");
}
