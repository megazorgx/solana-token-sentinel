// Calibration snapshot: score a labeled set of tokens against live CoinGecko
// data and print how the bands separate. This is a snapshot-separation test,
// not a prediction: fully rugged tokens may no longer be indexed at all.
// Usage: COINGECKO_API_KEY=... node calibration/run.mjs
import { readFile } from "node:fs/promises";
import { analyze } from "../src/agent.mjs";

const key = process.env.COINGECKO_API_KEY || "";
const tokens = JSON.parse(await readFile(new URL("./tokens.json", import.meta.url)));
const rows = [];
for (const t of tokens) {
  const r = await analyze(t.mint, key);
  rows.push(r.ok
    ? { ...t, score: r.risk.score, grade: r.risk.grade, confidence: r.risk.confidence,
        liquidityUsd: r.facts.liquidityUsd, holders: r.facts.holders }
    : { ...t, score: null, grade: "NO DATA", confidence: "low" });
  console.error(`${t.symbol}: ${rows.at(-1).score ?? "no data"}`);
}
console.log("| Label | Token | Score | Band | Confidence | Liquidity | Holders |");
console.log("|---|---|---|---|---|---|---|");
for (const r of rows) {
  console.log(`| ${r.label} | ${r.symbol} | ${r.score ?? "—"} | ${r.grade} | ${r.confidence} | ` +
    `${r.liquidityUsd != null ? "$" + Math.round(r.liquidityUsd).toLocaleString("en-US") : "—"} | ` +
    `${r.holders?.toLocaleString("en-US") ?? "—"} |`);
}
for (const label of [...new Set(rows.map((r) => r.label))]) {
  const s = rows.filter((r) => r.label === label && r.score != null).map((r) => r.score);
  if (s.length) console.log(`\n${label}: n=${s.length} min=${Math.min(...s)} ` +
    `median=${s.sort((a, b) => a - b)[Math.floor(s.length / 2)]} max=${Math.max(...s)}`);
}
