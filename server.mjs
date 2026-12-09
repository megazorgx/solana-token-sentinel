import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { analyze, isMint } from "./src/agent.mjs";
import { loadWatchlist, saveWatchlist, diffSnapshot, snapshot } from "./src/watchlist.mjs";

try {
  for (const line of (await readFile(".env", "utf8")).split("\n")) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch { /* no .env yet */ }

const port = Number(process.env.PORT || 8787);
const key = process.env.COINGECKO_API_KEY || "";

createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const send = (code, type, body) => {
    res.writeHead(code, { "content-type": type });
    res.end(body);
  };
  try {
    if (url.pathname === "/api/analyze") {
      const mint = url.searchParams.get("mint") || "";
      if (!isMint(mint)) return send(400, "application/json",
        JSON.stringify({ error: "Pass ?mint=<Solana mint address>" }));
      const result = await analyze(mint, key);
      if (result.ok) {
        // Decision log: every memo is timestamped and appended, so a later
        // check can show exactly what changed since the last decision.
        const { appendFile } = await import("node:fs/promises");
        await appendFile(new URL("./decision-log.jsonl", import.meta.url),
          JSON.stringify({ at: new Date().toISOString(), mint,
            score: result.risk.score, grade: result.risk.grade,
            confidence: result.risk.confidence,
            flags: result.risk.flags.map((f) => f.flag) }) + "\n").catch(() => {});
      }
      return send(200, "application/json", JSON.stringify(result, null, 2));
    }
    if (url.pathname === "/api/compare") {
      const mints = (url.searchParams.get("mints") || "").split(",").filter(isMint);
      if (mints.length < 2 || mints.length > 4) return send(400, "application/json",
        JSON.stringify({ error: "Pass ?mints=<mint1>,<mint2> (2-4 mints)" }));
      const results = await Promise.all(mints.map((m) => analyze(m, key)));
      return send(200, "application/json", JSON.stringify(results, null, 2));
    }
    if (url.pathname === "/api/watch") {
      const mint = url.searchParams.get("mint") || "";
      if (!isMint(mint)) return send(400, "application/json",
        JSON.stringify({ error: "Pass ?mint=<Solana mint address>" }));
      const result = await analyze(mint, key);
      if (!result.ok) return send(200, "application/json", JSON.stringify(result));
      const watch = await loadWatchlist();
      watch[mint] = snapshot(result);
      await saveWatchlist(watch);
      return send(200, "application/json",
        JSON.stringify({ watching: mint, snapshot: watch[mint] }, null, 2));
    }
    if (url.pathname === "/api/watch/check") {
      const watch = await loadWatchlist();
      const report = [];
      for (const mint of Object.keys(watch)) {
        const result = await analyze(mint, key);
        if (!result.ok) { report.push({ mint, error: result.error }); continue; }
        const alerts = diffSnapshot(watch[mint], result);
        watch[mint] = snapshot(result);
        report.push({ mint, name: result.facts.name, score: result.risk.score,
          grade: result.risk.grade, alerts });
      }
      await saveWatchlist(watch);
      return send(200, "application/json", JSON.stringify(report, null, 2));
    }
    return send(200, "text/html; charset=utf-8", PAGE);
  } catch (err) {
    return send(500, "application/json", JSON.stringify({ error: err.message }));
  }
}).listen(port, () => console.log(`Solana Token Sentinel on http://localhost:${port}`));

const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Solana Token Sentinel</title>
<style>
body{font-family:system-ui,sans-serif;background:#0b1220;color:#e6edf3;margin:0;padding:2rem}
main{max-width:820px;margin:auto}h1{font-size:1.6rem}.sub{color:#8b98a9}
input{width:100%;padding:.8rem;border-radius:.5rem;border:1px solid #26324a;background:#111a2e;color:#fff}
button{margin-top:.6rem;padding:.7rem 1.4rem;border:0;border-radius:.5rem;background:#14f195;color:#06281a;font-weight:700;cursor:pointer}
.card{background:#111a2e;border:1px solid #26324a;border-radius:.8rem;padding:1.2rem;margin-top:1.2rem}
.score{font-size:2.4rem;font-weight:800}.LOW{color:#14f195}.MEDIUM{color:#ffd166}.HIGH{color:#ff9f43}.EXTREME{color:#ff5c5c}
table{width:100%;border-collapse:collapse}td{padding:.35rem 0;border-bottom:1px solid #1d2942}
.flag{margin:.5rem 0}.small{color:#8b98a9;font-size:.85rem}
</style></head><body><main>
<h1>Solana Token Sentinel</h1>
<p class="sub">Autonomous due-diligence agent. Paste a Solana token mint; every figure
in the memo traces to live CoinGecko onchain data. Data by CoinGecko API.</p>
<input id="mint" placeholder="Token mint address, e.g. EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v">
<button id="go">Analyze</button>
<div id="out"></div>
<script>
const fmt=(n,d=2)=>n==null?"—":Number(n).toLocaleString("en-US",{maximumFractionDigits:d});
document.getElementById("go").onclick=async()=>{
  const mint=document.getElementById("mint").value.trim();
  const out=document.getElementById("out");out.innerHTML="<p class=sub>Analyzing…</p>";
  const r=await fetch("/api/analyze?mint="+encodeURIComponent(mint));
  const j=await r.json();
  if(!j.ok){out.innerHTML="<div class=card>"+(j.error||"No data")+"</div>";return}
  const f=j.facts,risk=j.risk;
  out.innerHTML=\`<div class="card">
    <div>\${f.name??"Unknown"} (\${f.symbol??"?"})</div>
    <div class="score \${risk.grade}">\${risk.score}/100 · \${risk.grade} risk</div>
    <table>
    <tr><td>Price</td><td>$\${fmt(f.priceUsd,6)}</td></tr>
    <tr><td>FDV / Market cap</td><td>$\${fmt(f.fdvUsd,0)} / $\${fmt(f.marketCapUsd,0)}</td></tr>
    <tr><td>24h volume / change</td><td>$\${fmt(f.volume24hUsd,0)} / \${fmt(f.change24h)}%</td></tr>
    <tr><td>Top-pool liquidity</td><td>$\${fmt(f.liquidityUsd,0)} (\${f.topPoolName??"—"})</td></tr>
    <tr><td>Holders / top-10 share</td><td>\${fmt(f.holders,0)} / \${fmt(f.top10Share,1)}%</td></tr>
    <tr><td>30d price change</td><td>\${fmt(f.change30d,1)}%</td></tr>
    </table>
    \${risk.flags.map(x=>\`<div class="flag">⚠ <b>\${x.flag}</b> (−\${x.points}) — \${x.evidence}
      <div class="small">Source: CoinGecko \${x.source} · Next check: \${x.nextCheck}</div></div>\`).join("")}
    <p class="small">Source trail: \${j.trail.map(t=>t.label+" → "+t.status).join(" · ")}</p>
    <p class="small">Risk score is computed by Sentinel from CoinGecko fields; it is not a CoinGecko field. Data by CoinGecko API.</p>
  </div>\`;
};
</script></main></body></html>`;
