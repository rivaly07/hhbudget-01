// Transactions: the full ledger with filters, plus the form that writes a line into it and the row actions.

import { getDatabase, transactionsInMonth, categoryById, accountById, monthTotals,
  addTransaction, updateTransaction, deleteTransaction, transactionsCsv, envelopeState, monthKeyOf } from './store.js';
import { money, moneyWhole, monthName, shortDate, percent } from './format.js';
import { $, h, filled, initShell, mountMonthBar, renderTable, formDialog, confirmDialog, toast, downloadText } from './ui.js';

const db = getDatabase();
let month = initShell('transactions');
const filters = { category: 'all', account: 'all', query: '' };

function optionList(select, items, includeAll, allLabel) {
  filled(select,
    includeAll ? h('option', { value: 'all' }, allLabel) : null,
    ...items.map((item) => h('option', { value: item.id }, item.name)));
}

function setupControls() {
  optionList($('#filter-category'), db.categories, true, 'All envelopes');
  optionList($('#filter-account'), db.accounts, true, 'All accounts');
  optionList($('#add-category'), db.categories.filter((category) => category.kind === 'expense'), false);
  optionList($('#add-account'), db.accounts, false);
  const today = db.household.today;
  $('#add-date').value = monthKeyOf(today) === month ? today : `${month}-01`;
  $('#add-date').min = '2026-01-01';
}

function visibleRows() {
  const query = filters.query.trim().toLowerCase();
  return transactionsInMonth(db, month).filter((tx) => {
    if (filters.category !== 'all' && tx.categoryId !== filters.category) return false;
    if (filters.account !== 'all' && tx.accountId !== filters.account) return false;
    if (query && !`${tx.payee} ${tx.note}`.toLowerCase().includes(query)) return false;
    return true;
  });
}

function rowActions(tx) {
  return h('span', { class: 'rowactions' },
    h('button', {
      class: 'btn btn--sm btn--icon',
      type: 'button',
      title: `Edit ${tx.payee}`,
      onclick: () => editTransaction(tx),
    }, 'Edit'),
    h('button', {
      class: 'btn btn--sm btn--icon btn--danger',
      type: 'button',
      title: `Delete ${tx.payee}`,
      onclick: () => removeTransaction(tx),
      'aria-label': `Delete ${tx.payee}`,
    }, '×'));
}

function renderLedger() {
  const rows = visibleRows();
  renderTable($('#ledger'), [
    { label: 'Date', render: (tx) => h('span', { class: 'num' }, shortDate(tx.date)) },
    { label: 'Payee', render: (tx) => h('span', { class: 'table__payee' }, tx.payee,
      tx.note ? h('span', { class: 'table__note' }, tx.note) : null) },
    { label: 'Envelope', render: (tx) => {
      const category = categoryById(db, tx.categoryId);
      return h('span', { class: 'chip' }, h('span', { class: 'dot', style: `background:${category.color}` }), category.name);
    } },
    { label: 'Account', render: (tx) => h('span', { class: 'muted' }, accountById(db, tx.accountId).short) },
    { label: 'Amount', align: 'right', render: (tx) => h('span', {
      class: `amount ${tx.amount > 0 ? 'amount--in' : 'amount--out'}`,
    }, `${tx.amount > 0 ? '+' : '−'}${money(Math.abs(tx.amount))}`) },
    { label: '', align: 'right', render: rowActions },
  ], rows, { empty: 'No lines match these filters.' });

  const income = rows.filter((tx) => tx.amount > 0).reduce((sum, tx) => sum + tx.amount, 0);
  const spent = rows.filter((tx) => tx.amount < 0).reduce((sum, tx) => sum - tx.amount, 0);
  const total = transactionsInMonth(db, month).length;
  $('#ledger-count').textContent = `${rows.length} of ${total} lines · ${monthName(month)}`;
  $('#ledger-foot').innerHTML = rows.length
    ? `<span>${rows.length} shown · in <strong>${moneyWhole(income)}</strong> · out <strong>${moneyWhole(spent)}</strong></span>`
    : '<span>Nothing to total</span>';
  $('#ledger-net').textContent = rows.length ? `net ${income - spent >= 0 ? '+' : '−'}${moneyWhole(Math.abs(income - spent))}` : '';
}

function renderMonthBox() {
  const totals = monthTotals(db, month);
  const envelopes = envelopeState(db, month);
  const over = envelopes.filter((row) => row.over);
  const rows = [
    ['Income', moneyWhole(totals.income), 'in'],
    ['Spent', moneyWhole(totals.spent), 'out'],
    ['Left to spend', moneyWhole(totals.left), ''],
    ['Saved', `${moneyWhole(totals.saved)} · ${percent(totals.income ? totals.saved / totals.income : 0, 1)}`, 'in'],
    ['Over budget', over.length ? `${over.length} ${over.length === 1 ? 'envelope' : 'envelopes'}` : 'none', over.length ? 'out' : ''],
  ];
  filled($('#monthbox'), ...rows.map(([label, value, tone]) => h('div', {
    class: 'billrow',
    style: 'gap:8px',
  },
  h('span', { class: 'billrow__main' }, h('span', { class: 'billrow__name' }, label)),
  h('span', { class: `billrow__amount ${tone === 'out' ? 'neg' : tone === 'in' ? 'pos' : ''}`.trim() }, value))));
  $('#monthbox-sub').textContent = `${transactionsInMonth(db, month).length} lines`;
}

