// The single source of truth: loads the seeded household into localStorage once, then answers every page's
// question about it — month totals, envelope state, bills due, goal projections — and owns every change.

import { seedDatabase } from './seed.js';

const STORAGE_KEY = 'hearth-ledger/household/v1';
const MONTH_KEY = 'hearth-ledger/month/v1';

let cache = null;

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

function writeStorage(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (error) {
    // A browser with storage switched off still gets a working session; it just forgets on reload.
  }
}

/** The household, seeded on first visit. */
export function getDatabase() {
  if (cache) return cache;
  const stored = readStorage();
  cache = stored && stored.version === 1 ? stored : seedDatabase();
  if (!stored) writeStorage(cache);
  return cache;
}

/** Persist the in-memory household after a change and tell the page about it. */
export function commit() {
  writeStorage(cache);
  window.dispatchEvent(new CustomEvent('household:changed'));
}

export function resetDatabase() {
  cache = seedDatabase();
  writeStorage(cache);
  window.dispatchEvent(new CustomEvent('household:changed'));
}

// ---------- months ----------

export function monthKeyOf(iso) {
  return iso.slice(0, 7);
}

export function addMonths(key, delta) {
  const [year, month] = key.split('-').map(Number);
  const index = year * 12 + (month - 1) + delta;
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  return `${y}-${String(m).padStart(2, '0')}`;
}

export function monthRange(db) {
  const months = new Set(Object.keys(db.budgets));
  for (const tx of db.transactions) months.add(monthKeyOf(tx.date));
  return [...months].sort();
}

export function monthBounds(key) {
  const [year, month] = key.split('-').map(Number);
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { first: `${key}-01`, last: `${key}-${String(days).padStart(2, '0')}`, days };
}

export function getCurrentMonth() {
  const db = getDatabase();
  let stored = null;
  try {
    stored = localStorage.getItem(MONTH_KEY);
  } catch (error) {
    stored = null;
  }
  if (stored && /^\d{4}-\d{2}$/.test(stored)) return stored;
  return db.household.seedMonth;
}

export function setCurrentMonth(key) {
  try {
    localStorage.setItem(MONTH_KEY, key);
  } catch (error) {
    // ignore: the month simply follows the default on the next page.
  }
}

// ---------- lookups ----------

export function categoryById(db, id) {
  return db.categories.find((category) => category.id === id) || db.categories[0];
}

export function accountById(db, id) {
  return db.accounts.find((account) => account.id === id) || db.accounts[0];
}

