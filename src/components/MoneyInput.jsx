import React, { useEffect, useState } from 'react';

// Blue editable money cell (spreadsheet convention: blue = input you can change).
export default function MoneyInput({ value, onChange, ariaLabel }) {
  const [text, setText] = useState(String(value ?? 0));

  useEffect(() => {
    setText(String(value ?? 0));
  }, [value]);

  const commit = () => {
    const n = parseFloat(String(text).replace(/[^0-9.-]/g, ''));
    const v = Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0;
    setText(String(v));
    if (v !== Number(value)) onChange(v);
  };

  return (
    <div className="money-input">
      <span className="peso">₱</span>
      <input
        className="input-blue"
        inputMode="decimal"
        value={text}
        aria-label={ariaLabel}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onFocus={(e) => e.target.select()}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
    </div>
  );
}
