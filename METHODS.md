# Methods

## Research question

If a trader attempted to buy the Up or Yes outcome in a BTC 15-minute
prediction market, how often could the displayed book absorb $100, $1,000, or
$10,000? For complete fills, how far would the volume-weighted average execution
price move beyond the best ask?

This design measures displayed, immediately executable liquidity. It does not
use reported volume or open interest as a substitute for the book available at
the observation time.

## Universe and denominator

- Observation window: 2026-06-26 08:00 UTC through 2026-07-26 08:00 UTC.
- Product: scheduled BTC 15-minute Up/Down or Yes/No contracts.
- Venues: Polymarket, Kalshi, Predict.fun via Binance Wallet, and Limitless.
- Contracts: 2,880 scheduled starts per venue.
- Checkpoints: 04:30, 08:30, and 12:30 after each contract opened.
- Denominator: 8,640 observations per venue; 34,560 total.

Every scheduled venue/checkpoint pair remains in the panel. A missing source
observation, one-sided book, or askless book is represented as unfillable rather
than removed.

## Lifecycle alignment

For each venue and checkpoint, the source observation nearest the target
lifecycle time was selected. This gives each venue the same statistical weight
regardless of collector cadence.

The benchmark compares the Up or Yes side:

- Polymarket: the Up outcome-token book.
- Kalshi: executable Yes asks reconstructed as `1 - No bid`, preserving size.
- Predict.fun and Limitless: direct displayed ask ladders.

Predict.fun is the underlying protocol distributed through Binance Wallet.
Binance Wallet is an access layer, not a separately measured exchange.

## Execution model

For each requested dollar amount, the simulator walks asks from the lowest
price upward. At each level, displayed notional equals price multiplied by
shares. A full fill requires the entire target to execute from displayed asks.

Price impact is:

`volume-weighted average fill price - best ask`

It is expressed in cents and summarized only for complete fills. The primary
ranking orders venues by the $1,000 full-fill rate and uses median price impact
only as a numerical tie-breaker.

## Uncertainty

The 95% intervals use 4,000 deterministic block-bootstrap samples. Complete UTC
days are resampled as blocks, preserving dependence among contracts and
checkpoints within the same day. When leading intervals overlap, the report
describes the fill-rate result as statistically tied even though a table still
has a numerical order.

## Reproduction precision

The immutable lifecycle panel was released with:

- fill fractions and slippage rounded to four decimal places;
- displayed depths rounded to two decimals;
- explicit source and two-sided availability flags.

The verifier derives full fills from displayed depth using the same
`target × 0.999999` numerical threshold as the original computation. Aggregate
counts, rates, confidence intervals, row count, and the file checksum reproduce
exactly. Median comparisons permit at most the rounding bound encoded in
`reproduce.mjs`.

## Limitations

This is not a promise of future execution. Resting orders may be cancelled
before a live order arrives. The test does not model queue position, network
latency, venue fees, minimum order constraints, market-order protection, or
jurisdiction-specific access.

The results cover one product during one 30-day period. They should not be
generalized to politics, sports, longer expiries, other assets, or future
market regimes without a new versioned run.

## Primary references

- [Polymarket prices and order books](https://docs.polymarket.com/market-data/prices-order-books)
- [Kalshi order-book responses](https://docs.kalshi.com/getting_started/orderbook_responses)
- [Limitless WebSocket book updates](https://docs.limitless.exchange/developers/quickstart/websocket)
- [Binance Wallet Prediction Markets](https://www.binance.com/en/academy/articles/a-guide-to-binance-wallet-prediction-markets)
- [Predexon Predict.fun order-book history](https://docs.predexon.com/api-reference/predictfun/orderbooks)

