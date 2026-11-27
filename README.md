# Hearth & Ledger

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/rivaly07/hhbudget-01/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/rivaly07/hhbudget-01/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

A household budget site for the Alvarez family of four: six linked pages, one store, real arithmetic.
Envelope budgeting, a ledger you can edit, recurring bills, savings goals and a six-month report —
plain HTML, CSS and ES modules, no build step, no network calls, no framework, no CDN.

Every number on every page is derived from a single seeded household (June–October 2026, working
month October 2026). Edits are written to `localStorage`; clearing storage restores the seed.

## Pages

| Page | What it does |
| --- | --- |
| `app/index.html` | Dashboard: month switcher, four KPI cards, category donut with labelled legend, envelope bars, upcoming bills, recent ledger rows, goal mini-bars |
| `app/transactions.html` | Full ledger with month/category/text filters, edit and delete per row, footer totals, CSV export, an add form that posts into the same store |
| `app/budgets.html` | Ten envelope cards with spent/limit/remaining, percent bar, inline limit editor, "Copy limits from last month" |
| `app/bills.html` | Recurring bills with a paid/due/overdue status, "Mark paid" writes a ledger row, next-30-days list and per-envelope totals |
| `app/goals.html` | Four savings goals with progress rings, projected finish dates, contribute/withdraw and a movable monthly amount |
| `app/report.html` | Six-month income-vs-spending bar chart, this-vs-last-month table, top payees, pace and savings rate, CSV export |

## Layout

```
app/
  index.html  transactions.html  budgets.html  bills.html  goals.html  report.html
  css/        base.css  layout.css  components.css
  js/         seed.js  store.js  format.js  ui.js  charts.js
              page-dashboard.js  page-transactions.js  page-budgets.js
              page-bills.js  page-goals.js  page-report.js
screenshots/  1-dashboard.jpg  2-budgets.jpg  3-goals.jpg  4-dashboard-phone.jpg
tools/        shoot.py        (Playwright capture: repo root on 127.0.0.1:8099, JPEG q84 validation)
main.ts      serve.ts         shots.json        vendor/makefun-frontend.ts
```

`main.ts` copies `app/` and `screenshots/` into the output directory and writes `dossier.json`.
`vendor/makefun-frontend.ts` is the gate's own scorer and is left byte-identical.

## Run it

```
node serve.ts
open http://localhost:8080
```

Python 3 and Playwright with Chromium are only needed to re-take the screenshots:

```
python3 tools/shoot.py
```
