import React from 'react';
import { monthLabel } from '../data';

export default function MonthSelect({ state, month, setMonth, label = 'Month' }) {
  return (
    <label className="month-select">
      <span>{label}</span>
      <select className="input-blue" value={month} onChange={(e) => setMonth(e.target.value)}>
        {state.months.map((m) => (
          <option key={m} value={m}>{monthLabel(m)}</option>
        ))}
      </select>
    </label>
  );
}
