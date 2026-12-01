# UK Markets Made Simple

A beginner-friendly dashboard for following London Stock Exchange indices and shares in plain English — powered by live/delayed LSE market data.

## Highlights

- **Plain-English Market Overview**: Track **FTSE 100**, **FTSE 250**, **FTSE 350**, **FTSE SmallCap**, **FTSE All-Share**, and **FTSE AIM All-Share** with a `£1,000` investment illustration, **1 week / 1 month / 3 months** period toggle, and interactive Recharts area chart.
- **Daily Highlights**: See **Today's mood** (`X of Y companies are up`), plus clickable **Biggest riser** and **Biggest faller** cards.
- **Friendly Company Explorer**: Search by company name, ticker, or sector; filter by **Biggest**, **Rising**, **Falling**, or **Following (n)** (saved in `localStorage`), or browse by sector.
- **3-Month Share Price Side Panel**: Tap any company for a 3-month price chart, 4 plain-English fact tiles (3-month change, company size / market value, price in £, and shares traded), expandable daily 3-month price table with CSV export, and one-tap **Follow this company**.
- **Accessible Warm Paper Design**: Built with semantic `oklch` design tokens (warm paper light default + `.dark` mode toggle), **Manrope** + **IBM Plex Mono** typography, dotted-underline tooltips for market terms, and arrows paired with colours on every move.
- **Shareable URLs**: Selected index, period, and filter stay synced in the URL (`?index=FTSE100&period=3m&filter=biggest`).

## Quick Start

```bash
# Development mode (API on :3001 + Vite on :5173)
npm run dev

# Production build + single local server on http://localhost:3001
npm run build
npm start
```

## Deploy

Deployed on **Vercel** with serverless API functions in `api/` (`api/indices.js`, `api/constituents.js`, `api/stock-history.js`, `api/health.js`, `api/cache-clear.js`).

*Disclaimer: Live and delayed London Stock Exchange market data provided via Yahoo Finance for general information only — not financial advice.*
