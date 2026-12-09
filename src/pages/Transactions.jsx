import React, { useState } from 'react';
import { ACCOUNTS, fmt, monthLabel, TX_TYPES, txCutoff, txMonth, uid } from '../data';

const today = () => new Date().toISOString().slice(0, 10);

export default function Transactions({ state, setState }) {
  const blank = () => ({
    id: null, date: today(), type: 'expense', category: state.categories[0] || '',
    description: '', amount: '', account: 'Cash', toAccount: 'GCash',
  });
  const [form, setForm] = useState(blank);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const derivedMonth = form.date ? form.date.slice(0, 7) : '';
  const inRange = state.months.includes(derivedMonth);

  const submit = (e) => {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    if (!form.date) return setError('Enter a date.');
    if (!(amount > 0)) return setError('Enter an amount greater than 0.');
    if (form.type === 'transfer' && form.account === form.toAccount) return setError('Choose two different accounts for a transfer.');
    setError('');
    const tx = {
      ...form,
      amount: Math.round(amount * 100) / 100,
      category: form.type === 'transfer' ? 'Transfer' : form.category,
      toAccount: form.type === 'transfer' ? form.toAccount : undefined,
      id: form.id || uid(),
    };
    setState((s) => ({
      ...s,
      transactions: form.id ? s.transactions.map((t) => (t.id === form.id ? tx : t)) : [...s.transactions, tx],
    }));
    setForm({ ...blank(), date: form.date, account: form.account, type: form.type, category: form.category });
  };

  const edit = (t) => {
    setForm({ ...blank(), ...t, amount: String(t.amount), toAccount: t.toAccount || 'GCash' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = (id) => {
    if (!window.confirm('Delete this transaction?')) return;
    setState((s) => ({ ...s, transactions: s.transactions.filter((t) => t.id !== id) }));
    if (form.id === id) setForm(blank());
  };

  const list = [...state.transactions]
    .filter((t) => filter === 'all' || txMonth(t) === filter)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const categoryOptions = Array.from(new Set([...state.categories, 'Other']));

  return (
    <div className="page">
      <p className="hint">
        Log each purchase or savings allocation <strong>once</strong>. Moving the same money between wallets is a
        <strong> Transfer</strong> — it is not counted as spending. Month and cutoff fill in automatically from the date.
      </p>

      <form className="card tx-form" onSubmit={submit}>
        <h3>{form.id ? 'Edit transaction' : 'New transaction'}</h3>
        <div className="form-grid">
          <label>Date<input type="date" className="input-blue" value={form.date} onChange={set('date')} required /></label>
          <label>Type
            <select className="input-blue" value={form.type} onChange={set('type')}>
              {Object.entries(TX_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          {form.type !== 'transfer' && (
            <label>Category
              <select className="input-blue" value={form.category} onChange={set('category')}>
                {categoryOptions.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          )}
          <label className="wide">Description<input className="input-blue" value={form.description} onChange={set('description')} placeholder="e.g. Groceries at SM" /></label>
          <label>Amount (₱)<input className="input-blue" inputMode="decimal" value={form.amount} onChange={set('amount')} placeholder="0.00" required /></label>
          <label>{form.type === 'transfer' ? 'From account' : 'Wallet / account'}
            <select className="input-blue" value={form.account} onChange={set('account')}>
              {ACCOUNTS.map((a) => <option key={a}>{a}</option>)}
            </select>
          </label>
          {form.type === 'transfer' && (
            <label>To account
              <select className="input-blue" value={form.toAccount} onChange={set('toAccount')}>
                {ACCOUNTS.map((a) => <option key={a}>{a}</option>)}
              </select>
            </label>
          )}
          <div className="derived">
            <div><span className="muted">Month</span><strong>{derivedMonth ? monthLabel(derivedMonth) : '—'}</strong></div>
            <div><span className="muted">Cutoff</span><strong>{form.date ? `Cutoff ${txCutoff(form)}` : '—'}</strong></div>
          </div>
        </div>
        {!inRange && form.date && <div className="alert">This date is outside the tracked months ({monthLabel(state.months[0])} – {monthLabel(state.months[state.months.length - 1])}). Add months in Data &amp; Backup to include it.</div>}
        {error && <div className="alert">{error}</div>}
        <div className="form-actions">
          <button className="btn primary" type="submit">{form.id ? 'Save changes' : 'Add transaction'}</button>
          {form.id && <button className="btn" type="button" onClick={() => setForm(blank())}>Cancel</button>}
        </div>
      </form>

      <section className="card">
        <div className="card-head">
          <h3>Recorded transactions</h3>
          <label className="month-select">
            <span>Show</span>
            <select className="input-blue" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All months</option>
              {state.months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
            </select>
          </label>
        </div>
        {list.length === 0 ? (
          <div className="chart-empty">No transactions yet.</div>
        ) : (
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th><th>Month</th><th>Cutoff</th><th>Type</th><th>Category</th>
                  <th>Description</th><th>Account</th><th className="num">Amount</th><th></th>
                </tr>
              </thead>
              <tbody>
                {list.map((t) => (
                  <tr key={t.id}>
                    <td>{t.date}</td>
                    <td>{monthLabel(txMonth(t))}</td>
                    <td>C{txCutoff(t)}</td>
                    <td><span className={`type type-${t.type}`}>{TX_TYPES[t.type]}</span></td>
                    <td>{t.category}</td>
                    <td>{t.description}</td>
                    <td>{t.type === 'transfer' ? `${t.account} → ${t.toAccount}` : t.account}</td>
                    <td className="num">{fmt(t.amount)}</td>
                    <td className="num nowrap">
                      <button className="btn-small" onClick={() => edit(t)}>Edit</button>
                      <button className="btn-small danger" onClick={() => remove(t.id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
