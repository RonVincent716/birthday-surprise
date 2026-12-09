import React from 'react';
import { fmt, monthLabel, monthTotals } from '../data';

export default function MonthlySummary({ state, setMonth, go }) {
  const rows = state.months.map((m) => ({ m, ...monthTotals(state, m) }));
  const tot = rows.reduce(
    (a, r) => ({ income: a.income + r.income, planned: a.planned + r.planned, spent: a.spent + r.spent, saved: a.saved + r.saved, remaining: a.remaining + r.remaining }),
    { income: 0, planned: 0, spent: 0, saved: 0, remaining: 0 },
  );

  const open = (m) => { setMonth(m); go('dashboard'); };

  return (
    <div className="page">
      <p className="hint">All months at a glance. Saved or invested money is a budget allocation, not a loss of wealth. Click a month to open it on the Dashboard.</p>
      <div className="card table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th>Month</th>
              <th className="num">Income</th>
              <th className="num">Planned</th>
              <th className="num">Actual spending</th>
              <th className="num">Saved / invested</th>
              <th className="num">Remaining</th>
              <th className="num">Spent % of income</th>
              <th className="num">Transactions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.m} className="clickable" onClick={() => open(r.m)}>
                <td><button className="link">{monthLabel(r.m)}</button></td>
                <td className="num">{fmt(r.income)}</td>
                <td className={`num ${r.planned > r.income ? 'neg' : ''}`}>{fmt(r.planned)}</td>
                <td className="num">{fmt(r.spent)}</td>
                <td className="num">{fmt(r.saved)}</td>
                <td className={`num ${r.remaining < 0 ? 'neg' : ''}`}>{fmt(r.remaining)}</td>
                <td className="num">{r.income ? `${((r.spent / r.income) * 100).toFixed(1)}%` : '—'}</td>
                <td className="num">{r.txCount}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>Total</td>
              <td className="num">{fmt(tot.income)}</td>
              <td className="num">{fmt(tot.planned)}</td>
              <td className="num">{fmt(tot.spent)}</td>
              <td className="num">{fmt(tot.saved)}</td>
              <td className="num">{fmt(tot.remaining)}</td>
              <td className="num">{tot.income ? `${((tot.spent / tot.income) * 100).toFixed(1)}%` : '—'}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
