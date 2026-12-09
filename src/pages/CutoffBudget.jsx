import React, { useState } from 'react';
import { ACCOUNTS, cutoffIncome, cutoffPlanned, cutoffRange, fmt, monthLabel } from '../data';
import MoneyInput from '../components/MoneyInput.jsx';
import MonthSelect from '../components/MonthSelect.jsx';

export default function CutoffBudget({ state, setState, month, setMonth }) {
  const [newCat, setNewCat] = useState('');

  const setLine = (c, cat, patch) =>
    setState((s) => ({
      ...s,
      budget: {
        ...s.budget,
        [month]: {
          ...s.budget[month],
          [c]: { ...s.budget[month][c], [cat]: { ...s.budget[month][c][cat], ...patch } },
        },
      },
    }));

  const copyForward = () => {
    if (!window.confirm(`Copy the ${monthLabel(month)} plan to every later month? This replaces their plans.`)) return;
    setState((s) => {
      const idx = s.months.indexOf(month);
      const budget = { ...s.budget };
      s.months.slice(idx + 1).forEach((k) => { budget[k] = JSON.parse(JSON.stringify(s.budget[month])); });
      return { ...s, budget };
    });
  };

  const splitEvenly = () =>
    setState((s) => {
      const b = s.budget[month];
      const c1 = {};
      const c2 = {};
      s.categories.forEach((cat) => {
        const total = (Number(b.c1[cat].amount) || 0) + (Number(b.c2[cat].amount) || 0);
        const half = Math.round((total / 2) * 100) / 100;
        c1[cat] = { ...b.c1[cat], amount: half };
        c2[cat] = { ...b.c2[cat], amount: Math.round((total - half) * 100) / 100 };
      });
      return { ...s, budget: { ...s.budget, [month]: { c1, c2 } } };
    });

  const addCategory = (e) => {
    e.preventDefault();
    const name = newCat.trim();
    if (!name || state.categories.includes(name)) return;
    setState((s) => {
      const budget = {};
      s.months.forEach((m) => {
        budget[m] = {
          c1: { ...s.budget[m].c1, [name]: { amount: 0, dest: 'Cash' } },
          c2: { ...s.budget[m].c2, [name]: { amount: 0, dest: 'Cash' } },
        };
      });
      return { ...s, categories: [...s.categories, name], budget };
    });
    setNewCat('');
  };

  const removeCategory = (cat) => {
    if (!window.confirm(`Remove "${cat}" from every month's plan? Recorded transactions keep their category.`)) return;
    setState((s) => {
      const budget = {};
      s.months.forEach((m) => {
        const c1 = { ...s.budget[m].c1 };
        const c2 = { ...s.budget[m].c2 };
        delete c1[cat];
        delete c2[cat];
        budget[m] = { c1, c2 };
      });
      return { ...s, categories: s.categories.filter((c) => c !== cat), budget };
    });
  };

  return (
    <div className="page">
      <div className="toolbar">
        <MonthSelect state={state} month={month} setMonth={setMonth} />
        <button className="btn" onClick={splitEvenly}>Split month equally across cutoffs</button>
        <button className="btn" onClick={copyForward}>Copy plan to later months</button>
      </div>
      <p className="hint">
        The monthly plan is divided equally across cutoff 1 and cutoff 2. Change the <span className="blue-chip">blue</span> amounts
        and choose where each amount goes. AXA Insurance starts at ₱0 — enter the real premium in the relevant cutoff(s)
        and adjust other lines so you stay within income.
      </p>

      <section className="grid-2">
        {[1, 2].map((n) => {
          const c = `c${n}`;
          const inc = cutoffIncome(state, month, n);
          const plan = cutoffPlanned(state, month, n);
          const left = inc - plan;
          return (
            <div className="card" key={c}>
              <div className="card-head">
                <h3>Cutoff {n}</h3>
                <span className="muted">{cutoffRange(month, n)} · {monthLabel(month)}</span>
              </div>
              <div className="table-scroll">
              <table className="table compact">
                <thead>
                  <tr><th>Category</th><th className="num">Amount</th><th>Destination</th></tr>
                </thead>
                <tbody>
                  {state.categories.map((cat) => {
                    const line = state.budget[month][c][cat];
                    return (
                      <tr key={cat} className={cat === 'AXA Insurance' && !line.amount ? 'highlight' : ''}>
                        <td>{cat}{cat === 'AXA Insurance' && !line.amount && <span className="tag">enter premium</span>}</td>
                        <td className="num"><MoneyInput value={line.amount} onChange={(v) => setLine(c, cat, { amount: v })} ariaLabel={`${cat} cutoff ${n}`} /></td>
                        <td>
                          <select className="input-blue" value={line.dest} onChange={(e) => setLine(c, cat, { dest: e.target.value })}>
                            {ACCOUNTS.map((a) => <option key={a}>{a}</option>)}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr><td>Cutoff income</td><td className="num">{fmt(inc)}</td><td></td></tr>
                  <tr><td>Total planned</td><td className="num">{fmt(plan)}</td><td></td></tr>
                  <tr className={left < 0 ? 'neg' : 'pos'}>
                    <td>{left < 0 ? 'Over income by' : 'Unplanned / buffer'}</td>
                    <td className="num">{fmt(Math.abs(left))}</td>
                    <td>{left < 0 ? '⚠ reduce a line' : '✓ within income'}</td>
                  </tr>
                </tfoot>
              </table>
              </div>
            </div>
          );
        })}
      </section>

      <section className="card">
        <h3>Categories</h3>
        <p className="muted">Categories apply to every month. The first eight get their own chart color; extras show as gray.</p>
        <div className="chips">
          {state.categories.map((cat) => (
            <span key={cat} className="chip">
              {cat}
              <button aria-label={`Remove ${cat}`} onClick={() => removeCategory(cat)}>×</button>
            </span>
          ))}
        </div>
        <form className="inline-form" onSubmit={addCategory}>
          <input className="input-blue" placeholder="New category name" value={newCat} onChange={(e) => setNewCat(e.target.value)} />
          <button className="btn" type="submit">Add category</button>
        </form>
      </section>
    </div>
  );
}
