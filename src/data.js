// Core data model, defaults and calculations for the finance tracker.

export const STORAGE_KEY = 'finance-tracker-v1';

export const ACCOUNTS = ['Cash', 'GCash', 'Marinak', 'BDO', 'GoTyme'];

export const TX_TYPES = {
  expense: 'Expense',
  saving: 'Savings / Investment',
  transfer: 'Transfer',
};

// Fixed categorical colors — a color always follows its entity, never its rank.
export const SERIES_COLORS = [
  '#257de0', '#f47230', '#00b894', '#f2a600',
  '#ee7fac', '#008a17', '#6a4ce2', '#ec4647',
];
export const OTHER_COLOR = '#9c9c9c';

// Default monthly plan (₱). Each amount is split equally across cutoff 1 and 2.
export const DEFAULT_PLAN = [
  { category: 'Housing & Rent', monthly: 8000, dest: 'BDO' },
  { category: 'Food & Groceries', monthly: 7000, dest: 'Cash' },
  { category: 'Bills & Utilities', monthly: 4000, dest: 'GCash' },
  { category: 'Transportation', monthly: 3000, dest: 'GCash' },
  { category: 'AXA Insurance', monthly: 0, dest: 'BDO' },
  { category: 'Savings & Emergency Fund', monthly: 7000, dest: 'Marinak' },
  { category: 'Investments', monthly: 3000, dest: 'GoTyme' },
  { category: 'Personal & Misc', monthly: 4000, dest: 'Cash' },
];

export const DEFAULT_SALARY_PER_CUTOFF = 20000;

// ---------- months ----------
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

export function nextMonthKey(key) {
  let [y, m] = key.split('-').map(Number);
  m += 1;
  if (m > 12) { m = 1; y += 1; }
  return `${y}-${String(m).padStart(2, '0')}`;
}

export function lastDayOfMonth(key) {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export function cutoffRange(key, cutoff) {
  return cutoff === 1 ? 'Days 1–15' : `Days 16–${lastDayOfMonth(key)}`;
}

function buildMonths(start, count) {
  const out = [start];
  while (out.length < count) out.push(nextMonthKey(out[out.length - 1]));
  return out;
}

// Dec 2026 through Dec 2027
export const DEFAULT_MONTHS = buildMonths('2026-12', 13);

// ---------- defaults ----------
export function defaultMonthBudget(categories) {
  const cut = () => {
    const o = {};
    categories.forEach((c) => {
      const p = DEFAULT_PLAN.find((d) => d.category === c);
      o[c] = { amount: p ? p.monthly / 2 : 0, dest: p ? p.dest : 'Cash' };
    });
    return o;
  };
  return { c1: cut(), c2: cut() };
}

export function createDefaultState() {
  const categories = DEFAULT_PLAN.map((p) => p.category);
  const income = {};
  const budget = {};
  DEFAULT_MONTHS.forEach((m) => {
    income[m] = { c1: DEFAULT_SALARY_PER_CUTOFF, c2: DEFAULT_SALARY_PER_CUTOFF };
    budget[m] = defaultMonthBudget(categories);
  });
  return { version: 1, months: DEFAULT_MONTHS, categories, income, budget, transactions: [], business: defaultBusiness(), mdGraphics: defaultMdGraphics() };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && Array.isArray(s.months) && s.income && s.budget) return normalizeState(s);
    }
  } catch (e) {
    /* fall through to defaults */
  }
  return createDefaultState();
}

// Make sure every month has income + budget entries for every category.
export function normalizeState(s) {
  const state = {
    ...s,
    transactions: s.transactions || [],
    categories: s.categories || [],
    business: { ...defaultBusiness(), ...(s.business || {}) },
    mdGraphics: { ...defaultMdGraphics(), ...(s.mdGraphics || {}) },
  };
  state.months.forEach((m) => {
    if (!state.income[m]) state.income[m] = { c1: 0, c2: 0 };
    if (!state.budget[m]) state.budget[m] = { c1: {}, c2: {} };
    ['c1', 'c2'].forEach((c) => {
      state.categories.forEach((cat) => {
        if (!state.budget[m][c][cat]) state.budget[m][c][cat] = { amount: 0, dest: 'Cash' };
      });
    });
  });
  return state;
}

// ---------- transactions ----------
export function txMonth(tx) {
  return tx.date ? tx.date.slice(0, 7) : '';
}

export function txCutoff(tx) {
  if (!tx.date) return 0;
  const day = Number(tx.date.slice(8, 10));
  return day <= 15 ? 1 : 2;
}

// ---------- totals ----------
const sum = (arr) => arr.reduce((a, b) => a + (Number(b) || 0), 0);

export function cutoffIncome(state, month, c) {
  return Number(state.income[month]?.[`c${c}`]) || 0;
}

export function cutoffPlanned(state, month, c) {
  const plan = state.budget[month]?.[`c${c}`] || {};
  return sum(state.categories.map((cat) => plan[cat]?.amount));
}

export function cutoffActual(state, month, c) {
  const txs = state.transactions.filter((t) => txMonth(t) === month && txCutoff(t) === c);
  return {
    spent: sum(txs.filter((t) => t.type === 'expense').map((t) => t.amount)),
    saved: sum(txs.filter((t) => t.type === 'saving').map((t) => t.amount)),
    transfers: sum(txs.filter((t) => t.type === 'transfer').map((t) => t.amount)),
    count: txs.length,
  };
}

export function monthTotals(state, month) {
  const a1 = cutoffActual(state, month, 1);
  const a2 = cutoffActual(state, month, 2);
  const income = cutoffIncome(state, month, 1) + cutoffIncome(state, month, 2);
  const planned = cutoffPlanned(state, month, 1) + cutoffPlanned(state, month, 2);
  const spent = a1.spent + a2.spent;
  const saved = a1.saved + a2.saved;
  return { income, planned, spent, saved, remaining: income - spent - saved, txCount: a1.count + a2.count };
}

