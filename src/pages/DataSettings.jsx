import React, { useRef, useState } from 'react';
import { createDefaultState, defaultMonthBudget, monthLabel, nextMonthKey, normalizeState } from '../data';

export default function DataSettings({ state, setState }) {
  const fileRef = useRef(null);
  const [msg, setMsg] = useState('');
  const first = state.months[0];
  const last = state.months[state.months.length - 1];

  const addMonths = (count) => {
    setState((s) => {
      const months = [...s.months];
      const income = { ...s.income };
      const budget = { ...s.budget };
      const prev = months[months.length - 1];
      for (let i = 0; i < count; i++) {
        const k = nextMonthKey(months[months.length - 1]);
        months.push(k);
        income[k] = { ...(s.income[prev] || { c1: 0, c2: 0 }) };
        budget[k] = s.budget[prev] ? JSON.parse(JSON.stringify(s.budget[prev])) : defaultMonthBudget(s.categories);
      }
      return { ...s, months, income, budget };
    });
    setMsg(`Added ${count} month${count > 1 ? 's' : ''} (copied salary and plan from ${monthLabel(last)}).`);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `finance-tracker-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const exportCsv = () => {
    const head = ['Date', 'Month', 'Cutoff', 'Type', 'Category', 'Description', 'Account', 'To account', 'Amount'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = state.transactions.map((t) => {
      const day = Number(t.date.slice(8, 10));
      return [t.date, t.date.slice(0, 7), day <= 15 ? 1 : 2, t.type, t.category, t.description, t.account, t.toAccount || '', t.amount].map(esc).join(',');
    });
    const blob = new Blob([[head.join(','), ...rows].join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'transactions.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importJson = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const s = JSON.parse(reader.result);
        if (!Array.isArray(s.months) || !s.income || !s.budget) throw new Error('bad');
        if (!window.confirm('Replace all current data with this backup?')) return;
        setState(normalizeState(s));
        setMsg('Backup restored.');
      } catch {
        setMsg('That file is not a valid Finance Tracker backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const reset = () => {
    if (!window.confirm('Reset everything to defaults? All transactions and edits will be deleted. Export a backup first if needed.')) return;
    setState(createDefaultState());
    setMsg('Reset to defaults.');
  };

  return (
    <div className="page">
      {msg && <div className="notice">{msg}</div>}
      <section className="grid-2">
        <div className="card">
          <h3>Tracked months</h3>
          <p>{monthLabel(first)} – {monthLabel(last)} ({state.months.length} months)</p>
          <p className="muted">New months copy the salary and budget plan of the last month.</p>
          <div className="form-actions">
            <button className="btn" onClick={() => addMonths(1)}>Add 1 month</button>
            <button className="btn" onClick={() => addMonths(12)}>Add 12 months</button>
          </div>
        </div>
        <div className="card">
          <h3>Backup</h3>
          <p className="muted">Data is saved to your account and syncs across devices. Exporting a backup now and then is still a good idea.</p>
          <div className="form-actions">
            <button className="btn primary" onClick={exportJson}>Export backup (JSON)</button>
            <button className="btn" onClick={() => fileRef.current.click()}>Import backup</button>
            <button className="btn" onClick={exportCsv}>Export transactions (CSV)</button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importJson} />
          </div>
        </div>
      </section>
      <section className="card">
        <h3>Reset</h3>
        <p className="muted">Restore the default plan, salaries and months. This deletes all transactions.</p>
        <button className="btn danger" onClick={reset}>Reset to defaults</button>
      </section>
    </div>
  );
}
