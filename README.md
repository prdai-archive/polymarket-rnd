# Polymarket Finished-Bet Analyzer

This repo now does one job:

- take a Polymarket wallet
- take a bankroll
- take a time window
- show how that bankroll would have performed if it was split across that wallet's completed bets

It is intentionally simple. No live copy-trading nonsense, no replay engine, no pretending the public APIs are cleaner than they are.

## What It Uses

The analyzer is built around Polymarket's public `closed-positions` endpoint.

Why:

- `closed-positions` already gives finished accounting fields like `totalBought`, `realizedPnl`, and close `timestamp`
- the same market can show up as multiple rows, usually one per outcome
- grouping those rows by `conditionId` gives one finished market-level result

For each grouped market:

- `total_in = sum(totalBought)`
- `pnl = sum(realizedPnl)`
- `total_out = total_in + pnl`
- `roi_pct = pnl / total_in * 100`

Then your bankroll is split across the selected finished markets in proportion to `total_in`.

## Why Not Rebuild From Trades

Because the public lower-level endpoints are annoying and not a clean source of truth for this use case:

- `trades` defaults `takerOnly=true`
- `activity` mixes `TRADE`, `REDEEM`, and other event types
- neither is as clean as `closed-positions` for "what was the finished result of this market"

So this tool uses the simplest API layer that already gives the answer.

## CLI

Run:

```bash
go run . analyze \
  --address 0xd0d6053c3c37e727402d84c14069780d360993aa \
  --capital 1000 \
  --start 2025-12-17 \
  --end 2026-01-20 \
  --out ./out
```

Flags:

- `--address` wallet address to analyze
- `--capital` bankroll in USDC
- `--start` start of window, either `YYYY-MM-DD` or RFC3339
- `--end` end of window, either `YYYY-MM-DD` or RFC3339
- `--out` output directory

Date behavior:

- `YYYY-MM-DD` start means `00:00:00Z` on that day
- `YYYY-MM-DD` end is treated as end-exclusive on the next day
- example: `--end 2026-01-20` includes the full day of January 20, 2026

## Outputs

The command writes:

- `markets.csv` one row per completed grouped market
- `timeline.csv` cumulative copied PnL and portfolio value by market close time
- `summary.json` top-level totals for the run
- `cumulative-value.svg` simple portfolio-value graph

## Example Result

For the sample wallet `0xd0d6053c3c37e727402d84c14069780d360993aa`, running:

```bash
go run . analyze \
  --address 0xd0d6053c3c37e727402d84c14069780d360993aa \
  --capital 1000 \
  --start 2025-12-17 \
  --end 2026-01-20 \
  --out /tmp/polymarket-rnd-sample
```

produced:

- `27` completed markets
- source total in: `35062.016989` USDC
- source total out: `35138.865764` USDC
- source ROI: `0.219180%`
- copied final value from `1000` USDC: `1002.191796` USDC

## Caveat

This is a completed-bet analyzer, not a full portfolio simulator.

It answers:

- "If I followed this wallet's finished bets in this window, how would my money have done?"

It does not answer:

- exact overlapping-capital reuse
- live copy-trading timing
- unrealized PnL for still-open positions
- fill-by-fill execution quality
