import React from 'react';

const STEPS = [
  { title: 'Edit your paychecks', page: 'income', body: 'In Cutoff Income, change the blue salary cells for either cutoff and any month.' },
  { title: 'Budget for each cutoff', page: 'budget', body: 'In Cutoff Budget, the monthly plan is divided equally across cutoff 1 (days 1–15) and cutoff 2 (days 16–end). Change the blue amounts and choose a destination.' },
  { title: 'AXA Insurance', page: 'budget', body: 'AXA Insurance is included at ₱0 because the premium is unknown. Enter the real amount in the relevant cutoff(s) and adjust other plans so you stay within income.' },
  { title: 'Record transactions', page: 'transactions', body: 'In Transactions, enter a real date, category, description, amount and wallet/account. Month and cutoff fill in automatically from the date.' },
  { title: 'Account destinations', page: 'budget', body: 'Cash, GCash, Marinak, BDO and GoTyme appear as destination choices.' },
  { title: 'Select a month', page: 'dashboard', body: 'The Dashboard month selector covers Dec 2026 through Dec 2027. Its pie charts and cutoff summaries update to the chosen month.' },
  { title: 'Follow progress', page: 'summary', body: 'Monthly Summary shows all months. The Dashboard includes a monthly income versus actual spending line chart.' },
  { title: 'Avoid double-counting', page: 'transactions', body: 'Log a single purchase or savings allocation once. Moving the same money between wallets is a Transfer, not another expense.' },
  { title: 'Interpretation', page: 'dashboard', body: 'The location summary is planned distribution, not real bank balances. Saved or invested money is treated as a budget allocation, not a loss of wealth.' },
  { title: 'Update over time', page: 'data', body: 'Export a backup before starting a new year, or add more months in Data & Backup as needed.' },
];

export default function Guide({ go }) {
  return (
    <div className="page">
      <div className="guide-grid">
        {STEPS.map((s, i) => (
          <div className="card guide-card" key={s.title}>
            <div className="guide-num">{i + 1}</div>
            <h3>{s.title}</h3>
            <p>{s.body}</p>
            <button className="link" onClick={() => go(s.page)}>Go there →</button>
          </div>
        ))}
      </div>
    </div>
  );
}
