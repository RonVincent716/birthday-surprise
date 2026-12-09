import React, { useState } from 'react';
import {
  defaultMdGraphics, fmt, MD_PAYMENT_MODES, MD_SERVICES, MD_WORK_STATUS, mdModeColor, mdTotals,
  monthLabel, SERIES_COLORS, uid,
} from '../data';
import { DonutChart, LineChart } from '../components/Charts.jsx';

const today = () => new Date().toISOString().slice(0, 10);
const thisMonth = () => new Date().toISOString().slice(0, 7);

export default function MDGraphics({ state, setState }) {
  const getMd = (s) => ({ ...defaultMdGraphics(), ...(s.mdGraphics || {}) });
  const jobs = getMd(state).jobs;

  const blank = () => ({
    id: null, client: '', description: '', service: '', submitted: today(), amount: '',
    mode: 'Cash', started: '', completed: '', payment: 'unpaid', status: 'pending',
  });
  const [form, setForm] = useState(blank);
  const [period, setPeriod] = useState(thisMonth());
  const [statusFilter, setStatusFilter] = useState('all');
  const [error, setError] = useState('');

  const setJobs = (fn) => setState((s) => ({ ...s, mdGraphics: { ...getMd(s), jobs: fn(getMd(s).jobs) } }));
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    if (!form.client.trim()) return setError('Enter the client name.');
    if (!form.service.trim()) return setError('Enter the kind of service.');
    if (!form.submitted) return setError('Enter the date of submission.');
    if (!(amount >= 0) || form.amount === '') return setError('Enter the amount.');
    if (form.started && form.completed && form.completed < form.started) return setError('Date completed cannot be before date started.');
    setError('');
    const job = {
      ...form,
      id: form.id || uid(),
      client: form.client.trim(),
      description: form.description.trim(),
      service: form.service.trim(),
      amount: Math.round(amount * 100) / 100,
    };
    setJobs((list) => (form.id ? list.map((j) => (j.id === form.id ? job : j)) : [...list, job]));
    setForm(blank());
  };

  const update = (id, patch) => setJobs((list) => list.map((j) => (j.id === id ? { ...j, ...patch } : j)));

  const remove = (id) => {
    if (!window.confirm('Delete this job?')) return;
    setJobs((list) => list.filter((j) => j.id !== id));
    if (form.id === id) setForm(blank());
  };

  const edit = (j) => {
    setForm({ ...blank(), ...j, amount: String(j.amount) });
    document.getElementById('md-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  // ---------- dashboard numbers ----------
  const monthKeys = Array.from(new Set([...jobs.map((j) => j.submitted.slice(0, 7)), thisMonth()])).sort();
  const inPeriod = jobs.filter((j) => period === 'all' || j.submitted.slice(0, 7) === period);
  const t = mdTotals(inPeriod);
  const allT = mdTotals(jobs);
  const monthly = monthKeys.map((m) => mdTotals(jobs.filter((j) => j.submitted.slice(0, 7) === m)));
  const periodName = period === 'all' ? 'All time' : monthLabel(period);

  const byMode = MD_PAYMENT_MODES.map((m) => ({
    name: m,
    color: mdModeColor(m),
    value: inPeriod.filter((j) => j.mode === m && j.payment === 'paid').reduce((a, j) => a + j.amount, 0),
  }));

  const byService = Object.values(
    inPeriod.reduce((acc, j) => {
      const k = j.service;
      acc[k] = acc[k] || { service: k, count: 0, paid: 0, billed: 0 };
      acc[k].count += 1;
      acc[k].billed += j.amount;
      if (j.payment === 'paid') acc[k].paid += j.amount;
      return acc;
    }, {}),
  ).sort((a, b) => b.billed - a.billed);

  const list = inPeriod
    .filter((j) => statusFilter === 'all' || j.status === statusFilter || (statusFilter === 'unpaid' && j.payment === 'unpaid'))
    .sort((a, b) => (a.submitted < b.submitted ? 1 : a.submitted > b.submitted ? -1 : 0));

  return (
    <div className="page">
      {/* ---------- Dashboard ---------- */}
      <div className="toolbar">
        <label className="month-select">
          <span>Period</span>
          <select className="input-blue" value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="all">All time</option>
            {[...monthKeys].reverse().map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
          </select>
        </label>
        <span className="muted">Jobs count in the month of their date of submission. Income = paid jobs.</span>
      </div>

      <section className="kpis">
        <Kpi label={`Income · ${periodName}`} value={fmt(t.paid)} note={`${inPeriod.filter((j) => j.payment === 'paid').length} paid job(s)`} />
        <Kpi label="Unpaid (to collect)" value={fmt(t.unpaid)} note={`${inPeriod.filter((j) => j.payment === 'unpaid').length} unpaid job(s)`} warn={t.unpaid > 0} />
        <Kpi label="Total billed" value={fmt(t.billed)} note={`${t.count} job(s)`} />
        <Kpi label="Job status" value={`${t.pending} · ${t.done} · ${t.delivered}`} note="Pending · Done · Delivered" />
        <Kpi label="All-time income" value={fmt(allT.paid)} note={`${fmt(allT.unpaid)} still unpaid`} />
      </section>

      <section className="card">
        <h3>Monthly income</h3>
        <LineChart
          labels={monthKeys.map(monthLabel)}
          series={[
            { name: 'Income (paid)', color: SERIES_COLORS[0], values: monthly.map((m) => m.paid) },
            { name: 'Unpaid', color: SERIES_COLORS[1], values: monthly.map((m) => m.unpaid) },
          ]}
        />
      </section>

      <section className="grid-2">
        <div className="card">
          <h3>Income by mode of payment · {periodName}</h3>
          <DonutChart items={byMode} emptyText="No paid jobs in this period" />
        </div>
        <div className="card">
          <h3>By kind of service · {periodName}</h3>
          {byService.length === 0 ? (
            <div className="chart-empty">No jobs in this period</div>
          ) : (
            <div className="table-scroll">
            <table className="table compact">
              <thead><tr><th>Service</th><th className="num">Jobs</th><th className="num">Billed</th><th className="num">Paid</th></tr></thead>
              <tbody>
                {byService.map((s) => (
                  <tr key={s.service}>
                    <td>{s.service}</td>
                    <td className="num">{s.count}</td>
                    <td className="num">{fmt(s.billed)}</td>
                    <td className="num">{fmt(s.paid)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </div>
      </section>

      {/* ---------- Job form ---------- */}
      <form id="md-form" className="card tx-form" onSubmit={submit}>
        <h3>{form.id ? 'Edit MD Graphics job' : 'New MD Graphics job'}</h3>
        <div className="form-grid">
          <label>Client name<input className="input-blue" value={form.client} onChange={set('client')} placeholder="Name" required /></label>
          <label>Kind of service
            <input className="input-blue" list="md-services" value={form.service} onChange={set('service')} placeholder="Choose or type" required />
            <datalist id="md-services">{MD_SERVICES.map((s) => <option key={s} value={s} />)}</datalist>
          </label>
          <label className="wide">Description<input className="input-blue" value={form.description} onChange={set('description')} placeholder="e.g. 3x6 ft birthday tarpaulin" /></label>
          <label>Date of submission<input type="date" className="input-blue" value={form.submitted} onChange={set('submitted')} required /></label>
          <label>Amount (₱)<input className="input-blue" inputMode="decimal" value={form.amount} onChange={set('amount')} placeholder="0.00" required /></label>
          <label>Mode of payment
            <select className="input-blue" value={form.mode} onChange={set('mode')}>
              {MD_PAYMENT_MODES.map((m) => <option key={m}>{m}</option>)}
            </select>
          </label>
          <label>Payment
            <select className="input-blue" value={form.payment} onChange={set('payment')}>
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid</option>
            </select>
          </label>
          <label>Date started<input type="date" className="input-blue" value={form.started} onChange={set('started')} /></label>
          <label>Date completed<input type="date" className="input-blue" value={form.completed} onChange={set('completed')} /></label>
          <label>Job status
            <select className="input-blue" value={form.status} onChange={set('status')}>
              {Object.entries(MD_WORK_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        </div>
        {error && <div className="alert">{error}</div>}
        <div className="form-actions">
          <button className="btn primary" type="submit">{form.id ? 'Save changes' : 'Add job'}</button>
          {form.id && <button className="btn" type="button" onClick={() => setForm(blank())}>Cancel</button>}
        </div>
      </form>

      {/* ---------- Job list ---------- */}
      <section className="card">
        <div className="card-head">
          <h3>Jobs · {periodName}</h3>
          <label className="month-select">
            <span>Show</span>
            <select className="input-blue" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="done">Done</option>
              <option value="delivered">Delivered</option>
              <option value="unpaid">Unpaid</option>
            </select>
          </label>
        </div>
        {list.length === 0 ? (
          <div className="chart-empty">No jobs to show.</div>
        ) : (
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>Submitted</th><th>Client</th><th>Service / description</th><th className="num">Amount</th>
                  <th>Mode</th><th>Started</th><th>Completed</th><th>Payment</th><th>Status</th><th></th>
                </tr>
              </thead>
              <tbody>
                {list.map((j) => (
                  <tr key={j.id}>
                    <td className="nowrap">{j.submitted}</td>
                    <td>{j.client}</td>
                    <td>{j.service}{j.description && <div className="muted">{j.description}</div>}</td>
                    <td className="num">{fmt(j.amount)}</td>
                    <td><span className="swatch" style={{ background: mdModeColor(j.mode) }} /> {j.mode}</td>
                    <td className="nowrap">{j.started || '—'}</td>
                    <td className="nowrap">{j.completed || '—'}</td>
                    <td>
                      <select
                        className={`pill-select ${j.payment === 'paid' ? 'type-saving' : 'type-expense'}`}
                        value={j.payment}
                        onChange={(e) => update(j.id, { payment: e.target.value })}
                        aria-label="Payment"
                      >
                        <option value="paid">Paid</option>
                        <option value="unpaid">Unpaid</option>
                      </select>
                    </td>
                    <td>
                      <select
                        className={`pill-select status-${j.status}`}
                        value={j.status}
                        onChange={(e) => {
                          const status = e.target.value;
                          update(j.id, status !== 'pending' && !j.completed ? { status, completed: today() } : { status });
                        }}
                        aria-label="Job status"
                      >
                        {Object.entries(MD_WORK_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </td>
                    <td className="num nowrap">
                      <button className="btn-small" onClick={() => edit(j)}>Edit</button>
                      <button className="btn-small danger" onClick={() => remove(j.id)}>Delete</button>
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

function Kpi({ label, value, note, warn }) {
  return (
    <div className={`kpi ${warn ? 'warn' : ''}`}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {note && <div className="kpi-note">{note}</div>}
    </div>
  );
}
