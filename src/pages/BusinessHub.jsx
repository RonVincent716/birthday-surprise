import React, { useState } from 'react';
import Business from './Business.jsx';
import MDGraphics from './MDGraphics.jsx';

const TABS = [
  { id: 'gcash', label: 'GCash Cash In / Out' },
  { id: 'md', label: 'MD Graphics' },
];

export default function BusinessHub(props) {
  const [tab, setTab] = useState(() => localStorage.getItem('business-tab') || 'gcash');

  const choose = (id) => {
    setTab(id);
    localStorage.setItem('business-tab', id);
  };

  return (
    <div className="page">
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={`tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => choose(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'gcash' ? <Business {...props} /> : <MDGraphics {...props} />}
    </div>
  );
}
