# Stockroom

Small-shop inventory board. See what is running low, get a restock list grouped by supplier, and move stock with one click. Import and export CSV, and it remembers your data in the browser.

**Live demo:** https://mahmoud-y0usef.github.io/stockroom/

![Overview](screenshots/desktop-overview.png)

## Features

- Stock table with search and All / Low / Out filters
- Status from the reorder level: In stock, Low (at or under the level), Out (zero)
- Quick adjust: -1 and +10 per product, never below zero
- Restock list grouped by supplier, with a suggested quantity (up to twice the reorder level) and an estimated cost
- CSV import (updates existing SKUs, reports bad lines and keeps the good ones) and CSV export
- Data is stored in `localStorage`, no backend

| Import with a bad line and the Low filter | Phone |
|---|---|
| ![Import](screenshots/desktop-import-low-filter.png) | ![Phone](screenshots/mobile-overview.png) |

## CSV format

```
sku,name,qty,reorder_level,unit_cost,supplier
HB-040,Honey jar 500g,6,10,5.2,Nile Foods
```

`supplier` is optional. Try `sample-stock.csv`.

## Stack

Vue 3 (`<script setup>`), TypeScript, Vite, Vitest. The logic (status, restock plan, CSV parsing) lives in `src/lib/inventory.ts` and has 10 unit tests.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests
npm run build    # outputs to docs/ (used by GitHub Pages)
```
