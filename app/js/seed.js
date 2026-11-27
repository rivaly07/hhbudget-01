// The demo household: the Alvarez family of four on Cedar Lane, seed month October 2026.
// Everything the site shows is computed from this one object; nothing is fetched and no figure is hard-coded
// in a page. Money is integer cents. Six months are seeded so the report has a real trend to draw.

export const HOUSEHOLD = {
  name: 'The Alvarez family',
  members: 'Marisol, Dominic, Nora and Theo',
  place: 'Cedar Lane, Portland',
  seedMonth: '2026-10',
  firstMonth: '2026-06',
  today: '2026-10-21',
};

export const ACCOUNTS = [
  { id: 'joint', name: 'Joint checking', short: 'Joint' },
  { id: 'mcard', name: 'Marisol · Visa', short: 'Marisol' },
  { id: 'dcard', name: 'Dominic · Visa', short: 'Dominic' },
  { id: 'cash', name: 'Household cash', short: 'Cash' },
];

// kind: expense categories carry a monthly envelope; income is where money arrives.
export const CATEGORIES = [
  { id: 'housing', name: 'Housing', color: '#2f4f3f', kind: 'expense', limit: 185000 },
  { id: 'groceries', name: 'Groceries', color: '#5f7f5f', kind: 'expense', limit: 78000 },
  { id: 'transport', name: 'Transport', color: '#3d6580', kind: 'expense', limit: 24000 },
  { id: 'utilities', name: 'Utilities', color: '#b98a35', kind: 'expense', limit: 32000 },
  { id: 'kids', name: 'Kids & school', color: '#a8622f', kind: 'expense', limit: 26000 },
  { id: 'dining', name: 'Dining out', color: '#b4552d', kind: 'expense', limit: 12000 },
  { id: 'health', name: 'Health', color: '#7a4a63', kind: 'expense', limit: 15000 },
  { id: 'home', name: 'Home & garden', color: '#8a7a5c', kind: 'expense', limit: 16000 },
  { id: 'fun', name: 'Fun & gifts', color: '#8f6247', kind: 'expense', limit: 11000 },
  { id: 'savings', name: 'Savings', color: '#1f4d3d', kind: 'expense', limit: 75000 },
  { id: 'income', name: 'Income', color: '#4a6b52', kind: 'income', limit: 0 },
];

// Envelopes as they were set in each month; October is the working month.
const MONTH_LIMITS = {
  '2026-06': { groceries: 72000, utilities: 30000, transport: 22000, dining: 10000, kids: 24000, health: 15000, home: 14000, fun: 10000, savings: 60000 },
  '2026-07': { groceries: 72000, utilities: 30000, transport: 22000, dining: 10000, kids: 24000, health: 15000, home: 14000, fun: 10000, savings: 60000 },
  '2026-08': { groceries: 75000, utilities: 31000, transport: 24000, dining: 11000, kids: 25000, health: 15000, home: 15000, fun: 10000, savings: 70000 },
  '2026-09': { groceries: 75000, utilities: 31000, transport: 24000, dining: 11000, kids: 25000, health: 15000, home: 15000, fun: 11000, savings: 70000 },
  '2026-10': { groceries: 78000, utilities: 32000, transport: 24000, dining: 11000, kids: 26000, health: 15000, home: 16000, fun: 11000, savings: 75000 },
};

