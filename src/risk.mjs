// Transparent rule-based risk score. Every deduction names its evidence, its
// CoinGecko source, and the next human check. The score is ours, computed
// from CoinGecko fields — it is not a CoinGecko field.
//
// Calibration notes from live testing (2026-12-09):
// - Brand-new tokens often have no token-info record yet. Unknown safety
//   fields are penalised heavily: absence of evidence is not safety, and a
//   fresh pump.fun token must never grade LOW just because data is missing.
// - Established issuers (e.g. USDC) keep mint/freeze authority by design.
//   When holder count and GT score show an established token, authority and
//   concentration deductions shrink but stay visible as flags.
export function scoreToken(facts) {
  const flags = [];
  let score = 100;
  const deduct = (points, flag, evidence, source, nextCheck) => {
    score -= points;
    flags.push({ points, flag, evidence, source, nextCheck });
  };
  const established = (facts.holders ?? 0) > 50_000 && (facts.gtScore ?? 0) >= 60;

  if (facts.honeypot === true) {
    deduct(60, "Honeypot flag set", "is_honeypot = yes", "token info",
      "Do not buy; verify sellability independently");
  } else if (facts.honeypot == null) {
    deduct(established ? 5 : 15, "Honeypot status unknown", "is_honeypot not reported",
      "token info", "Verify sellability before buying");
  }
  for (const [field, label, check] of [
    ["mintAuthority", "Mint authority", "Check whether supply can still be inflated"],
    ["freezeAuthority", "Freeze authority", "Check whether wallets can be frozen"],
  ]) {
    if (facts[field]) {
      deduct(established ? 5 : 15, `${label} active`,
        established ? `${label.toLowerCase()} active (established issuer pattern)`
                    : `${label.toLowerCase()} active`,
        "token info", check);
    } else if (facts[field] === undefined) {
      deduct(10, `${label} unknown`, `${label.toLowerCase()} not reported`,
        "token info", check);
    }
  }
  if (facts.top10Share == null) {
    deduct(10, "Holder concentration unknown", "top-10 share not reported",
      "top holders", "Inspect holder distribution before sizing");
  } else if (facts.top10Share > 50) {
    deduct(established ? 10 : 20, "Holder concentration",
      `top 10 holders own ${facts.top10Share.toFixed(1)}%`,
      "top holders", "Inspect whether top wallets are pools, team, or snipers");
  } else if (facts.top10Share > 30) {
    deduct(established ? 5 : 10, "Holder concentration",
      `top 10 holders own ${facts.top10Share.toFixed(1)}%`,
      "top holders", "Inspect whether top wallets are pools, team, or snipers");
  }
  if (facts.liquidityUsd == null) {
    deduct(15, "Liquidity unknown", "no pool reserves reported",
      "token + top pools", "Confirm a tradable pool exists");
  } else if (facts.liquidityUsd < 10000) {
    deduct(20, "Thin liquidity", `top-pool reserves $${fmt(facts.liquidityUsd)}`,
      "token + top pools", "Estimate slippage for your intended size");
  } else if (facts.liquidityUsd < 50000) {
    deduct(10, "Thin liquidity", `top-pool reserves $${fmt(facts.liquidityUsd)}`,
      "token + top pools", "Estimate slippage for your intended size");
  }
  if (facts.volume24hUsd != null && facts.liquidityUsd > 0 &&
      facts.volume24hUsd / facts.liquidityUsd > 5) {
    deduct(10, "Volume/liquidity mismatch",
      `24h volume is ${(facts.volume24hUsd / facts.liquidityUsd).toFixed(1)}x reserves`,
      "token + top pools", "Look for wash trading in recent trades");
  }
  if (facts.holders == null) {
    deduct(10, "Holder count unknown", "holders not reported", "token info",
      "Check holder growth trend before sizing");
  } else if (facts.holders < 100) {
    deduct(10, "Few holders", `${facts.holders} holders`, "token info",
      "Check holder growth trend before sizing");
  }
  if (facts.gtScore == null) {
    deduct(5, "GT score unknown", "gt_score not reported", "token info",
      "Read the GT score breakdown on GeckoTerminal");
  } else if (facts.gtScore < 30) {
    deduct(10, "Low GT score", `GT score ${facts.gtScore.toFixed(1)}`, "token info",
      "Read the GT score breakdown on GeckoTerminal");
  }
  if (facts.missing?.length) {
    deduct(5, "Incomplete data", `missing: ${facts.missing.join(", ")}`,
      "source trail", "Re-run when the API returns full data");
  }

  score = Math.max(0, score);
  const grade = score >= 75 ? "LOW" : score >= 55 ? "MEDIUM" : score >= 30 ? "HIGH" : "EXTREME";
  // Confidence is separate from score: it falls when safety fields are
  // unknown, so a high score on thin data never reads as certainty.
  const unknowns = flags.filter((f) => /unknown|incomplete/i.test(f.flag)).length;
  const confidence = unknowns === 0 ? "high" : unknowns <= 2 ? "medium" : "low";
  return { score, grade, confidence, flags };
}

function fmt(n) {
  return Math.round(n).toLocaleString("en-US");
}