function editTransaction(tx) {
  formDialog({
    title: 'Edit transaction',
    subtitle: `${shortDate(tx.date)} · ${categoryById(db, tx.categoryId).name}`,
    submitLabel: 'Save changes',
    fields: [
      { name: 'date', label: 'Date', type: 'date', value: tx.date },
      { name: 'payee', label: 'Payee', value: tx.payee, span2: true },
      { name: 'category', label: 'Envelope', type: 'select', value: tx.categoryId,
        options: db.categories.map((category) => ({ value: category.id, label: category.name })) },
      { name: 'account', label: 'Account', type: 'select', value: tx.accountId,
        options: db.accounts.map((account) => ({ value: account.id, label: account.name })) },
      { name: 'direction', label: 'Direction', type: 'select', value: tx.amount > 0 ? 'in' : 'out',
        options: [{ value: 'out', label: 'Money out' }, { value: 'in', label: 'Money in' }] },
      { name: 'amount', label: 'Amount (USD)', type: 'number', step: '0.01', min: '0.01', value: (Math.abs(tx.amount) / 100).toFixed(2) },
      { name: 'note', label: 'Note', value: tx.note || '', span2: true, required: false },
    ],
    onSubmit: (values) => {
      const amount = Math.round(Number(values.amount) * 100);
      if (!values.payee.trim() || !Number.isFinite(amount) || amount <= 0) {
        toast('A payee and an amount above zero, please');
        return false;
      }
      updateTransaction(tx.id, {
        date: values.date,
        payee: values.payee.trim(),
        categoryId: values.category,
        accountId: values.account,
        amount: values.direction === 'in' ? amount : -amount,
        note: values.note.trim(),
      });
      toast('Transaction updated');
      return true;
    },
  });
}

async function removeTransaction(tx) {
  const yes = await confirmDialog({
    title: 'Delete this transaction?',
    body: `${tx.payee} · ${shortDate(tx.date)} · ${money(Math.abs(tx.amount))}. The month totals move with it.`,
    confirmLabel: 'Delete it',
    danger: true,
  });
  if (!yes) return;
  deleteTransaction(tx.id);
  toast('Transaction deleted');
}

function wire() {
  $('#filter-category').addEventListener('change', (event) => {
    filters.category = event.target.value;
    renderLedger();
  });
  $('#filter-account').addEventListener('change', (event) => {
    filters.account = event.target.value;
    renderLedger();
  });
  $('#filter-search').addEventListener('input', (event) => {
    filters.query = event.target.value;
    renderLedger();
  });
  $('#filter-clear').addEventListener('click', () => {
    filters.category = 'all';
    filters.account = 'all';
    filters.query = '';
    $('#filter-category').value = 'all';
    $('#filter-account').value = 'all';
    $('#filter-search').value = '';
    renderLedger();
  });
  $('#export-csv').addEventListener('click', () => {
    downloadText(`hearth-ledger-${month}.csv`, transactionsCsv(db, month));
    toast(`CSV of ${monthName(month)} downloaded`);
  });

  $('#add-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.target;
    const payee = form.payee.value.trim();
    const amount = Math.round(Number(form.amount.value) * 100);
    if (!payee) {
      toast('Who was paid?');
      form.payee.focus();
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      toast('Enter an amount above zero');
      form.amount.focus();
      return;
    }
    const date = form.date.value || `${month}-01`;
    const tx = addTransaction({
      date,
      payee,
      categoryId: form.category.value,
      accountId: form.account.value,
      amount: form.direction.value === 'in' ? amount : -amount,
      note: form.note.value,
    });
    if (monthKeyOf(date) !== month) {
      month = monthKeyOf(date);
      setMonth(month);
    }
    form.payee.value = '';
    form.amount.value = '';
    form.note.value = '';
    toast(`${money(Math.abs(tx.amount))} added to ${monthName(monthKeyOf(tx.date))}`);
    form.payee.focus();
  });
}

function setMonth(next) {
  month = next;
  const today = db.household.today;
  $('#add-date').value = monthKeyOf(today) === month ? today : `${month}-01`;
  render();
}

function render() {
  renderLedger();
  renderMonthBox();
  mountMonthBar(month, (next) => {
    setMonth(next);
    toast(`${monthName(next)} loaded`);
  });
}

setupControls();
wire();
render();
window.addEventListener('household:changed', render);
