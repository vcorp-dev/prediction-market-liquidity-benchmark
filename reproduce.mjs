#!/usr/bin/env node

/**
 * Reproduce the published liquidity benchmark from its public lifecycle panel.
 *
 * This verifier intentionally has no database, SSH, npm package, or DepthFeed
 * API dependency. It recomputes the public summary and deterministic day-block
 * confidence intervals from the downloadable CSV, then compares every result
 * with the published artifact and summary CSV.
 */

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const standaloneData = resolve(import.meta.dirname, "data");
const defaultLifecycle = existsSync(resolve(standaloneData, "lifecycle.csv"))
  ? resolve(standaloneData, "lifecycle.csv")
  : resolve(`${root}/public/data/depthfeed-liquidity-arena-2026-07-26-lifecycle-sample.csv`);
const defaultArtifact = existsSync(resolve(standaloneData, "benchmark.json"))
  ? resolve(standaloneData, "benchmark.json")
  : resolve(`${root}/src/data/liquidity-arena-2026-07-26.json`);
const defaultSummary = existsSync(resolve(standaloneData, "summary.csv"))
  ? resolve(standaloneData, "summary.csv")
  : resolve(`${root}/public/data/depthfeed-liquidity-arena-2026-07-26-summary.csv`);
const lifecyclePath = resolve(
  process.argv[2] || defaultLifecycle,
);
const artifactPath = resolve(
  process.argv[3] || defaultArtifact,
);
const summaryPath = resolve(
  process.argv[4] || defaultSummary,
);

const TARGETS = [100, 1_000, 10_000];
const VENUES = ["polymarket", "kalshi", "limitless", "binance"];
const LABELS = {
  polymarket: ["Polymarket", ""],
  kalshi: ["Kalshi", ""],
  limitless: ["Limitless", ""],
  binance: ["Predict.fun", "via Binance Wallet"],
};

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field || row.length) {
    row.push(field.replace(/\r$/, ""));
    rows.push(row);
  }
  const [headers, ...body] = rows.filter((item) => item.some((value) => value !== ""));
  return body.map((values) =>
    Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""])));
}

function number(value) {
  if (value === "" || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function boolean(value) {
  return String(value).toLowerCase() === "true";
}

function quantile(values, q) {
  const clean = values.filter(Number.isFinite).sort((left, right) => left - right);
  if (!clean.length) return null;
  const position = (clean.length - 1) * q;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return clean[lower];
  return clean[lower] + (clean[upper] - clean[lower]) * (position - lower);
}

function round(value, digits = 4) {
  if (value === null || !Number.isFinite(value)) return null;
  return Number(value.toFixed(digits));
}

function seededRandom(seedText) {
  let state = 2166136261;
  for (const char of seedText) {
    state ^= char.charCodeAt(0);
    state = Math.imul(state, 16777619);
  }
  return () => {
    state += 0x6d2b79f5;
    let next = state;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

function dayBlockFillRateCi(rows, target, seed) {
  const byDay = new Map();
  for (const row of rows) {
    const day = row.contract_open_at.slice(0, 10);
    const group = byDay.get(day) || [];
    group.push(row);
    byDay.set(day, group);
  }
  const groups = [...byDay.values()].map((group) => ({
    total: group.length,
    filled: group.filter((row) =>
      row.displayed_ask_depth_usd >= target * 0.999999).length,
  }));
  const random = seededRandom(seed);
  const rates = [];
  for (let iteration = 0; iteration < 4_000; iteration += 1) {
    let filled = 0;
    let total = 0;
    for (let index = 0; index < groups.length; index += 1) {
      const group = groups[Math.floor(random() * groups.length)];
      total += group.total;
      filled += group.filled;
    }
    rates.push(filled / total);
  }
  const estimate = rows.filter(
    (row) => row.displayed_ask_depth_usd >= target * 0.999999,
  ).length / rows.length;
  return [
    round(Math.min(estimate, quantile(rates, 0.025)), 4),
    round(Math.max(estimate, quantile(rates, 0.975)), 4),
  ];
}

function normalizeRow(row) {
  const normalized = {
    ...row,
    source_available: boolean(row.source_available),
    two_sided: boolean(row.two_sided),
  };
  for (const key of [
    "best_bid",
    "best_ask",
    "spread_cents",
    "displayed_ask_depth_usd",
    "one_cent_ask_depth_usd",
    "fill_100_pct",
    "slippage_100_cents",
    "fill_1000_pct",
    "slippage_1000_cents",
    "fill_10000_pct",
    "slippage_10000_cents",
  ]) {
    normalized[key] = number(row[key]);
  }
  return normalized;
}

function summarize(venue, rows) {
  const quoted = rows.filter((row) => row.best_ask !== null);
  const twoSided = rows.filter((row) => row.two_sided);
  const targets = {};
  for (const target of TARGETS) {
    const fillKey = `fill_${target}_pct`;
    const slippageKey = `slippage_${target}_cents`;
    const full = rows.filter((row) =>
      row.displayed_ask_depth_usd >= target * 0.999999);
    targets[target] = {
      fullFillRate: round(full.length / rows.length, 4),
      fullFillRateCi95: dayBlockFillRateCi(rows, target, `${venue}:${target}`),
      anyFillRate: round(quoted.length / rows.length, 4),
      medianFillFraction: round(quantile(rows.map((row) => row[fillKey]), 0.5), 4),
      medianSlippageCents: round(quantile(full.map((row) => row[slippageKey]), 0.5), 4),
      p75SlippageCents: round(quantile(full.map((row) => row[slippageKey]), 0.75), 4),
      fullyFilledSamples: full.length,
    };
  }
  const [label, qualifier] = LABELS[venue];
  return {
    venue,
    label,
    qualifier: qualifier || null,
    marketCount: new Set(rows.map((row) => row.contract_open_at)).size,
    sampledMinutes: rows.length,
    sourceAvailabilityRate: round(
      rows.filter((row) => row.source_available).length / rows.length,
      4,
    ),
    twoSidedRate: round(twoSided.length / rows.length, 4),
    askAvailabilityRate: round(quoted.length / rows.length, 4),
    medianSpreadCents: round(quantile(twoSided.map((row) => row.spread_cents), 0.5), 4),
    p25SpreadCents: round(quantile(twoSided.map((row) => row.spread_cents), 0.25), 4),
    p75SpreadCents: round(quantile(twoSided.map((row) => row.spread_cents), 0.75), 4),
    medianDisplayedAskDepthUsd: round(
      quantile(quoted.map((row) => row.displayed_ask_depth_usd), 0.5),
      2,
    ),
    medianOneCentAskDepthUsd: round(
      quantile(quoted.map((row) => row.one_cent_ask_depth_usd), 0.5),
      2,
    ),
    targets,
  };
}

function summaryCsvShape(summary) {
  return {
    rank: summary.rank,
    venue: summary.label,
    qualifier: summary.qualifier ?? "",
    markets: summary.marketCount,
    lifecycle_observations: summary.sampledMinutes,
    two_sided_rate: summary.twoSidedRate,
    source_availability_rate: summary.sourceAvailabilityRate,
    median_spread_cents: summary.medianSpreadCents,
    median_displayed_ask_depth_usd: summary.medianDisplayedAskDepthUsd,
    fill_rate_100: summary.targets[100].fullFillRate,
    median_slippage_100_cents: summary.targets[100].medianSlippageCents,
    fill_rate_1000: summary.targets[1_000].fullFillRate,
    median_slippage_1000_cents: summary.targets[1_000].medianSlippageCents,
    fill_rate_10000: summary.targets[10_000].fullFillRate,
    median_slippage_10000_cents: summary.targets[10_000].medianSlippageCents,
  };
}

function comparable(value) {
  if (Array.isArray(value)) return value.map(comparable);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, comparable(item)]));
  }
  return value;
}