export function plannedByCategory(state, month) {
  const b = state.budget[month];
  return state.categories.map((cat) => ({
    name: cat,
    value: (Number(b?.c1[cat]?.amount) || 0) + (Number(b?.c2[cat]?.amount) || 0),
  }));
}

export function actualByCategory(state, month, type = 'expense') {
  const map = {};
  state.transactions
    .filter((t) => txMonth(t) === month && t.type === type)
    .forEach((t) => {
      map[t.category] = (map[t.category] || 0) + (Number(t.amount) || 0);
    });
  return Object.entries(map).map(([name, value]) => ({ name, value }));
}

export function plannedByDestination(state, month) {
  const b = state.budget[month];
  return ACCOUNTS.map((acc) => {
    const c1 = sum(state.categories.filter((cat) => b?.c1[cat]?.dest === acc).map((cat) => b.c1[cat].amount));
    const c2 = sum(state.categories.filter((cat) => b?.c2[cat]?.dest === acc).map((cat) => b.c2[cat].amount));
    return { name: acc, c1, c2, value: c1 + c2 };
  });
}

// Color for a category: fixed by its position in the category list (first 8), else gray "Other".
export function categoryColor(state, name) {
  const i = state.categories.indexOf(name);
  return i >= 0 && i < SERIES_COLORS.length ? SERIES_COLORS[i] : OTHER_COLOR;
}

export function accountColor(name) {
  const i = ACCOUNTS.indexOf(name);
  return i >= 0 ? SERIES_COLORS[i] : OTHER_COLOR;
}

// ---------- formatting ----------
const peso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 2 });
const pesoShort = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', notation: 'compact', maximumFractionDigits: 1 });

export const fmt = (n) => peso.format(Number(n) || 0);
export const fmtShort = (n) => pesoShort.format(Number(n) || 0);

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

// ---------- GCash business (cash in / cash out) ----------
export const BIZ_TYPES = { cashin: 'Cash In', cashout: 'Cash Out' };

export function defaultBusiness() {
  return { feeRate: 2, minFee: 10, startCash: 0, startGcash: 0, transactions: [] };
}

// Suggested service fee: feeRate % of amount, never below minFee.
export function suggestFee(biz, amount) {
  const a = Number(amount) || 0;
  if (!a) return 0;
  return Math.max(Number(biz.minFee) || 0, Math.round(a * (Number(biz.feeRate) || 0)) / 100);
}

// How one business transaction moves your cash drawer and GCash wallet.
//  Cash In : customer hands you cash (+ fee), you send GCash to them.
//  Cash Out: customer sends you GCash, you hand them cash; fee collected on top.
//  Unpaid  : customer has not paid yet — cash in: amount + fee still owed; cash out: fee still owed.
export function bizEffect(t) {
  const amount = Number(t.amount) || 0;
  const fee = Number(t.fee) || 0;
  const paid = t.status !== 'unpaid';
  const feeToCash = t.feeVia !== 'GCash';
  let cash = 0;
  let gcash = 0;
  let toCollect = 0;
  if (t.type === 'cashin') {
    gcash -= amount;
    if (paid) cash += amount;
    else toCollect += amount;
  } else {
    gcash += amount;
    cash -= amount;
  }
  if (paid) {
    if (feeToCash) cash += fee;
    else gcash += fee;
  } else {
    toCollect += fee;
  }
  return { cash, gcash, toCollect, profit: paid ? fee : 0, pendingProfit: paid ? 0 : fee };
}

export function bizTotals(biz, txs) {
  return txs.reduce(
    (a, t) => {
      const e = bizEffect(t);
      if (t.type === 'cashin') { a.cashinCount += 1; a.cashinVolume += Number(t.amount) || 0; }
      else { a.cashoutCount += 1; a.cashoutVolume += Number(t.amount) || 0; }
      a.cash += e.cash;
      a.gcash += e.gcash;
      a.toCollect += e.toCollect;
      a.profit += e.profit;
      a.pendingProfit += e.pendingProfit;
      return a;
    },
    { cashinCount: 0, cashinVolume: 0, cashoutCount: 0, cashoutVolume: 0, cash: 0, gcash: 0, toCollect: 0, profit: 0, pendingProfit: 0 },
  );
}

// ---------- MD Graphics (service jobs) ----------
export const MD_PAYMENT_MODES = ['Cash', 'GCash', 'Bank', 'Maribank', 'Maya'];
export const MD_WORK_STATUS = { pending: 'Pending', done: 'Done', delivered: 'Delivered' };
export const MD_SERVICES = [
  'Logo Design', 'Layout / Poster', 'Tarpaulin Design', 'Social Media Graphics',
  'Invitation / Card', 'Photo Editing', 'Video Editing', 'Printing', 'Other',
];

export function defaultMdGraphics() {
  return { jobs: [] };
}

export function mdModeColor(mode) {
  const i = MD_PAYMENT_MODES.indexOf(mode);
  return i >= 0 ? SERIES_COLORS[i] : OTHER_COLOR;
}

// Jobs are counted in the month of their date of submission.
export function mdTotals(jobs) {
  return jobs.reduce(
    (a, j) => {
      const amt = Number(j.amount) || 0;
      a.count += 1;
      a.billed += amt;
      if (j.payment === 'paid') a.paid += amt;
      else a.unpaid += amt;
      a[j.status] = (a[j.status] || 0) + 1;
      return a;
    },
    { count: 0, billed: 0, paid: 0, unpaid: 0, pending: 0, done: 0, delivered: 0 },
  );
}
