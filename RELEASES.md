# Release history

## v2.0.0 — 2026-07-26

Current research release:

- fixed 30-day UTC window;
- 2,880 contracts and 8,640 lifecycle observations per venue;
- 34,560 total observations;
- deterministic UTC-day block-bootstrap intervals;
- immutable lifecycle checksum
  `3e07c6fadcddff0e4bc085971aed6eb9b4e56bcc10d5f5adb279440f8d1be55c`.

## v1.0.0 — 2026-07-22

Superseded 24-hour pilot. It is retained at the
[canonical report](https://depthfeed.com/arena/liquidity#methodology) for
auditability but is too narrow for venue-wide conclusions.

Releases are never overwritten in place. A correction or new observation
window receives new dated artifacts, a new checksum, and a new release tag
while the canonical report URL remains stable.

