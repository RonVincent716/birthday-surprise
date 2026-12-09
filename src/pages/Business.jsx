import React, { useState } from 'react';
import { BIZ_TYPES, bizEffect, bizTotals, defaultBusiness, fmt, monthLabel, SERIES_COLORS, suggestFee, uid } from '../data';
import { LineChart } from '../components/Charts.jsx';
import MoneyInput from '../components/MoneyInput.jsx';

const today = () => new Date().toISOString().slice(0, 10);

export default function Business({ state, setState }) {
  // Fill in defaults if saved data predates the Business page.
  const getBiz = (s) => ({ ...defaultBusiness(), ...(s.business || {}) });
  const biz = getBiz(state);
  const blank = () => ({
    id: null, date: today(), type: 'cashin', customer: '', reference: '',
    amount: '', fee: '', feeAuto: true, feeVia: 'Cash', status: 'paid', notes: '',
  });
  const [form, setForm] = useState(blank);
  const [filter, setFilter] = useState(new Date().toISOString().slice(0, 7));
  const [error, setError] = useState('');

  const setBiz = (patch) => setState((s) => ({ ...s, business: { ...getBiz(s), ...patch } }));

  const set = (k) => (e) => {
    const v = e.target.value;
    setForm((f) => {
      const next = { ...f, [k]: v };
      if (k === 'amount' && f.feeAuto) next.fee = String(suggestFee(biz, v) || '');
      if (k === 'fee') next.feeAuto = false;
      return next;
    });
  };

  const submit = (e) => {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    const fee = parseFloat(form.fee) || 0;
    if (!form.date) return setError('Enter a date.');
    if (!(amount > 0)) return setError('Enter an amount greater than 0.');
    if (fee < 0) return setError('Fee cannot be negative.');
    setError('');
    const tx = {
      id: form.id || uid(), date: form.date, type: form.type, customer: form.customer.trim(),
      reference: form.reference.trim(), amount: Math.round(amount * 100) / 100,
      fee: Math.round(fee * 100) / 100, feeVia: form.feeVia, status: form.status, notes: form.notes.trim(),
    };
    setState((s) => ({
      ...s,
      business: {
        ...getBiz(s),
        transactions: form.id
          ? getBiz(s).transactions.map((t) => (t.id === form.id ? tx : t))
          : [...getBiz(s).transactions, tx],
      },
    }));
    setForm({ ...blank(), date: form.date, type: form.type, feeVia: form.feeVia });
  };

  const updateTx = (id, patch) =>
    setState((s) => ({
      ...s,
      business: { ...getBiz(s), transactions: getBiz(s).transactions.map((t) => (t.id === id ? { ...t, ...patch } : t)) },
    }));

  const remove = (id) => {
    if (!window.confirm('Delete this business transaction?')) return;
    setState((s) => ({ ...s, business: { ...getBiz(s), transactions: getBiz(s).transactions.filter((t) => t.id !== id) } }));
    if (form.id === id) setForm(blank());
  };

  const edit = (t) => {
    setForm({ ...blank(), ...t, amount: String(t.amount), fee: String(t.fee), feeAuto: false });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const all = biz.transactions;
  const allTotals = bizTotals(biz, all);
  const cashOnHand = (Number(biz.startCash) || 0) + allTotals.cash;
  const gcashBalance = (Number(biz.startGcash) || 0) + allTotals.gcash;

  const shown = all
    .filter((t) => filter === 'all' || t.date.slice(0, 7) === filter)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const p = bizTotals(biz, shown);

  const monthKeys = Array.from(new Set([...all.map((t) => t.date.slice(0, 7)), new Date().toISOString().slice(0, 7)])).sort();
  const monthly = monthKeys.map((m) => bizTotals(biz, all.filter((t) => t.date.slice(0, 7) === m)));
  const unpaid = all.filter((t) => t.status === 'unpaid');
  const periodName = filter === 'all' ? 'All time' : monthLabel(filter);

  return (
    <div className="page">
      <p className="hint">
        Track your GCash cash-in / cash-out business. <strong>Cash In</strong>: the customer gives you cash and you send GCash.
        <strong> Cash Out</strong>: the customer sends you GCash and you give cash. Your <strong>service fee is your profit</strong>.
        This is separate from your personal budget.
      </p>

      <div className="toolbar">
        <label className="month-select">
          <span>Period</span>
          <select className="input-blue" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All time</option>
            {[...monthKeys].reverse().map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
          </select>
        </label>
      </div>

      <section className="kpis">
        <Kpi label={`Profit · ${periodName}`} value={fmt(p.profit)} note={p.pendingProfit ? `+ ${fmt(p.pendingProfit)} fees unpaid` : 'Fees collected'} />
        <Kpi label="Cash In" value={fmt(p.cashinVolume)} note={`${p.cashinCount} transaction${p.cashinCount === 1 ? '' : 's'}`} />
        <Kpi label="Cash Out" value={fmt(p.cashoutVolume)} note={`${p.cashoutCount} transaction${p.cashoutCount === 1 ? '' : 's'}`} />
        <Kpi label="To collect (all time)" value={fmt(allTotals.toCollect)} note={`${unpaid.length} unpaid`} warn={allTotals.toCollect > 0} />
        <Kpi label="Total profit (all time)" value={fmt(allTotals.profit)} note={`${all.length} transactions`} />
      </section>

      <section className="grid-2">
        <div className="card">
          <div className="card-head">
            <h3>Float balances (estimated)</h3>
            <span className="muted">Starting float + all recorded transactions</span>
          </div>
          <dl className="stat-list">
            <div><dt>Starting cash</dt><dd><MoneyInput value={biz.startCash} onChange={(v) => setBiz({ startCash: v })} ariaLabel="Starting cash" /></dd></div>
            <div><dt>Starting GCash balance</dt><dd><MoneyInput value={biz.startGcash} onChange={(v) => setBiz({ startGcash: v })} ariaLabel="Starting GCash balance" /></dd></div>
            <div className="strong"><dt>Cash on hand now</dt><dd className={cashOnHand < 0 ? 'neg' : ''}>{fmt(cashOnHand)}</dd></div>
            <div className="strong"><dt>GCash balance now</dt><dd className={gcashBalance < 0 ? 'neg' : ''}>{fmt(gcashBalance)}</dd></div>
            <div><dt>Total float</dt><dd>{fmt(cashOnHand + gcashBalance)}</dd></div>
          </dl>
          {gcashBalance < 0 && <div className="alert">⚠ GCash balance is negative — check your starting balance or recorded transactions.</div>}
          <p className="muted" style={{ marginTop: 10 }}>Compare with your actual drawer and GCash app to spot missing entries.</p>
        </div>
        <div className="card">
          <div className="card-head">
            <h3>Fee settings</h3>
            <span className="muted">Used to suggest the fee — you can still type any fee</span>
          </div>
          <dl className="stat-list">
            <div><dt>Fee rate (%)</dt><dd><input className="input-blue" style={{ width: 80, textAlign: 'right' }} type="number" min="0" step="0.1" value={biz.feeRate} onChange={(e) => setBiz({ feeRate: Number(e.target.value) || 0 })} /></dd></div>
            <div><dt>Minimum fee</dt><dd><MoneyInput value={biz.minFee} onChange={(v) => setBiz({ minFee: v })} ariaLabel="Minimum fee" /></dd></div>
            <div><dt>Example: ₱1,000</dt><dd>fee {fmt(suggestFee(biz, 1000))}</dd></div>
            <div><dt>Example: ₱5,000</dt><dd>fee {fmt(suggestFee(biz, 5000))}</dd></div>
          </dl>
        </div>
      </section>

      <form className="card tx-form" onSubmit={submit}>
        <h3>{form.id ? 'Edit business transaction' : 'New business transaction'}</h3>
        <div className="form-grid">
          <label>Date<input type="date" className="input-blue" value={form.date} onChange={set('date')} required /></label>
          <label>Type
            <select className="input-blue" value={form.type} onChange={set('type')}>
              {Object.entries(BIZ_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Amount (₱)<input className="input-blue" inputMode="decimal" value={form.amount} onChange={set('amount')} placeholder="0.00" required /></label>
          <label>Service fee / profit (₱)<input className="input-blue" inputMode="decimal" value={form.fee} onChange={set('fee')} placeholder="0.00" /></label>
          <label>Customer<input className="input-blue" value={form.customer} onChange={set('customer')} placeholder="Name (optional)" /></label>
          <label>GCash reference no.<input className="input-blue" value={form.reference} onChange={set('reference')} placeholder="Optional" /></label>
          <label>Fee received via
            <select className="input-blue" value={form.feeVia} onChange={set('feeVia')}>
              <option>Cash</option><option>GCash</option>
            </select>
          </label>
          <label>Payment status
            <select className="input-blue" value={form.status} onChange={set('status')}>
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid (to collect)</option>
            </select>
          </label>
          <label className="wide">Notes<input className="input-blue" value={form.notes} onChange={set('notes')} placeholder="Optional" /></label>
          <div className="derived">
            <div><span className="muted">Customer pays / gets</span>
              <strong>
                {form.type === 'cashin'
                  ? `Pays ${fmt((parseFloat(form.amount) || 0) + (parseFloat(form.fee) || 0))} cash`
                  : `Gets ${fmt(parseFloat(form.amount) || 0)} cash`}
              </strong>
            </div>
          </div>
        </div>
        {error && <div className="alert">{error}</div>}
        <div className="form-actions">
          <button className="btn primary" type="submit">{form.id ? 'Save changes' : 'Add transaction'}</button>
          {form.id && <button className="btn" type="button" onClick={() => setForm(blank())}>Cancel</button>}
        </div>
      </form>

      <section className="card">
        <div className="card-head">
          <h3>Transactions · {periodName}</h3>
          <span className="muted">{shown.length} shown</span>
        </div>
        {shown.length === 0 ? (
          <div className="chart-empty">No business transactions for this period.</div>
        ) : (
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th><th>Type</th><th>Customer</th><th>Reference</th>
                  <th className="num">Amount</th><th className="num">Fee / profit</th>
                  <th>Status</th><th className="num">Cash</th><th className="num">GCash</th><th></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((t) => {
                  const e = bizEffect(t);
                  return (
                    <tr key={t.id}>
                      <td className="nowrap">{t.date}</td>
                      <td><span className={`type type-${t.type}`}>{BIZ_TYPES[t.type]}</span></td>
                      <td>{t.customer || '—'}{t.notes && <div className="muted">{t.notes}</div>}</td>
                      <td>{t.reference || '—'}</td>
                      <td className="num">{fmt(t.amount)}</td>
                      <td className="num">{fmt(t.fee)}</td>
                      <td>
                        {t.status === 'unpaid' ? (
                          <button className="btn-small danger" style={{ marginLeft: 0 }} onClick={() => updateTx(t.id, { status: 'paid' })} title="Mark as paid">
                            Unpaid · mark paid
                          </button>
                        ) : <span className="type type-saving">Paid</span>}
                      </td>
                      <td className={`num ${e.cash < 0 ? 'neg' : ''}`}>{signed(e.cash)}</td>
                      <td className={`num ${e.gcash < 0 ? 'neg' : ''}`}>{signed(e.gcash)}</td>
                      <td className="num nowrap">
                        <button className="btn-small" onClick={() => edit(t)}>Edit</button>
                        <button className="btn-small danger" onClick={() => remove(t.id)}>Delete</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4}>Total</td>
                  <td className="num">{fmt(p.cashinVolume + p.cashoutVolume)}</td>
                  <td className="num">{fmt(p.profit + p.pendingProfit)}</td>
                  <td></td>
                  <td className="num">{signed(p.cash)}</td>
                  <td className="num">{signed(p.gcash)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h3>Monthly profit</h3>
        <LineChart
          labels={monthKeys.map(monthLabel)}
          series={[{ name: 'Profit (fees collected)', color: SERIES_COLORS[2], values: monthly.map((m) => m.profit) }]}
        />
      </section>
    </div>
  );
}

function signed(n) {
  if (!n) return fmt(0);
  return `${n > 0 ? '+' : '−'}${fmt(Math.abs(n))}`;
}

function Kpi({ label, value, note, warn }) {
  return (
    <div className={`kpi ${warn ? 'warn' : ''}`}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {note && <div className="kpi-note">{note}</div>}
    </div>
  );
}
