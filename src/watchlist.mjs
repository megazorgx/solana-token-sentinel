import { readFile, writeFile } from "node:fs/promises";

// Watchlist with snapshot diffing: each check re-analyzes watched mints and
// reports material changes (score move, liquidity halving, new flags) as
// alerts. State lives in watchlist.json beside the server.
const FILE = new URL("../watchlist.json", import.meta.url);

export async function loadWatchlist() {
  try { return JSON.parse(await readFile(FILE, "utf8")); }
  catch { return {}; }
}
export async function saveWatchlist(w) {
  await writeFile(FILE, JSON.stringify(w, null, 2));
}

export function diffSnapshot(prev, next) {
  const alerts = [];
  if (!prev) return alerts;
  if (Math.abs(next.risk.score - prev.score) >= 10) {
    alerts.push(`Risk score moved ${prev.score} -> ${next.risk.score} (${next.risk.grade})`);
  }
  const liqPrev = prev.liquidityUsd, liqNext = next.facts.liquidityUsd;
  if (liqPrev > 0 && liqNext != null && liqNext < liqPrev * 0.5) {
    alerts.push(`Liquidity halved: $${Math.round(liqPrev)} -> $${Math.round(liqNext)}`);
  }
  const prevFlags = new Set(prev.flags);
  for (const f of next.risk.flags) {
    if (!prevFlags.has(f.flag)) alerts.push(`New flag: ${f.flag} (${f.evidence})`);
  }
  return alerts;
}

export function snapshot(result) {
  return {
    score: result.risk.score,
    grade: result.risk.grade,
    liquidityUsd: result.facts.liquidityUsd,
    flags: result.risk.flags.map((f) => f.flag),
    at: new Date().toISOString(),
  };
}
