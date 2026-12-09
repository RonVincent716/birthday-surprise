import React from 'react';
import { cutoffPlanned, fmt, monthLabel } from '../data';
import MoneyInput from '../components/MoneyInput.jsx';

export default function CutoffIncome({ state, setState }) {
  const setIncome = (m, c, v) =>
    setState((s) => ({ ...s, income: { ...s.income, [m]: { ...s.income[m], [c]: v } } }));

  const fillDown = (m) =>
    setState((s) => {
      const idx = s.months.indexOf(m);
      const income = { ...s.income };
      s.months.slice(idx + 1).forEach((k) => { income[k] = { ...s.income[m] }; });
      return { ...s, income };
    });

  let totalC1 = 0;
  let totalC2 = 0;

  return (
    <div className="page">
      <p className="hint">
        Edit the <span className="blue-chip">blue</span> salary cells for either cutoff in any month.
        Cutoff 1 covers days 1–15, cutoff 2 covers day 16 to month end.
      </p>
      <div className="card">
        <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th>Month</th>
              <th className="num">Cutoff 1 salary</th>
              <th className="num">Cutoff 2 salary</th>
              <th className="num">Monthly income</th>
              <th className="num">Planned budget</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {state.months.map((m) => {
              const inc = state.income[m] || { c1: 0, c2: 0 };
              const total = (Number(inc.c1) || 0) + (Number(inc.c2) || 0);
              const planned = cutoffPlanned(state, m, 1) + cutoffPlanned(state, m, 2);
              totalC1 += Number(inc.c1) || 0;
              totalC2 += Number(inc.c2) || 0;
              return (
                <tr key={m}>
                  <td>{monthLabel(m)}</td>
                  <td className="num"><MoneyInput value={inc.c1} onChange={(v) => setIncome(m, 'c1', v)} ariaLabel={`${monthLabel(m)} cutoff 1 salary`} /></td>
                  <td className="num"><MoneyInput value={inc.c2} onChange={(v) => setIncome(m, 'c2', v)} ariaLabel={`${monthLabel(m)} cutoff 2 salary`} /></td>
                  <td className="num strong">{fmt(total)}</td>
                  <td className={`num ${planned > total ? 'neg' : ''}`}>{fmt(planned)}{planned > total ? ' ⚠' : ''}</td>
                  <td className="num">
                    <button className="btn-small" onClick={() => fillDown(m)} title="Copy this month's salaries to every later month">
                      Copy to later months
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td>Total</td>
              <td className="num">{fmt(totalC1)}</td>
              <td className="num">{fmt(totalC2)}</td>
              <td className="num">{fmt(totalC1 + totalC2)}</td>
              <td></td>
              <td></td>
            </tr>
          </tfoot>
        </table>
        </div>
      </div>
    </div>
  );
}
