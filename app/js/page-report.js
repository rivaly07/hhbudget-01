// Report: the six-month trend, this month against last, the biggest payees — and the CSV download,
// built in the browser from the same store every other page reads.

import {
  addMonths,
  averageDailySpend,
  categoryById,
  categorySpending,
  envelopeState,
  getDatabase,
  monthBounds,
  monthSeries,
  monthTotals,
  savingsRate,
  topPayees,
  transactionsCsv,
  transactionsInMonth,
} from './store.js';
import { money, monthName, percent } from './format.js';
import { $, downloadText, filled, h, initShell, mountMonthBar, renderTable, toast } from './ui.js';
import { barChart } from './charts.js';

let month = initShell('report');

function renderKpis(key) {
  const db = getDatabase();
  const totals = monthTotals(db, key);
  const rate = savingsRate(db, key);
  const perDay = averageDailySpend(db, key);

  const tile = (label, value, meta, tone) => h('div', { class: `kpi ${tone || ''}`.trim() },
    h('span', { class: 'kpi__label' }, label),
    h('span', { class: 'kpi__value' }, value),
    h('span', { class: 'kpi__meta' }, meta));

  filled($('#report-kpis'),
    tile('Income', money(totals.income), `${totals.rows.filter((tx) => tx.amount > 0).length} deposits`, 'kpi--green'),
    tile('Spending', money(totals.spent), `${totals.rows.filter((tx) => tx.amount < 0).length} payments`),
    tile('Savings rate', percent(rate, 1), `${money(totals.saved)} moved to goals`, 'kpi--green'),
    tile('Average day', money(perDay), `across ${monthBounds(key).days} days`, 'kpi--clay'));
}

function renderChart(key) {
  const db = getDatabase();
  const series = monthSeries(db, key, 6);
  filled($('#trend-chart'), barChart(series, { width: 1060, height: 208, highlight: key }));
  $('#chart-sub').textContent = `${monthName(series[0].key)} – ${monthName(series[series.length - 1].key)}`;
  const last = series[series.length - 1];
  const before = series[series.length - 2];
  const delta = last.spent - before.spent;
  $('#chart-note').textContent = delta >= 0
    ? `${money(delta)} more spent than in ${monthName(before.key)}`
    : `${money(-delta)} less spent than in ${monthName(before.key)}`;
}

function renderCompare(key) {
  const db = getDatabase();
  const previousKey = addMonths(key, -1);
  const now = categorySpending(db, key);
  const before = categorySpending(db, previousKey);
  const rows = envelopeState(db, key)
    .map((row) => ({
      category: row.category,
      current: now.get(row.category.id) || 0,
      previous: before.get(row.category.id) || 0,
    }))
    .sort((a, b) => b.current - a.current);

  const totalNow = rows.reduce((sum, row) => sum + row.current, 0);
  const totalBefore = rows.reduce((sum, row) => sum + row.previous, 0);

  const changeCell = (row) => {
    const delta = row.current - row.previous;
    if (delta === 0) return h('span', { class: 'muted' }, 'no change');
    const share = row.previous > 0 ? ` · ${percent(Math.abs(delta) / row.previous)}` : '';
    return h('span', { class: delta > 0 ? 'neg' : 'pos' }, `${delta > 0 ? '+' : '−'}${money(Math.abs(delta))}${share}`);
  };

  const footer = h('tfoot', {}, h('tr', {},
    h('td', {}, 'Every envelope'),
    h('td', { class: 'is-right' }, money(totalNow)),
    h('td', { class: 'is-right' }, money(totalBefore)),
    h('td', { class: 'is-right' }, (() => {
      const delta = totalNow - totalBefore;
      if (delta === 0) return 'no change';
      return `${delta > 0 ? '+' : '−'}${money(Math.abs(delta))}`;
    })())));

  renderTable($('#compare-table'), [
    {
      label: 'Envelope',
      render: (row) => h('span', { class: 'table__payee' },
        h('span', { class: 'dot', style: `background:${row.category.color}` }),
        row.category.name),
    },
    { label: monthName(key), align: 'right', render: (row) => money(row.current) },
    { label: monthName(previousKey), align: 'right', render: (row) => money(row.previous) },
    { label: 'Change', align: 'right', render: changeCell },
  ], rows, { footer });

  $('#compare-sub').textContent = `${money(totalNow)} this month`;
}

function renderPayees(key) {
  const db = getDatabase();
  const rows = topPayees(db, key, 5);
  if (!rows.length) {
    filled($('#top-payees'), h('p', { class: 'empty' }, 'No payments this month yet.'));
    return;
  }
  filled($('#top-payees'), ...rows.map((row) => {
    const category = categoryById(db, row.categoryId);
    return h('div', { class: 'statrow' },
      h('span', { class: 'statrow__label' },
        h('span', { class: 'dot', style: `background:${category.color}` }),
        row.payee),
      h('span', { class: 'statrow__value' }, `${money(row.amount)} · ${row.count}×`));
  }));
}

function renderPace(key) {
  const db = getDatabase();
  const totals = monthTotals(db, key);
  const bounds = monthBounds(key);
  const rows = transactionsInMonth(db, key);
  const biggest = rows.filter((tx) => tx.amount < 0).sort((a, b) => a.amount - b.amount)[0];
  const elapsed = db.household.today.startsWith(key) ? Number(db.household.today.slice(8, 10)) : bounds.days;

  const line = (label, value) => h('div', { class: 'statrow' },
    h('span', { class: 'statrow__label' }, label),
    h('span', { class: 'statrow__value' }, value));

  filled($('#pace'),
    line('Average day', money(averageDailySpend(db, key))),
    line('Largest single payment', biggest ? `${money(-biggest.amount)} · ${biggest.payee}` : 'none yet'),
    line('Transactions', `${rows.length} entries`),
    line('Savings rate', percent(savingsRate(db, key), 1)),
    line('Days elapsed', `${elapsed} of ${bounds.days}`),
    line('Days left', String(Math.max(0, bounds.days - elapsed))));
}

function exportCsv() {
  const db = getDatabase();
  const csv = transactionsCsv(db, month);
  downloadText(`hearth-ledger-${month}.csv`, csv);
  toast(`${monthName(month)} exported · ${transactionsInMonth(db, month).length} rows`);
}

export function render(key) {
  month = key;
  mountMonthBar(key, render);
  renderKpis(key);
  renderChart(key);
  renderCompare(key);
  renderPayees(key);
  renderPace(key);
}

$('#export-csv').addEventListener('click', exportCsv);

render(month);