// Recurring bills: due day, envelope they land in, and the months already settled.
export const BILLS = [
  { id: 'b-rent', name: 'Rent — Cedar Lane', amount: 185000, dueDay: 1, categoryId: 'housing', accountId: 'joint', paid: ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10'] },
  { id: 'b-internet', name: 'Fiberline internet', amount: 7500, dueDay: 5, categoryId: 'utilities', accountId: 'joint', paid: ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10'] },
  { id: 'b-stream', name: 'Reelhouse streaming', amount: 1900, dueDay: 8, categoryId: 'fun', accountId: 'mcard', paid: ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10'] },
  { id: 'b-power', name: 'BrightGrid electricity', amount: 14800, dueDay: 12, categoryId: 'utilities', accountId: 'joint', paid: ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10'] },
  { id: 'b-water', name: 'Clearwater utilities', amount: 6600, dueDay: 18, categoryId: 'utilities', accountId: 'joint', paid: ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10'] },
  { id: 'b-phones', name: 'Pine Mobile family plan', amount: 11200, dueDay: 20, categoryId: 'utilities', accountId: 'joint', paid: ['2026-06', '2026-07', '2026-08', '2026-09'] },
  { id: 'b-insurance', name: 'Northgate car insurance', amount: 12800, dueDay: 22, categoryId: 'transport', accountId: 'joint', paid: ['2026-06', '2026-07', '2026-08', '2026-09'] },
];

export const GOALS = [
  { id: 'g-emergency', name: 'Emergency fund', note: 'Six months of essentials', target: 1200000, saved: 482000, monthly: 30000, color: '#2f4f3f' },
  { id: 'g-holiday', name: 'Family holiday', note: 'A week on the coast, summer', target: 320000, saved: 124000, monthly: 15000, color: '#b4552d' },
  { id: 'g-boiler', name: 'New boiler', note: 'Before the winter it fails', target: 450000, saved: 87000, monthly: 15000, color: '#3d6580' },
  { id: 'g-car', name: 'Car service', note: 'Timing belt and tyres', target: 80000, saved: 32000, monthly: 15000, color: '#b98a35' },
];

// Pay and recurring transfers, identical each month unless a plan overrides them.
const PAY = [
  { day: '01', payee: 'Northwind Studio — Marisol', categoryId: 'income', accountId: 'joint', amount: 485000, note: 'Monthly salary' },
  { day: '07', payee: 'Harbor Bakery — Dominic', categoryId: 'income', accountId: 'joint', amount: 98000, note: 'Weekly wages' },
  { day: '21', payee: 'Harbor Bakery — Dominic', categoryId: 'income', accountId: 'joint', amount: 98000, note: 'Weekly wages' },
  { day: '02', payee: 'Transfer — emergency fund', categoryId: 'savings', accountId: 'joint', amount: -30000, note: 'Standing order' },
  { day: '02', payee: 'Transfer — family holiday', categoryId: 'savings', accountId: 'joint', amount: -15000, note: 'Standing order' },
  { day: '02', payee: 'Transfer — new boiler', categoryId: 'savings', accountId: 'joint', amount: -15000, note: 'Standing order' },
  { day: '02', payee: 'Transfer — car service', categoryId: 'savings', accountId: 'joint', amount: -15000, note: 'Standing order' },
];

// Everything that varies month to month. Amounts are negative (money out) unless they are income.
const PLANS = {
  '2026-06': [
    ['03', 'Village Market', 'groceries', 'mcard', -8420], ['09', 'Green Grocer', 'groceries', 'cash', -11180],
    ['15', 'Village Market', 'groceries', 'mcard', -7960], ['22', 'Costco run', 'groceries', 'joint', -14860],
    ['27', 'Corner store', 'groceries', 'cash', -2180], ['05', 'Shell — Powell Blvd', 'transport', 'mcard', -4720],
    ['06', 'TriMet monthly pass', 'transport', 'joint', -6200], ['14', 'City parking', 'transport', 'cash', -1200],
    ['11', 'Little Owl Cafe', 'dining', 'mcard', -2640], ['19', 'Pho Saigon', 'dining', 'dcard', -4180],
    ['25', 'Pizza Night', 'dining', 'dcard', -3620], ['04', 'Soccer club dues', 'kids', 'joint', -4500],
    ['04', 'School lunch account', 'kids', 'joint', -3600], ['16', 'Art supplies', 'kids', 'mcard', -2140],
    ['08', 'Riverside Pharmacy', 'health', 'mcard', -2480], ['13', 'Dr. Patel copay', 'health', 'joint', -3500],
    ['10', 'Hardware & Co', 'home', 'dcard', -3260], ['17', 'Garden centre', 'home', 'cash', -2740],
    ['12', 'Hollywood Cinema', 'fun', 'mcard', -3200], ['20', 'Birthday gift — Nora', 'fun', 'dcard', -3800],
    ['12', 'Sold the old stroller', 'income', 'cash', 8500],
  ],
  '2026-07': [
    ['03', 'Village Market', 'groceries', 'mcard', -8860], ['10', 'Green Grocer', 'groceries', 'cash', -12040],
    ['16', 'Village Market', 'groceries', 'mcard', -8320], ['23', 'Costco run', 'groceries', 'joint', -15380],
    ['28', 'Farmers market', 'groceries', 'cash', -2860], ['05', 'Shell — Powell Blvd', 'transport', 'mcard', -4480],
    ['06', 'TriMet monthly pass', 'transport', 'joint', -6200], ['15', 'City parking', 'transport', 'cash', -1400],
    ['11', 'Little Owl Cafe', 'dining', 'mcard', -2920], ['18', 'Pho Saigon', 'dining', 'dcard', -4460],
    ['24', 'Pizza Night', 'dining', 'dcard', -3860], ['04', 'Soccer club dues', 'kids', 'joint', -4500],
    ['04', 'School lunch account', 'kids', 'joint', -3800], ['19', 'Book fair', 'kids', 'mcard', -2240],
    ['08', 'Riverside Pharmacy', 'health', 'mcard', -2160], ['13', 'Dr. Patel copay', 'health', 'joint', -3500],
    ['09', 'Hardware & Co', 'home', 'dcard', -4120], ['17', 'Garden centre', 'home', 'cash', -3180],
    ['12', 'Hollywood Cinema', 'fun', 'mcard', -3400], ['21', 'Birthday gift — Theo', 'fun', 'dcard', -3100],
  ],
  '2026-08': [
    ['03', 'Village Market', 'groceries', 'mcard', -9480], ['10', 'Green Grocer', 'groceries', 'cash', -12360],
    ['17', 'Village Market', 'groceries', 'mcard', -8860], ['24', 'Costco run', 'groceries', 'joint', -16420],
    ['29', 'Corner store', 'groceries', 'cash', -2350], ['05', 'Shell — Powell Blvd', 'transport', 'mcard', -4880],
    ['06', 'TriMet monthly pass', 'transport', 'joint', -6200], ['14', 'City parking', 'transport', 'cash', -1600],
    ['11', 'Little Owl Cafe', 'dining', 'mcard', -3120], ['19', 'Pho Saigon', 'dining', 'dcard', -4280],
    ['25', 'Pizza Night', 'dining', 'dcard', -3480], ['04', 'Soccer club dues', 'kids', 'joint', -4500],
    ['04', 'School lunch account', 'kids', 'joint', -3900], ['16', 'School shoes', 'kids', 'mcard', -4280],
    ['08', 'Riverside Pharmacy', 'health', 'mcard', -2680], ['13', 'Dr. Patel copay', 'health', 'joint', -3500],
    ['10', 'Hardware & Co', 'home', 'dcard', -3820], ['17', 'Garden centre', 'home', 'cash', -2420],
    ['12', 'Hollywood Cinema', 'fun', 'mcard', -3600], ['20', 'Anniversary dinner', 'dining', 'dcard', -5860],
    ['18', 'Sold the old bike', 'income', 'cash', 12000],
  ],
  '2026-09': [
    ['02', 'Village Market', 'groceries', 'mcard', -10240], ['09', 'Green Grocer', 'groceries', 'cash', -11870],
    ['16', 'Village Market', 'groceries', 'mcard', -9150], ['23', 'Costco run', 'groceries', 'joint', -15280],
    ['28', 'Corner store', 'groceries', 'cash', -1980], ['05', 'Shell — Powell Blvd', 'transport', 'mcard', -5160],
    ['06', 'TriMet monthly pass', 'transport', 'joint', -6200], ['15', 'City parking', 'transport', 'cash', -1300],
    ['11', 'Little Owl Cafe', 'dining', 'mcard', -2840], ['18', 'Pho Saigon', 'dining', 'dcard', -4640],
    ['26', 'Pizza Night', 'dining', 'dcard', -3980], ['04', 'Soccer club dues', 'kids', 'joint', -4500],
    ['04', 'School lunch account', 'kids', 'joint', -3970], ['21', 'School photo day', 'kids', 'cash', -1860],
    ['08', 'Riverside Pharmacy', 'health', 'mcard', -2340], ['13', 'Dr. Patel copay', 'health', 'joint', -3500],
    ['10', 'Hardware & Co', 'home', 'dcard', -2980], ['17', 'Garden centre', 'home', 'cash', -2660],
    ['12', 'Hollywood Cinema', 'fun', 'mcard', -3300], ['19', 'Housewarming gift', 'fun', 'dcard', -4200],
    ['26', 'Bakery overtime', 'income', 'joint', 14500],
  ],
  '2026-10': [
    ['03', 'Village Market', 'groceries', 'mcard', -9860], ['09', 'Green Grocer', 'groceries', 'cash', -12740],
    ['15', 'Village Market', 'groceries', 'mcard', -9340], ['21', 'Costco run', 'groceries', 'joint', -15460],
    ['05', 'Shell — Powell Blvd', 'transport', 'mcard', -4820], ['06', 'TriMet monthly pass', 'transport', 'joint', -6200],
    ['16', 'City parking', 'transport', 'cash', -1400], ['11', 'Little Owl Cafe', 'dining', 'mcard', -2960],
    ['18', 'Pho Saigon', 'dining', 'dcard', -4720], ['20', 'Pizza Night', 'dining', 'dcard', -3680],
    ['04', 'Soccer club dues', 'kids', 'joint', -4500], ['04', 'School lunch account', 'kids', 'joint', -4020],
    ['16', 'Art supplies', 'kids', 'mcard', -2480], ['21', 'School trip — Theo', 'kids', 'cash', -3200],
    ['08', 'Riverside Pharmacy', 'health', 'mcard', -2640], ['13', 'Dr. Patel copay', 'health', 'joint', -3500],
    ['10', 'Hardware & Co', 'home', 'dcard', -3420], ['19', 'Garden centre', 'home', 'cash', -2890],
    ['12', 'Hollywood Cinema', 'fun', 'mcard', -3200], ['18', 'Birthday gift — Nora', 'fun', 'dcard', -4200],
  ],
};

const EARLIER = [
  { key: '2026-05', factor: 0.94 },
  { key: '2026-06', factor: 1.0 },
  { key: '2026-07', factor: 1.03 },
];

function scale(cents, factor) {
  return Math.round(cents * factor / 10) * 10;
}

function rowsFor(key) {
  const plan = PLANS[key];
  if (plan) return plan;
  // Months before June reuse June's shape, with the amounts nudged and their own latest-day cut.
  const base = EARLIER.find((entry) => entry.key === key);
  return PLANS['2026-06'].map((row) => [...row.slice(0, 4), scale(row[4], base ? base.factor : 1)]);
}

function billMonths(key, rows, paid) {
  // A bill the seed marks settled must exist as a real ledger row, or the totals would lie.
  for (const bill of BILLS) {
    if (!bill.paid.includes(key)) continue;
    paid.push([
      String(bill.dueDay).padStart(2, '0'),
      bill.name,
      bill.categoryId,
      bill.accountId,
      -bill.amount,
      'Recurring bill',
    ]);
  }
}

export function seedTransactions() {
  const transactions = [];
  const months = ['2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10'];
  // Fixed pay and transfers arrive as objects; the month plans as rows. One shape from here on.
  const payRows = PAY.map((entry) => [entry.day, entry.payee, entry.categoryId, entry.accountId, entry.amount, entry.note]);
  let n = 0;
  for (const key of months) {
    const rows = [...payRows, ...rowsFor(key)];
    const billed = [];
    billMonths(key, rows, billed);
    for (const [day, payee, categoryId, accountId, amount, note] of [...rows, ...billed]) {
      n += 1;
      transactions.push({
        id: `seed-${n}`,
        date: `${key}-${day}`,
        payee,
        categoryId,
        accountId,
        amount,
        note: note || '',
      });
    }
  }
  return transactions;
}

export function seedBudgets() {
  const budgets = {};
  for (const [month, limits] of Object.entries(MONTH_LIMITS)) {
    budgets[month] = {};
    for (const category of CATEGORIES) {
      if (category.kind !== 'expense') continue;
      budgets[month][category.id] = limits[category.id] ?? category.limit;
    }
  }
  return budgets;
}

/** The whole store, as it is written on first load. */
export function seedDatabase() {
  return {
    version: 1,
    household: { ...HOUSEHOLD },
    accounts: ACCOUNTS.map((account) => ({ ...account })),
    categories: CATEGORIES.map((category) => ({ ...category })),
    budgets: seedBudgets(),
    transactions: seedTransactions(),
    bills: BILLS.map((bill) => ({ ...bill, paid: [...bill.paid] })),
    goals: GOALS.map((goal) => ({ ...goal })),
    nextId: 1,
  };
}
