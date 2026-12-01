# UK Stock Market Terminal

A real-time web application for exploring the London Stock Exchange (UK stock market):

1. **All Major UK Stock Market Indices** — FTSE 100 (`^FTSE`), FTSE 250 (`^FTMC`), FTSE 350 (`^FTLC`), FTSE SmallCap (`^FTSC`), FTSE All-Share (`^FTAS`), and FTSE AIM All-Share (`^FTAI`), with live levels, 1-day changes, and 3-month performance sparklines.
2. **All Constituent Stocks** — Searchable, sortable, sector-filterable table covering 100 FTSE 100, 250 FTSE 250, 350 FTSE 350, FTSE SmallCap, FTSE All-Share, and leading FTSE AIM constituents.
3. **Market Capitalisation of Every Share** — Live GBP market capitalisation with proportional size bars, index weight (%), sector market-cap breakdown, and an interactive Market Cap Heatmap view.
4. **3-Month Share Price History** — Inline 3-month sparklines & 3M returns for every stock in the table, plus an interactive detail drawer with daily OHLCV 3-month charts, volume bars, benchmark comparison vs the parent index, daily price table, GBp/GBP (£) toggle, and CSV export.

## Quick Start

```bash
# Development mode (API server on :3001 + Vite dev server on :5173)
npm run dev

# Or build and run as a single server on http://localhost:3001
npm run build
npm start
```

## Refresh Constituent Lists

To re-sync the FTSE constituent lists from Wikipedia and validate tickers against Yahoo Finance:

```bash
npm run sync-constituents
```
