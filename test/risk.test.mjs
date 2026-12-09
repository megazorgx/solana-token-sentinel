import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreToken } from "../src/risk.mjs";
import { isMint } from "../src/agent.mjs";

test("clean token scores LOW with no flags", () => {
  const r = scoreToken({ honeypot: false, mintAuthority: null, freezeAuthority: null,
    top10Share: 12, liquidityUsd: 2_000_000, volume24hUsd: 500_000,
    holders: 50_000, gtScore: 85, missing: [] });
  assert.equal(r.score, 100);
  assert.equal(r.grade, "LOW");
  assert.equal(r.flags.length, 0);
});

test("honeypot + authorities + concentration scores EXTREME", () => {
  const r = scoreToken({ honeypot: true, mintAuthority: "abc", freezeAuthority: "def",
    top10Share: 80, liquidityUsd: 500, volume24hUsd: 100_000,
    holders: 12, gtScore: 5, missing: ["top holders"] });
  assert.equal(r.grade, "EXTREME");
  assert.ok(r.flags.length >= 6);
  for (const f of r.flags) {
    assert.ok(f.evidence && f.source && f.nextCheck);
  }
});

test("unknown safety fields never grade LOW (fresh token)", () => {
  const r = scoreToken({ honeypot: null, mintAuthority: undefined,
    freezeAuthority: undefined, top10Share: null, liquidityUsd: 758,
    volume24hUsd: 60, holders: null, gtScore: null, missing: ["info"] });
  assert.ok(r.score < 30, `score ${r.score}`);
  assert.equal(r.grade, "EXTREME");
});

test("established issuer authority is flagged but not fatal (USDC-like)", () => {
  const r = scoreToken({ honeypot: null, mintAuthority: "active",
    freezeAuthority: "active", top10Share: 43, liquidityUsd: 5.9e9,
    volume24hUsd: 4.9e8, holders: 9_684_122, gtScore: 79.2, missing: [] });
  assert.equal(r.grade, "LOW");
  assert.ok(r.flags.length >= 3);
});

test("mint validation", () => {
  assert.ok(isMint("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v")); // USDC
  assert.ok(!isMint("not a mint"));
  assert.ok(!isMint(""));
});