function assertEqual(label, actual, expected) {
  const left = JSON.stringify(comparable(actual));
  const right = JSON.stringify(comparable(expected));
  if (left !== right) {
    throw new Error(`${label} mismatch\nactual:   ${left}\nexpected: ${right}`);
  }
}

function numericTolerance(path) {
  if (/DepthUsd|depth_usd/i.test(path)) return 0.011;
  return 0.00011;
}

function assertClose(label, actual, expected, path = label) {
  if (typeof actual === "number" && typeof expected === "number") {
    const tolerance = numericTolerance(path);
    if (Math.abs(actual - expected) > tolerance) {
      throw new Error(
        `${path} mismatch: actual=${actual}, expected=${expected}, tolerance=${tolerance}`,
      );
    }
    return;
  }
  if (Array.isArray(actual) && Array.isArray(expected)) {
    assertEqual(`${path}.length`, actual.length, expected.length);
    actual.forEach((value, index) =>
      assertClose(label, value, expected[index], `${path}[${index}]`));
    return;
  }
  if (
    actual && expected
    && typeof actual === "object"
    && typeof expected === "object"
  ) {
    assertEqual(
      `${path}.keys`,
      Object.keys(actual).sort(),
      Object.keys(expected).sort(),
    );
    for (const key of Object.keys(actual)) {
      assertClose(label, actual[key], expected[key], `${path}.${key}`);
    }
    return;
  }
  assertEqual(path, actual, expected);
}

const lifecycleText = readFileSync(lifecyclePath, "utf8");
const artifact = JSON.parse(readFileSync(artifactPath, "utf8"));
const publishedSummaryRows = parseCsv(readFileSync(summaryPath, "utf8"));
const rows = parseCsv(lifecycleText).map(normalizeRow);
const checksum = createHash("sha256").update(lifecycleText).digest("hex");

assertEqual("lifecycle SHA-256", checksum, artifact.checksumSha256);
assertEqual("observation count", rows.length, artifact.totalObservations);

const summaries = VENUES.map((venue) =>
  summarize(venue, rows.filter((row) => row.venue === venue)))
  .sort((left, right) =>
    right.targets[1_000].fullFillRate - left.targets[1_000].fullFillRate
    || (left.targets[1_000].medianSlippageCents ?? Infinity)
      - (right.targets[1_000].medianSlippageCents ?? Infinity))
  .map((summary, index) => ({ ...summary, rank: index + 1 }));

assertClose("artifact summaries", summaries, artifact.summaries);

const recomputedSummaryRows = summaries.map(summaryCsvShape);
const normalizedPublishedRows = publishedSummaryRows.map((row) =>
  Object.fromEntries(Object.entries(row).map(([key, value]) => [
    key,
    key === "venue" || key === "qualifier" ? value : number(value),
  ])));
assertClose("summary CSV", recomputedSummaryRows, normalizedPublishedRows);

console.log(JSON.stringify({
  verified: true,
  version: artifact.version,
  observations: rows.length,
  checksumSha256: checksum,
  leaderboard: summaries.map((summary) => ({
    rank: summary.rank,
    venue: summary.label,
    fillRate1000: summary.targets[1_000].fullFillRate,
    medianSlippageCents1000: summary.targets[1_000].medianSlippageCents,
  })),
}, null, 2));
