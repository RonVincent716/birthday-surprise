import React, { useState } from 'react';
import { fmt, fmtShort, OTHER_COLOR } from '../data';

// ---------- Donut chart ----------
// items: [{ name, value, color }]. Items beyond the first 8 named colors fold into "Other".
export function DonutChart({ items, emptyText = 'No data yet' }) {
  const [hover, setHover] = useState(null);
  const data = items.filter((d) => d.value > 0);
  const total = data.reduce((a, d) => a + d.value, 0);

  if (!total) return <div className="chart-empty">{emptyText}</div>;

  const size = 180;
  const r = 80;
  const inner = 52;
  const cx = size / 2;
  const cy = size / 2;
  let angle = -Math.PI / 2;

  const arcs = data.map((d) => {
    const frac = d.value / total;
    const start = angle;
    const end = angle + frac * Math.PI * 2;
    angle = end;
    return { ...d, frac, start, end };
  });

  const arcPath = (start, end) => {
    if (end - start >= Math.PI * 2 - 1e-6) end = start + Math.PI * 2 - 1e-4;
    const large = end - start > Math.PI ? 1 : 0;
    const p = (rad, a) => [cx + rad * Math.cos(a), cy + rad * Math.sin(a)];
    const [x1, y1] = p(r, start);
    const [x2, y2] = p(r, end);
    const [x3, y3] = p(inner, end);
    const [x4, y4] = p(inner, start);
    return `M${x1},${y1} A${r},${r} 0 ${large} 1 ${x2},${y2} L${x3},${y3} A${inner},${inner} 0 ${large} 0 ${x4},${y4} Z`;
  };

  const active = hover != null ? arcs[hover] : null;

  return (
    <div className="donut">
      <svg viewBox={`0 0 ${size} ${size}`} className="donut-svg" role="img" aria-label="Pie chart">
        {arcs.map((a, i) => (
          <path
            key={a.name}
            d={arcPath(a.start, a.end)}
            fill={a.color || OTHER_COLOR}
            stroke="var(--surface)"
            strokeWidth="2"
            opacity={hover == null || hover === i ? 1 : 0.35}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <title>{`${a.name}: ${fmt(a.value)} (${(a.frac * 100).toFixed(1)}%)`}</title>
          </path>
        ))}
        <text x={cx} y={cy - 4} textAnchor="middle" className="donut-center-label">
          {active ? active.name.slice(0, 16) : 'Total'}
        </text>
        <text x={cx} y={cy + 14} textAnchor="middle" className="donut-center-value">
          {fmtShort(active ? active.value : total)}
        </text>
      </svg>
      <ul className="legend">
        {arcs.map((a, i) => (
          <li
            key={a.name}
            className={hover === i ? 'active' : ''}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <span className="swatch" style={{ background: a.color || OTHER_COLOR }} />
            <span className="legend-name">{a.name}</span>
            <span className="legend-value">{fmt(a.value)}</span>
            <span className="legend-pct">{(a.frac * 100).toFixed(0)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- Line chart ----------
// labels: x labels; series: [{ name, color, values: number[] }]
export function LineChart({ labels, series, height = 260 }) {
  const [hover, setHover] = useState(null);
  const width = 760;
  const pad = { top: 16, right: 24, bottom: 34, left: 64 };
  const w = width - pad.left - pad.right;
  const h = height - pad.top - pad.bottom;

  const maxVal = Math.max(1, ...series.flatMap((s) => s.values));
  const niceMax = niceCeil(maxVal);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * niceMax);

  const x = (i) => pad.left + (labels.length <= 1 ? w / 2 : (i / (labels.length - 1)) * w);
  const y = (v) => pad.top + h - (v / niceMax) * h;

  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * width;
    const step = labels.length > 1 ? w / (labels.length - 1) : w;
    const i = Math.round((px - pad.left) / step);
    setHover(Math.max(0, Math.min(labels.length - 1, i)));
  };

  return (
    <div className="linechart">
      <div className="legend-row">
        {series.map((s) => (
          <span key={s.name} className="legend-inline">
            <span className="swatch line" style={{ background: s.color }} />
            {s.name}
          </span>
        ))}
      </div>
      <div className="linechart-wrap">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="linechart-svg"
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
          role="img"
          aria-label="Monthly income versus actual spending"
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} className="grid" />
              <text x={pad.left - 8} y={y(t) + 4} textAnchor="end" className="axis-label">
                {fmtShort(t)}
              </text>
            </g>
          ))}
          {labels.map((l, i) => (
            <text key={l} x={x(i)} y={height - 10} textAnchor="middle" className="axis-label">
              {l.replace(' 20', " '")}
            </text>
          ))}
          {hover != null && (
            <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + h} className="crosshair" />
          )}
          {series.map((s) => (
            <g key={s.name}>
              <polyline
                fill="none"
                stroke={s.color}
                strokeWidth="2"
                strokeLinejoin="round"
                points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
              />
              {s.values.map((v, i) => (
                <circle
                  key={i}
                  cx={x(i)}
                  cy={y(v)}
                  r={hover === i ? 5 : 3}
                  fill={s.color}
                  stroke="var(--surface)"
                  strokeWidth="2"
                />
              ))}
            </g>
          ))}
        </svg>
        {hover != null && (
          <div
            className="chart-tooltip"
            style={{
              left: `${(x(hover) / width) * 100}%`,
              transform: hover > labels.length / 2 ? 'translateX(calc(-100% - 12px))' : 'translateX(12px)',
            }}
          >
            <strong>{labels[hover]}</strong>
            {series.map((s) => (
              <div key={s.name} className="tt-row">
                <span className="swatch" style={{ background: s.color }} />
                <span>{s.name}</span>
                <span className="tt-val">{fmt(s.values[hover])}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function niceCeil(v) {
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / exp;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return nice * exp;
}
