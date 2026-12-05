# Astrophi — Fund the order you already sold

**Live demo:** https://astrophi-fund-flow.base44.app

Astrophi replaces factoring for B2B wholesale trade. When a brand lands a big wholesale order it often can't carry net-30 terms — production has to be paid for now, but the buyer pays later. Astrophi catches the transaction the moment it happens and funds it, backed by the buyer's credit instead of the seller's balance sheet.

## How it works — the webhook funding flow

1. **A wholesale order is paid** (e.g. through Shopify B2B) and fires a signed webhook: `wholesale.order.paid`.
2. **Astrophi catches the webhook** and automatically opens a funding case — no paperwork, no duplicate cases.
3. **AI pre-assessment** evaluates the order: eligibility, buyer credit, supplier history, and a suggested advance.
4. **A capital partner approves** and pays the supplier directly — in the demo flow, disbursement lands in minutes, not net-30.
5. **The funded balance works while it waits.** Instead of sitting idle in stablecoins, the order balance is held in liquid **tokenized stocks on Base** (bSPY, bAAPL, bMSFT, bNVDA, bQQQ, bCOIN) until the terms cycle settles.

## What's in this repo

A self-contained front-end demo of the Astrophi workspace (Vite + React + TypeScript):

- **Overview** — treasury and funding pipeline at a glance
- **Funding Cases** — per-order cases with webhook payloads, pre-assessment reports, and Base tokenized-stock allocations
- **Webhook Stream** — the live event feed (`wholesale.order.paid` → `case.pre_assessed` → `partner.approved` → `base.stock.minted` → `supplier.payout.sent`), plus a simulator to fire a new order webhook
- **Base Treasury** — tokenized-stock positions backing active orders, with performance vs. an idle-stablecoin baseline. It also includes a **simulated Base wallet** holding 799,000 USDC: enter a recipient address and an amount to run the full withdraw flow as a live simulation — nothing settles onchain (the real Base balance is 0 USDC), and a reset restores the simulated balance to 799,000 USDC.
- **Ledger** — supplier payouts, Base stock mints/rebalances, and settlements

All data in this demo is fictional seed data for illustration.

## Run it locally

```bash
npm install
npm run dev
```

Then open the local URL Vite prints (default port 3000).

Other scripts: `npm run build` (production build), `npm run preview`, `npm run lint` (type-check).

## Built for Base Stocks Maxxing

This demo was built for **Base Stocks Maxxing Season** (submissions close December 12, 2026) — Base's builder competition for the next generation of tokenized stock products. Astrophi's angle: trade finance where the working capital itself lives in tokenized stocks on Base.

*Demo build — the production Astrophi codebase is private.*
