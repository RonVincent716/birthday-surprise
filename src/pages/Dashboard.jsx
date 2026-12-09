import React from 'react';
import {
  accountColor, actualByCategory, categoryColor, cutoffActual, cutoffIncome, cutoffPlanned,
  cutoffRange, fmt, monthLabel, monthTotals, plannedByCategory, plannedByDestination, SERIES_COLORS,
} from '../data';
import { DonutChart, LineChart } from '../components/Charts.jsx';
import MonthSelect from '../components/MonthSelect.jsx';

export default function Dashboard({ state, month, setMonth, go }) {
  const t = monthTotals(state, month);
  const colorize = (items) => items.map((d) => ({ ...d, color: categoryColor(state, d.name) }));
  const destinations = plannedByDestination(state, month);

  const trend = state.months.map((m) => monthTotals(state, m));

  return (
    <div className="page">
      <div className="toolbar">
        <MonthSelect state={state} month={month} setMonth={setMonth} label="Selected month" />
        <span className="muted">Charts and cutoff summaries below follow this month.</span>
      </div>

      <section className="kpis">
        <Kpi label="Income" value={t.income} />
        <Kpi label="Planned budget" value={t.planned} note={t.planned > t.income ? 'Over income' : `${fmt(t.income - t.planned)} unplanned`} warn={t.planned > t.income} />
        <Kpi label="Actual spending" value={t.spent} />
        <Kpi label="Saved / invested" value={t.saved} />
        <Kpi label="Remaining" value={t.remaining} warn={t.remaining < 0} note="Income − spending − saved" />
      </section>

      <section className="grid-2">
        {[1, 2].map((c) => {
          const inc = cutoffIncome(state, month, c);
          const plan = cutoffPlanned(state, month, c);
          const act = cutoffActual(state, month, c);
          const used = act.spent + act.saved;
          const pct = inc ? Math.min(100, (used / inc) * 100) : 0;
          return (
            <div className="card" key={c}>
              <div className="card-head">
                <h3>Cutoff {c}</h3>
                <span className="muted">{cutoffRange(month, c)} · {monthLabel(month)}</span>
              </div>
              <dl className="stat-list">
                <div><dt>Income</dt><dd>{fmt(inc)}</dd></div>
                <div><dt>Planned</dt><dd>{fmt(plan)}</dd></div>
                <div><dt>Spent</dt><dd>{fmt(act.spent)}</dd></div>
                <div><dt>Saved / invested</dt><dd>{fmt(act.saved)}</dd></div>
                <div className="strong"><dt>Left from income</dt><dd className={inc - used < 0 ? 'neg' : ''}>{fmt(inc - used)}</dd></div>
              </dl>
              <div className="meter" aria-label={`${pct.toFixed(0)}% of income used`}>
                <div className="meter-fill" style={{ width: `${pct}%` }} />
              </div>
              <div className="meter-caption">{pct.toFixed(0)}% of cutoff income used · {act.count} transaction{act.count === 1 ? '' : 's'}</div>
              {plan > inc && (
                <div className="alert">⚠ Plan exceeds income by {fmt(plan - inc)}. <button className="link" onClick={() => go('budget')}>Adjust budget</button></div>
              )}
            </div>
          );
        })}
      </section>

      <section className="grid-3">
        <div className="card">
          <h3>Planned budget by category</h3>
          <DonutChart items={colorize(plannedByCategory(state, month))} emptyText="No budget planned" />
        </div>
        <div className="card">
          <h3>Actual spending by category</h3>
          <DonutChart items={colorize(actualByCategory(state, month))} emptyText="No expenses recorded this month" />
        </div>
        <div className="card">
          <h3>Planned distribution by account</h3>
          <DonutChart items={destinations.map((d) => ({ ...d, color: accountColor(d.name) }))} emptyText="No budget planned" />
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h3>Location summary — {monthLabel(month)}</h3>
          <span className="muted">Planned distribution, not real bank balances</span>
        </div>
        <div className="table-scroll">
        <table className="table">
          <thead>
            <tr><th>Account</th><th className="num">Cutoff 1</th><th className="num">Cutoff 2</th><th className="num">Month</th></tr>
          </thead>
          <tbody>
            {destinations.map((d) => (
              <tr key={d.name}>
                <td><span className="swatch" style={{ background: accountColor(d.name) }} /> {d.name}</td>
                <td className="num">{fmt(d.c1)}</td>
                <td className="num">{fmt(d.c2)}</td>
                <td className="num">{fmt(d.value)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>Total</td>
              <td className="num">{fmt(destinations.reduce((a, d) => a + d.c1, 0))}</td>
              <td className="num">{fmt(destinations.reduce((a, d) => a + d.c2, 0))}</td>
              <td className="num">{fmt(destinations.reduce((a, d) => a + d.value, 0))}</td>
            </tr>
          </tfoot>
        </table>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h3>Monthly income vs actual spending</h3>
          <button className="link" onClick={() => go('summary')}>View monthly summary →</button>
        </div>
        <LineChart
          labels={state.months.map(monthLabel)}
          series={[
            { name: 'Income', color: SERIES_COLORS[0], values: trend.map((x) => x.income) },
            { name: 'Actual spending', color: SERIES_COLORS[1], values: trend.map((x) => x.spent) },
          ]}
        />
      </section>
    </div>
  );
}

function Kpi({ label, value, note, warn }) {
  return (
    <div className={`kpi ${warn ? 'warn' : ''}`}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{fmt(value)}</div>
      {note && <div className="kpi-note">{warn ? '⚠ ' : ''}{note}</div>}
    </div>
  );
}
