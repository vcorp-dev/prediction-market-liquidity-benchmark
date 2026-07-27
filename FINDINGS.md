# Findings

All figures below refer to the v2.0.0 BTC 15-minute panel described in
[METHODS.md](METHODS.md). They are historical measurements, not venue-wide
guarantees or trading recommendations.

## Full-fill availability

| Venue | $100 | $1,000 | $10,000 |
| --- | ---: | ---: | ---: |
| Polymarket | 98.61% | 97.85% | 79.70% |
| Kalshi | 98.02% | 97.80% | 90.24% |
| Predict.fun via Binance Wallet | 93.31% | 85.37% | 0.39% |
| Limitless | 72.56% | 61.26% | 2.75% |

Polymarket and Kalshi were numerically close at $1,000 and their UTC-day
block-bootstrap intervals overlapped. At $10,000, Kalshi completed a larger
share of the displayed-book tests in this sample.

## Price impact among complete fills

| Venue | $100 median | $1,000 median | $10,000 median |
| --- | ---: | ---: | ---: |
| Polymarket | 0.4695¢ | 4.1858¢ | 26.4121¢ |
| Kalshi | 0.0000¢ | 0.5821¢ | 4.0356¢ |
| Predict.fun via Binance Wallet | 1.1124¢ | 8.0803¢ | 16.0164¢ |
| Limitless | 2.8006¢ | 6.7720¢ | 0.0000¢ |

The final two $10,000 medians require care: only 34 Predict.fun observations
and 238 Limitless observations completely filled that size. The fill rate must
be read alongside the conditional price-impact statistic.

## Availability is not execution quality

A visible two-sided quote does not establish that a target order can execute
near the touch. Fill probability, displayed size, spread, and conditional price
impact answer different questions. The repository keeps these metrics separate
instead of collapsing them into an unsupported “best venue” claim.

## Recommended citation language

Accurate:

> In DepthFeed’s 30-day BTC 15-minute lifecycle panel, Polymarket and Kalshi
> each completed roughly 97.8% of displayed $1,000 ask-walk tests, while
> Kalshi’s median impact among complete fills was lower.

Avoid:

> Kalshi or Polymarket is always the most liquid prediction market.

The second statement exceeds the sample, market family, and historical
execution model.