export function transactionsInMonth(db, key) {
  return db.transactions
    .filter((tx) => monthKeyOf(tx.date) === key)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function limitFor(db, key, categoryId) {
  const month = db.budgets[key];
  if (month && typeof month[categoryId] === 'number') return month[categoryId];
  const previous = sortedBudgetMonths(db).filter((m) => m < key).pop();
  if (previous && typeof db.budgets[previous][categoryId] === 'number') return db.budgets[previous][categoryId];
  return categoryById(db, categoryId).limit;
}

function sortedBudgetMonths(db) {
  return Object.keys(db.budgets).sort();
}

// ---------- derived: one month ----------

export function monthTotals(db, key) {
  const rows = transactionsInMonth(db, key);
  let income = 0;
  let spent = 0;
  let saved = 0;
  for (const tx of rows) {
    if (tx.amount > 0) income += tx.amount;
    else {
      spent += -tx.amount;
      if (tx.categoryId === 'savings') saved += -tx.amount;
    }
  }
  return { income, spent, saved, spentOnLiving: spent - saved, left: income - spent, rows };
}

export function categorySpending(db, key) {
  const totals = new Map();
  for (const tx of transactionsInMonth(db, key)) {
    if (tx.amount >= 0) continue;
    totals.set(tx.categoryId, (totals.get(tx.categoryId) || 0) - tx.amount);
  }
  return totals;
}

/** Envelope state for every expense category, biggest first, with the over-budget flag. */
export function envelopeState(db, key) {
  const spending = categorySpending(db, key);
  return db.categories
    .filter((category) => category.kind === 'expense')
    .map((category) => {
      const limit = limitFor(db, key, category.id);
      const spent = spending.get(category.id) || 0;
      const remaining = limit - spent;
      return {
        category,
        limit,
        spent,
        remaining,
        fraction: limit > 0 ? spent / limit : spent > 0 ? 1 : 0,
        over: spent > limit,
      };
    })
    .sort((a, b) => b.spent - a.spent);
}

export function assignedTotal(db, key) {
  return db.categories
    .filter((category) => category.kind === 'expense')
    .reduce((sum, category) => sum + limitFor(db, key, category.id), 0);
}

export function lastMonthWithBudgets(db, key) {
  const months = sortedBudgetMonths(db).filter((month) => month < key);
  return months.length ? months[months.length - 1] : null;
}

// ---------- derived: bills ----------

function dueDate(key, day) {
  const { days } = monthBounds(key);
  const clamped = Math.min(day, days);
  return `${key}-${String(clamped).padStart(2, '0')}`;
}

/** Every bill with its state in a month: paid, overdue, due, or scheduled. */
export function billState(db, key) {
  const today = db.household.today;
  return db.bills.map((bill) => {
    const paid = bill.paid.includes(key);
    const due = dueDate(key, bill.dueDay);
    let status = 'upcoming';
    if (paid) status = 'paid';
    else if (due < today) status = 'overdue';
    else if (due === today) status = 'due';
    return { bill, paid, due, status };
  });
}

/** The next few bills that still want money, earliest first, across the month boundary. */
export function upcomingBills(db, key, count = 3) {
  const today = db.household.today;
  const candidates = [];
  for (const month of [key, addMonths(key, 1)]) {
    for (const state of billState(db, month)) {
      if (state.paid) continue;
      candidates.push(state);
    }
  }
  candidates.sort((a, b) => (a.due < b.due ? -1 : 1));
  const overdue = candidates.filter((state) => state.due < today);
  const ahead = candidates.filter((state) => state.due >= today);
  return [...overdue, ...ahead].slice(0, count);
}

export function billsMonthlyTotal(db) {
  return db.bills.reduce((sum, bill) => sum + bill.amount, 0);
}

// ---------- derived: goals + report ----------

export function goalProgress(goal) {
  const remaining = Math.max(0, goal.target - goal.saved);
  const monthsLeft = goal.monthly > 0 ? Math.ceil(remaining / goal.monthly) : null;
  const today = getDatabase().household.today;
  let finish = null;
  if (monthsLeft !== null) finish = monthsLeft === 0 ? today : addMonths(monthKeyOf(today), monthsLeft);
  return {
    fraction: goal.target > 0 ? Math.min(1, goal.saved / goal.target) : 0,
    remaining,
    monthsLeft,
    finish,
    done: remaining === 0,
  };
}

export function goalTotalSaved(db) {
  return db.goals.reduce((sum, goal) => sum + goal.saved, 0);
}

export function monthSeries(db, endKey, count = 6) {
  const series = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const key = addMonths(endKey, -offset);
    const totals = monthTotals(db, key);
    series.push({ key, income: totals.income, spent: totals.spent });
  }
  return series;
}

export function topPayees(db, key, count = 5) {
  const totals = new Map();
  for (const tx of transactionsInMonth(db, key)) {
    if (tx.amount >= 0) continue;
    const current = totals.get(tx.payee) || { payee: tx.payee, amount: 0, count: 0, categoryId: tx.categoryId };
    current.amount += -tx.amount;
    current.count += 1;
    totals.set(tx.payee, current);
  }
  return [...totals.values()].sort((a, b) => b.amount - a.amount).slice(0, count);
}

export function averageDailySpend(db, key) {
  const totals = monthTotals(db, key);
  const { days } = monthBounds(key);
  const today = db.household.today;
  const elapsed = monthKeyOf(today) === key ? Number(today.slice(8, 10)) : days;
  return Math.round(totals.spent / Math.max(1, Math.min(elapsed, days)));
}

export function savingsRate(db, key) {
  const totals = monthTotals(db, key);
  if (totals.income <= 0) return 0;
  return totals.saved / totals.income;
}

// ---------- mutations ----------

function nextId(db, prefix) {
  db.nextId = (db.nextId || 1) + 1;
  return `${prefix}-${Date.now().toString(36)}-${db.nextId}`;
}

