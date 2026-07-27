# Prediction Market Liquidity Benchmark

A reproducible 30-day order-book study of BTC 15-minute prediction markets on
Polymarket, Kalshi, Predict.fun via Binance Wallet, and Limitless.

The benchmark asks one narrow execution question: at matched points in each
contract lifecycle, could the displayed asks fill a market buy of $100, $1,000,
or $10,000, and what price impact would a complete fill incur?

Read the canonical report, charts, limitations, and current release history at
[depthfeed.com/arena/liquidity](https://depthfeed.com/arena/liquidity).

## Headline result

The v2.0.0 panel contains 34,560 lifecycle-aligned observations: every scheduled
BTC 15-minute contract in the shared 30-day UTC window, three checkpoints per
contract, and 8,640 observations per venue.

| Venue | $1,000 full-fill rate | Median impact on complete $1,000 fills |
| --- | ---: | ---: |
| Polymarket | 97.85% | 4.1858 cents |
| Kalshi | 97.80% | 0.5821 cents |
| Predict.fun via Binance Wallet | 85.37% | 8.0803 cents |
| Limitless | 61.26% | 6.7720 cents |

Polymarket and Kalshi have overlapping 95% UTC-day block-bootstrap intervals,
so the small fill-rate difference is not presented as a statistical winner.
Kalshi had lower median price impact among completed $1,000 fills in this panel.
These findings apply only to the stated product, window, checkpoints, side, and
execution rule.

## Install and reproduce the published result

Requirements: Node.js 22 or later. There are no package dependencies, API keys,
database credentials, or network calls.

```bash
npm test
```

The verifier:

1. checks the lifecycle panel's SHA-256 checksum;
2. confirms the balanced 34,560-row denominator;
3. recomputes availability, spread, depth, fill, slippage, and deterministic
   4,000-sample UTC-day block-bootstrap intervals;
4. compares the result with both `data/benchmark.json` and
   `data/summary.csv`.

The lifecycle CSV stores row-level fill fractions and slippage to four decimal
places and depth to two decimals. The verifier therefore uses the published
displayed depth to classify full fills and applies only the corresponding
bounded rounding tolerance when checking medians. Counts, rates, intervals,
row count, and the source checksum are verified exactly.

## Use the dataset

Start with `data/summary.csv` for the four-venue leaderboard or
`data/lifecycle.csv` for observation-level analysis. The complete
`data/benchmark.json` artifact includes confidence intervals and hourly
aggregates. Every release keeps its files immutable so analyses can cite a
specific version and checksum.

## Repository contents

- `reproduce.mjs` — standalone deterministic verifier.
- `data/lifecycle.csv` — normalized 34,560-observation panel.
- `data/summary.csv` — four-row published leaderboard.
- `data/benchmark.json` — complete public artifact, including intervals and
  hourly aggregates.
- `METHODS.md` — research design, normalization, execution model, and limits.
- `FINDINGS.md` — finding-level tables and interpretation guardrails.
- `CITATION.cff` — machine-readable citation metadata.

## Scope and naming

“Predict.fun via Binance Wallet” is one venue observation. Binance Wallet is the
access layer; it is not measured as Binance spot or futures liquidity. The
benchmark does not compare total venue volume, open interest, or every market
category.

Missing, one-sided, and askless checkpoints remain in the denominator as
unfillable. Fees, queue position, cancellation risk, network latency, minimum
orders, and jurisdiction-specific constraints are outside this historical
displayed-liquidity test.

## Citation

Preferred citation:

> DepthFeed Research (2026). *Prediction Market Liquidity Benchmark: a 30-day
> lifecycle-aligned BTC order-book panel*. Version 2.0.0.
> https://depthfeed.com/arena/liquidity

If you use the data, cite the canonical report and record the release version
and lifecycle CSV checksum:

`3e07c6fadcddff0e4bc085971aed6eb9b4e56bcc10d5f5adb279440f8d1be55c`

## Contributing and corrections

Use [GitHub issues](https://github.com/vcorp-dev/prediction-market-liquidity-benchmark/issues)
for suspected data or methodology problems. Pull requests that improve the
standalone verifier, statistical checks, or documentation are welcome; see
[CONTRIBUTING.md](CONTRIBUTING.md). Published data files are immutable, so a
confirmed correction receives a new version rather than an in-place rewrite.

## License

The code is available under the MIT License. The dataset and written research
materials are available under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); attribution should
name DepthFeed Research and link the canonical report.
