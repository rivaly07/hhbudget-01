// Dashboard: the month in one screen — KPIs, envelopes, category donut, bills due, latest lines, goals.

import { getDatabase,
  monthTotals, envelopeState, assignedTotal, transactionsInMonth, categoryById,
  upcomingBills, billState, goalProgress, goalTotalSaved, monthKeyOf, limitFor } from './store.js';
import { money, moneyWhole, monthName, percent, shortDate, daysBetween } from './format.js';
import { $, h, filled, initShell, mountMonthBar, renderTable, toast } from './ui.js';
import { donutChart } from './charts.js';

const db = getDatabase();
let month = initShell('dashboard');

function kpi(label, valueCents, meta, tone = '') {
  const dollars = Math.floor(Math.abs(valueCents) / 100).toLocaleString('en-US');
  const cents = String(Math.abs(valueCents) % 100).padStart(2, '0');
  return h('article', { class: `kpi ${tone}`.trim() },
    h('p', { class: 'kpi__label' }, label),
    h('p', { class: 'kpi__value num' }, `${valueCents < 0 ? '-' : ''}$${dollars}`, h('span', { class: 'kpi__cents' }, `.${cents}`)),
    h('p', { class: 'kpi__meta' }, meta),
  );
}

function renderKpis(totals, envelopes) {
  const over = envelopes.filter((row) => row.over);
  const deposits = totals.rows.filter((tx) => tx.amount > 0).length;
  const payments = totals.rows.filter((tx) => tx.amount < 0).length;
  filled($('#kpis'),
    kpi('Income', totals.income, `${deposits} deposits · salary and bakery`, 'kpi--green'),
    kpi('Spent', totals.spent, `${payments} payments${over.length ? ` · ${over.length} over budget` : ''}`, 'kpi--clay'),
    kpi('Left to spend', totals.left, `${percent(totals.income ? totals.left / totals.income : 0)} of income still unspent`),
    kpi('Saved', totals.saved, `${percent(totals.income ? totals.saved / totals.income : 0, 1)} savings rate · ${db.household.members.split(',')[0]}'s plan`),
  );
}

function renderEnvelopes(envelopes) {
  const shown = envelopes.slice(0, 7);
  filled($('#envelopes'), ...shown.map((row) => h('div', { class: `envelope ${row.over ? 'envelope--over' : ''}`.trim() },
    h('div', { class: 'envelope__top' },
      h('span', { class: 'envelope__name' },
        h('span', { class: 'dot', style: `background:${row.category.color}` }), row.category.name),
      h('span', { class: 'envelope__amounts num' },
        h('b', {}, moneyWhole(row.spent)), ` of ${moneyWhole(row.limit)}`),
      row.over ? h('span', { class: 'envelope__flag' }, `over ${moneyWhole(-row.remaining)}`) : null),
    h('div', { class: `bar ${row.over ? 'bar--over' : ''}`.trim() },
      h('span', { class: 'bar__fill', style: `width:${Math.min(100, Math.round(row.fraction * 100))}%` })),
  )));
  $('#env-sub').textContent = `${monthName(month)} · ${envelopes.length} envelopes`;
  const assigned = assignedTotal(db, month);
  const income = monthTotals(db, month).income;
  $('#env-foot').innerHTML = `<span>Assigned <strong>${moneyWhole(assigned)}</strong> · unassigned <strong>${moneyWhole(income - assigned)}</strong></span>`;
}

function renderDonut(totals) {
  const spending = new Map();
  for (const tx of totals.rows) {
    if (tx.amount >= 0) continue;
    spending.set(tx.categoryId, (spending.get(tx.categoryId) || 0) - tx.amount);
  }
  const ranked = [...spending.entries()]
    .map(([id, value]) => ({ category: categoryById(db, id), value }))
    .filter((entry) => entry.value > 0)
    .sort((a, b) => b.value - a.value);
  const head = ranked.slice(0, 6);
  const rest = ranked.slice(6);
  const segments = head.map((entry) => ({ name: entry.category.name, value: entry.value, color: entry.category.color }));
  if (rest.length) {
    segments.push({
      name: `Other ${rest.length}`,
      value: rest.reduce((sum, entry) => sum + entry.value, 0),
      color: '#b9ad97',
    });
  }
  const legend = segments.map((segment) => h('li', {},
    h('span', { class: 'dot', style: `background:${segment.color}` }),
    h('span', { class: 'legend__name' }, segment.name),
    h('span', { class: 'legend__value' }, moneyWhole(segment.value)),
  ));
  filled($('#donut'), h('div', { class: 'donutwrap' },
    donutChart(segments, { title: 'Spent', size: 146, thickness: 18 }),
    h('ul', { class: 'legend legend--grid' }, ...legend)));
  $('#donut-sub').textContent = `${monthName(month)} · ${segments.length} envelopes`;
}