export function addTransaction(input) {
  const db = getDatabase();
  const tx = {
    id: nextId(db, 'tx'),
    date: input.date,
    payee: input.payee.trim(),
    categoryId: input.categoryId,
    accountId: input.accountId,
    amount: Math.round(input.amount),
    note: (input.note || '').trim(),
  };
  db.transactions.push(tx);
  commit();
  return tx;
}

export function updateTransaction(id, patch) {
  const db = getDatabase();
  const tx = db.transactions.find((row) => row.id === id);
  if (!tx) return null;
  Object.assign(tx, patch, { amount: patch.amount === undefined ? tx.amount : Math.round(patch.amount) });
  commit();
  return tx;
}

export function deleteTransaction(id) {
  const db = getDatabase();
  const before = db.transactions.length;
  db.transactions = db.transactions.filter((tx) => tx.id !== id);
  if (db.transactions.length !== before) commit();
  return db.transactions.length !== before;
}

export function setBudgetLimit(key, categoryId, cents) {
  const db = getDatabase();
  if (!db.budgets[key]) db.budgets[key] = {};
  db.budgets[key][categoryId] = Math.max(0, Math.round(cents));
  commit();
}

export function copyLimitsFromPrevious(key) {
  const db = getDatabase();
  const previous = lastMonthWithBudgets(db, key);
  if (!previous) return 0;
  db.budgets[key] = { ...db.budgets[previous] };
  commit();
  return Object.keys(db.budgets[key]).length;
}

export function markBillPaid(billId, key) {
  const db = getDatabase();
  const bill = db.bills.find((row) => row.id === billId);
  if (!bill || bill.paid.includes(key)) return null;
  bill.paid.push(key);
  const day = String(Math.min(bill.dueDay, monthBounds(key).days)).padStart(2, '0');
  const tx = {
    id: nextId(db, 'tx'),
    date: `${key}-${day}`,
    payee: bill.name,
    categoryId: bill.categoryId,
    accountId: bill.accountId,
    amount: -bill.amount,
    note: 'Marked paid from the bills page',
  };
  db.transactions.push(tx);
  commit();
  return tx;
}

export function unmarkBillPaid(billId, key) {
  const db = getDatabase();
  const bill = db.bills.find((row) => row.id === billId);
  if (!bill) return false;
  bill.paid = bill.paid.filter((month) => month !== key);
  const spendDate = `${key}-${String(bill.dueDay).padStart(2, '0')}`;
  db.transactions = db.transactions.filter(
    (tx) => !(tx.payee === bill.name && tx.date === spendDate && tx.amount === -bill.amount),
  );
  commit();
  return true;
}

export function contributeToGoal(goalId, cents, key) {
  const db = getDatabase();
  const goal = db.goals.find((row) => row.id === goalId);
  if (!goal || cents === 0) return null;
  const amount = Math.round(cents);
  goal.saved = Math.max(0, goal.saved + amount);
  if (amount > 0) {
    const day = db.household.today.slice(8, 10);
    db.transactions.push({
      id: nextId(db, 'tx'),
      date: `${key}-${day}`,
      payee: `Transfer — ${goal.name.toLowerCase()}`,
      categoryId: 'savings',
      accountId: 'joint',
      amount: -amount,
      note: 'Goal contribution',
    });
  }
  commit();
  return goal;
}

export function setGoalMonthly(goalId, cents) {
  const db = getDatabase();
  const goal = db.goals.find((row) => row.id === goalId);
  if (!goal) return null;
  goal.monthly = Math.max(0, Math.round(cents));
  commit();
  return goal;
}

export function updateGoal(goalId, patch) {
  const db = getDatabase();
  const goal = db.goals.find((row) => row.id === goalId);
  if (!goal) return null;
  Object.assign(goal, patch);
  commit();
  return goal;
}

/** CSV for the month, built in memory and handed to the browser as a download. */
export function transactionsCsv(db, key) {
  const header = ['Date', 'Payee', 'Category', 'Account', 'Amount', 'Note'];
  const rows = transactionsInMonth(db, key)
    .slice()
    .reverse()
    .map((tx) => [
      tx.date,
      tx.payee,
      categoryById(db, tx.categoryId).name,
      accountById(db, tx.accountId).name,
      (tx.amount / 100).toFixed(2),
      tx.note || '',
    ]);
  return [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\r\n');
}
