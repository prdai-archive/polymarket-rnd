# Polymarket Finished-Bet Analyzer

A Next.js 15 + Tailwind v4 + shadcn/ui web app that mirrors a Polymarket
wallet's completed bets with **your** bankroll and shows how that money would
have performed over a chosen window.

Deploys to Cloudflare Workers via [`@opennextjs/cloudflare`](https://opennext.js.org/cloudflare)
using `wrangler.jsonc`.

## What it does

For every completed market the tracked wallet held inside your date window:

- groups all outcome rows for that market together
- computes the wallet's `total_in`, `realized_pnl`, `roi_pct`
- splits **your initial investment** across those markets in proportion to
  what the wallet put in each one (`weight_i = market.totalIn / sum_in_window`)
- applies each market's ROI% to your slice
- charts the cumulative copied portfolio value over time

Backed by Polymarket's public `closed-positions` and `public-profile` endpoints.

## Stack

- Next.js 15 (App Router, edge runtime API route)
- Tailwind v4 + shadcn/ui (New York, neutral)
- recharts for the timeline chart
- react-day-picker via shadcn `Calendar` for the date range
- zod for request validation
- `@opennextjs/cloudflare` + `wrangler` for deploy

## Local development

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

## Preview the Worker bundle locally

```bash
npm run preview
```

This builds with OpenNext and runs the Worker locally via `wrangler dev`.

## Deploy to Cloudflare

1. Authenticate with Cloudflare in your browser:

   ```bash
   npx wrangler login
   ```

2. (Optional) If your login has multiple Cloudflare accounts, pin the right
   one in `wrangler.jsonc`:

   ```jsonc
   "account_id": "<your-account-id>"
   ```

3. Deploy:

   ```bash
   npm run deploy
   ```

   This runs `opennextjs-cloudflare build && opennextjs-cloudflare deploy`.

## Project layout

```
app/
  layout.tsx             root layout + Sonner toaster
  page.tsx               home page shell
  globals.css            Tailwind v4 + shadcn theme tokens
  api/analyze/route.ts   edge route: fetch + filter + group + report
components/
  analyzer-view.tsx      stateful container (loading / error / result)
  analyzer-form.tsx      address + capital + date range form
  results-view.tsx       summary + tabs (chart / markets)
  summary-cards.tsx      4 KPI cards
  markets-table.tsx      per-market table with copied allocations
  timeline-chart.tsx     cumulative portfolio value area chart
  ui/                    shadcn primitives
lib/
  utils.ts               cn + number/date formatters
  polymarket/
    types.ts             AnalysisReport / MarketResult / TimelinePoint / ...
    client.ts            paginated fetch of closed-positions + profile
    analyze.ts           filter / group / weight / build report + timeline
wrangler.jsonc           Cloudflare Worker config (assets binding)
open-next.config.ts      OpenNext Cloudflare adapter config
next.config.ts           dev-time OpenNext bindings init
```

## Caveats

- **Finished bets only.** Open positions are not included.
- **Proportional, no rebalancing.** The model assumes you mirror the wallet's
  market allocation in proportion at the moment each market closed; it does
  not simulate fill timing or capital reuse.
- **Free tier subrequest limit.** Cloudflare Workers free plan caps at 50
  subrequests; pagination is hard-capped at 25 pages × 200 rows = 5,000
  closed positions. Heavier wallets need the paid tier.
- **Not investment advice.**