function billRow(state) {
  const [year, monthNumber, day] = state.due.split('-');
  const late = state.status === 'overdue';
  const distance = daysBetween(db.household.today, state.due);
  const when = late
    ? `overdue since ${shortDate(state.due)}`
    : `due ${shortDate(state.due)}${distance === 0 ? ' — today' : distance === 1 ? ' — tomorrow' : ` — in ${distance} days`}`;
  return h('div', { class: `billrow ${late ? 'billrow--overdue' : ''}`.trim() },
    h('span', { class: 'billrow__date' },
      h('span', { class: 'billrow__day' }, day),
      h('span', { class: 'billrow__month' }, monthName(state.due.slice(0, 7)).slice(0, 3))),
    h('span', { class: 'billrow__main' },
      h('span', { class: 'billrow__name' }, state.bill.name),
      h('span', { class: 'billrow__meta' }, when)),
    h('span', { class: 'billrow__amount' }, moneyWhole(state.bill.amount)),
  );
}

function renderBills() {
  const next = upcomingBills(db, month, 4);
  filled($('#bills'), ...next.map(billRow));
  const all = billState(db, month);
  const unpaid = all.filter((state) => !state.paid);
  $('#bills-sub').textContent = `${unpaid.length} still to pay`;
  const monthly = db.bills.reduce((sum, bill) => sum + bill.amount, 0);
  $('#bills-foot').innerHTML = `<span>${db.bills.length} recurring bills · <strong>${moneyWhole(monthly)}</strong> a month</span>`;
}

function renderRecent(totals) {
  const rows = totals.rows.slice(0, 6);
  renderTable($('#recent'), [
    { label: 'Date', render: (tx) => shortDate(tx.date) },
    { label: 'Payee', render: (tx) => h('span', { class: 'table__payee' }, tx.payee) },
    { label: 'Envelope', render: (tx) => {
      const category = categoryById(db, tx.categoryId);
      return h('span', { class: 'chip' },
        h('span', { class: 'dot', style: `background:${category.color}` }), category.name);
    } },
    { label: 'Amount', align: 'right', render: (tx) => h('span', { class: `amount ${tx.amount > 0 ? 'amount--in' : 'amount--out'}`.trim() },
      `${tx.amount > 0 ? '+' : '−'}${money(Math.abs(tx.amount))}`) },
  ], rows);
  $('#recent-sub').textContent = `latest ${rows.length}`;
  $('#recent-foot').innerHTML = `<span>${totals.rows.length} transactions this month · spending <strong>${moneyWhole(totals.spent)}</strong></span>`;
}

function renderGoals() {
  filled($('#goals'), ...db.goals.map((goal) => {
    const progress = goalProgress(goal);
    return h('div', { class: 'goalmini' },
      h('span', { class: 'goalmini__name' }, goal.name),
      h('span', { class: 'goalmini__meta num' },
        h('span', {}, `${moneyWhole(goal.saved)} of ${moneyWhole(goal.target)}`),
        h('span', {}, percent(progress.fraction))),
      h('div', { class: 'bar' }, h('span', { class: 'bar__fill', style: `width:${Math.round(progress.fraction * 100)}%;background:${goal.color}` })),
    );
  }));
  $('#goals-sub').textContent = `${db.goals.length} goals`;
  $('#goals-foot').innerHTML = `<span>Saved so far <strong>${moneyWhole(goalTotalSaved(db))}</strong></span>`;
}

function render() {
  const totals = monthTotals(db, month);
  const envelopes = envelopeState(db, month);
  $('#page-title').textContent = `${monthName(month).split(' ')[0]} at a glance`;
  $('#page-lede').textContent = `${db.household.members} · ${db.household.place}. Everything below is computed from this month's ledger.`;
  renderKpis(totals, envelopes);
  renderEnvelopes(envelopes);
  renderDonut(totals);
  renderBills();
  renderRecent(totals);
  renderGoals();
  mountMonthBar(month, (next) => {
    month = next;
    render();
    toast(`${monthName(next)} loaded`);
  });
}

render();
window.addEventListener('household:changed', render);
