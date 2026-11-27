// Budgets: one card per envelope, a working limit editor on each, and the month's assignment arithmetic
// across the top. Every number comes from the store, so a limit set here moves the dashboard too.

import {
  assignedTotal,
  copyLimitsFromPrevious,
  envelopeState,
  getDatabase,
  lastMonthWithBudgets,
  monthTotals,
  setBudgetLimit,
} from './store.js';
import { money, monthName, percent } from './format.js';
import { $, filled, h, initShell, mountMonthBar, toast } from './ui.js';

let month = initShell('budgets');

function totalOf(rows) {
  return rows.reduce((sum, row) => sum + row.limit, 0);
}

function renderKpis(monthKey) {
  const db = getDatabase();
  const totals = monthTotals(db, monthKey);
  const rows = envelopeState(db, monthKey);
  const assigned = assignedTotal(db, monthKey);
  const unassigned = totals.income - assigned;
  const over = rows.filter((row) => row.over);
  const overspend = over.reduce((sum, row) => sum + (row.spent - row.limit), 0);

  const tile = (label, value, meta, tone) => h('div', { class: `kpi ${tone || ''}`.trim() },
    h('span', { class: 'kpi__label' }, label),
    h('span', { class: 'kpi__value' }, money(value)),
    h('span', { class: 'kpi__meta' }, meta));

  filled($('#budget-kpis'),
    tile('Income this month', totals.income, `${totals.rows.filter((tx) => tx.amount > 0).length} deposits`, 'kpi--green'),
    tile('Assigned to envelopes', assigned, `${rows.length} envelopes · ${percent(totals.income ? assigned / totals.income : 0)} of income`),
    tile('Still unassigned', unassigned, unassigned >= 0 ? 'Ready for the next envelope' : 'More assigned than came in', unassigned >= 0 ? '' : 'kpi--clay'),
    tile('Over budget', overspend, over.length ? `${over.length} envelope${over.length > 1 ? 's' : ''}: ${over.map((row) => row.category.name).join(', ')}` : 'Nothing over its limit', overspend ? 'kpi--clay' : 'kpi--green'),
  );
}

function envelopeCard(row, monthKey) {
  const { category, limit, spent, remaining, fraction, over } = row;
  const pct = Math.round(fraction * 100);
  const form = h('form', { class: 'limitrow', novalidate: true },
    h('label', { class: 'limitrow__label', for: `limit-${category.id}` }, 'Limit'),
    h('span', { class: 'limitrow__field' },
      h('span', { class: 'limitrow__currency' }, '$'),
      h('input', {
        id: `limit-${category.id}`,
        name: 'limit',
        type: 'number',
        min: '0',
        step: '1',
        value: (limit / 100).toFixed(0),
        inputmode: 'decimal',
        'aria-label': `${category.name} monthly limit in dollars`,
      })),
    h('button', { class: 'btn btn--sm', type: 'submit' }, 'Set'));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = form.querySelector('input');
    const dollars = Number(input.value);
    if (!Number.isFinite(dollars) || dollars < 0) {
      input.focus();
      return;
    }
    setBudgetLimit(monthKey, category.id, Math.round(dollars * 100));
    toast(`${category.name} limit set to ${money(Math.round(dollars * 100))}`);
    render(monthKey);
  });

  return h('article', { class: `card envcard ${over ? 'envcard--over' : ''}`.trim() },
    h('header', { class: 'envcard__head' },
      h('span', { class: 'envcard__name' },
        h('span', { class: 'dot', style: `background:${category.color}` }),
        category.name),
      h('span', { class: `envcard__tag ${over ? 'envcard__tag--over' : ''}`.trim() }, `${pct}%`)),
    h('div', { class: 'envcard__amounts' },
      h('span', { class: 'envcard__spent' }, money(spent)),
      h('span', { class: 'envcard__of' }, `of ${money(limit)}`)),
    h('div', { class: `bar ${over ? 'bar--over' : ''}`.trim(), role: 'img', 'aria-label': `${category.name}: ${percent(limit ? spent / limit : 0)} of the limit spent` },
      h('div', { class: 'bar__fill', style: `width:${Math.min(100, Math.round(fraction * 100))}%` })),
    h('div', { class: 'envcard__meta' },
      h('span', {}, over ? `Over by ${money(spent - limit)}` : `${money(remaining)} left`),
      h('span', { class: 'muted' }, `${percent(limit ? spent / limit : 0)} of the envelope`)),
    form);
}

function renderHowto(monthKey) {
  const db = getDatabase();
  const totals = monthTotals(db, monthKey);
  const rows = envelopeState(db, monthKey);
  const assigned = totalOf(rows);
  const previous = lastMonthWithBudgets(db, monthKey);
  filled($('#howto'),
    h('div', { class: 'statrow' }, h('span', { class: 'statrow__label' }, 'Income banked'), h('span', { class: 'statrow__value' }, money(totals.income))),
    h('div', { class: 'statrow' }, h('span', { class: 'statrow__label' }, 'Limits across every envelope'), h('span', { class: 'statrow__value' }, money(assigned))),
    h('div', { class: 'statrow' }, h('span', { class: 'statrow__label' }, 'Left to assign'), h('span', { class: 'statrow__value' }, money(totals.income - assigned))),
    h('div', { class: 'statrow' }, h('span', { class: 'statrow__label' }, 'Limits copied from'), h('span', { class: 'statrow__value' }, previous ? monthName(previous) : 'no earlier month')));
  $('#howto-sub').textContent = `${monthName(monthKey)} · ${rows.length} envelopes`;
}

export function render(monthKey) {
  month = monthKey;
  mountMonthBar(monthKey, render);
  renderKpis(monthKey);
  renderHowto(monthKey);
  const db = getDatabase();
  const rows = envelopeState(db, monthKey);
  filled($('#envelopes'), ...rows.map((row) => envelopeCard(row, monthKey)));
}

$('#copy-limits').addEventListener('click', () => {
  const db = getDatabase();
  const previous = lastMonthWithBudgets(db, month);
  if (!previous) {
    toast('There is no earlier month with limits to copy.');
    return;
  }
  const count = copyLimitsFromPrevious(month);
  toast(`Copied ${count} limits from ${monthName(previous)}`);
  render(month);
});

render(month);
