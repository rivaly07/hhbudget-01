// Bills: the standing payments in one table, each row able to mark itself paid — which writes a real
// transaction into the ledger — plus the next thirty days and a total per envelope.

import {
  addMonths,
  billState,
  billsMonthlyTotal,
  categoryById,
  getDatabase,
  markBillPaid,
  unmarkBillPaid,
} from './store.js';
import { MONTHS_SHORT, daysBetween, money, monthName, monthShort } from './format.js';
import { $, filled, h, initShell, mountMonthBar, renderTable, toast } from './ui.js';

let month = initShell('bills');

const STATUS_LABEL = {
  paid: 'Paid',
  overdue: 'Overdue',
  due: 'Due today',
  upcoming: 'Scheduled',
};

function renderKpis(key) {
  const db = getDatabase();
  const states = billState(db, key);
  const paid = states.filter((state) => state.paid);
  const open = states.filter((state) => !state.paid);
  const overdue = open.filter((state) => state.status === 'overdue');
  const sum = (rows) => rows.reduce((total, state) => total + state.bill.amount, 0);

  const tile = (label, cents, meta, tone) => h('div', { class: `kpi ${tone || ''}`.trim() },
    h('span', { class: 'kpi__label' }, label),
    h('span', { class: 'kpi__value' }, money(cents)),
    h('span', { class: 'kpi__meta' }, meta));

  filled($('#bill-kpis'),
    tile('Bills this month', billsMonthlyTotal(db), `${states.length} standing payments`),
    tile('Paid so far', sum(paid), `${paid.length} of ${states.length} settled`, 'kpi--green'),
    tile('Still to pay', sum(open), `${open.length} left · ${overdue.length} overdue`, open.length ? 'kpi--clay' : 'kpi--green'),
    tile('Overdue', sum(overdue), overdue.length ? overdue.map((state) => state.bill.name).join(', ') : 'Nothing late', overdue.length ? 'kpi--clay' : 'kpi--green'));
}

function statusCell(state) {
  if (state.paid) return h('span', { class: 'chip chip--paid' }, 'Paid');
  if (state.status === 'overdue') {
    const late = daysBetween(state.due, getDatabase().household.today);
    return h('span', { class: 'chip chip--overdue' }, `Overdue ${late}d`);
  }
  if (state.status === 'due') return h('span', { class: 'chip chip--due' }, 'Due today');
  return h('span', { class: 'chip chip--quiet' }, STATUS_LABEL.upcoming);
}

function actionButton(state, key) {
  if (state.paid) {
    return h('button', {
      class: 'btn btn--sm btn--ghost',
      type: 'button',
      onclick: () => {
        unmarkBillPaid(state.bill.id, key);
        toast(`${state.bill.name} marked unpaid`);
        render(key);
      },
    }, 'Undo');
  }
  return h('button', {
    class: 'btn btn--sm',
    type: 'button',
    onclick: () => {
      markBillPaid(state.bill.id, key);
      toast(`${state.bill.name} paid · ${money(state.bill.amount)} added to the ledger`);
      render(key);
    },
  }, 'Mark paid');
}

function renderTable1(key) {
  const db = getDatabase();
  const states = billState(db, key);
  const total = states.reduce((sum, state) => sum + state.bill.amount, 0);
  const paidTotal = states.filter((state) => state.paid).reduce((sum, state) => sum + state.bill.amount, 0);

  const footer = h('tfoot', {}, h('tr', {},
    h('td', {}, `${states.length} bills`),
    h('td', { class: 'is-right' }, money(total)),
    h('td', {}, monthName(key)),
    h('td', {}, `${money(paidTotal)} paid`),
    h('td', {}, '')));

  renderTable($('#bill-table'), [
    { label: 'Bill', render: (state) => h('span', { class: 'table__payee' }, state.bill.name) },
    { label: 'Amount', align: 'right', render: (state) => money(state.bill.amount) },
    { label: 'Due', render: (state) => `${state.bill.dueDay} ${MONTHS_SHORT[Number(key.split('-')[1]) - 1]}` },
    { label: 'Status', render: statusCell },
    { label: '', align: 'right', render: (state) => actionButton(state, key) },
  ], states, { footer });

  $('#bill-table-sub').textContent = `${money(paidTotal)} of ${money(total)} settled`;
}

function renderNext(key) {
  const db = getDatabase();
  const today = db.household.today;
  const rows = [];
  for (const monthKey of [key, addMonths(key, 1)]) {
    for (const state of billState(db, monthKey)) {
      if (!state.paid) rows.push(state);
    }
  }
  rows.sort((a, b) => (a.due < b.due ? -1 : 1));
  const upcoming = rows
    .filter((state) => state.due >= today)
    .concat(rows.filter((state) => state.due < today))
    .slice(0, 4);

  filled($('#next-list'), ...upcoming.map((state) => {
    const late = state.due < today;
    const wait = daysBetween(today, state.due);
    return h('div', { class: `billrow ${late ? 'billrow--overdue' : ''}`.trim() },
      h('span', { class: 'billrow__date' },
        h('span', { class: 'billrow__day' }, String(Number(state.due.slice(8, 10)))),
        h('span', { class: 'billrow__month' }, monthShort(state.due))),
      h('span', { class: 'billrow__main' },
        h('span', { class: 'billrow__name' }, state.bill.name),
        h('span', { class: 'billrow__meta' }, late ? `${Math.abs(wait)} days late` : wait === 0 ? 'due today' : `in ${wait} days`)),
      h('span', { class: 'billrow__amount' }, money(state.bill.amount)));
  }));
  $('#next-sub').textContent = `${upcoming.length} still ahead`;
}

function renderEnvelopes() {
  const db = getDatabase();
  const byCategory = new Map();
  for (const bill of db.bills) {
    byCategory.set(bill.categoryId, (byCategory.get(bill.categoryId) || 0) + bill.amount);
  }
  const rows = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((sum, [, cents]) => sum + cents, 0);
  filled($('#bill-envelopes'), ...rows.map(([categoryId, cents]) => {
    const category = categoryById(db, categoryId);
    return h('div', { class: 'statrow' },
      h('span', { class: 'statrow__label' },
        h('span', { class: 'dot', style: `background:${category.color}` }),
        category.name),
      h('span', { class: 'statrow__value' }, `${money(cents)} · ${Math.round((cents / total) * 100)}%`));
  }));
}

export function render(key) {
  month = key;
  mountMonthBar(key, render);
  renderKpis(key);
  renderTable1(key);
  renderNext(key);
  renderEnvelopes();
}

render(month);
