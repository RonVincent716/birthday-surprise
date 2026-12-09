import React, { useEffect, useState } from 'react';
import Dashboard from './pages/Dashboard.jsx';
import CutoffIncome from './pages/CutoffIncome.jsx';
import CutoffBudget from './pages/CutoffBudget.jsx';
import Transactions from './pages/Transactions.jsx';
import MonthlySummary from './pages/MonthlySummary.jsx';
import Guide from './pages/Guide.jsx';
import BusinessHub from './pages/BusinessHub.jsx';
import DataSettings from './pages/DataSettings.jsx';
import './styles/App.css';

const NAV = [
  { section: 'Personal' },
  { id: 'dashboard', label: 'Dashboard', icon: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z' },
  { id: 'income', label: 'Cutoff Income', icon: 'M2 6h20v12H2V6zm10 3a3 3 0 100 6 3 3 0 000-6zM5 9v6M19 9v6' },
  { id: 'budget', label: 'Cutoff Budget', icon: 'M4 4h16v4H4V4zm0 6h10v4H4v-4zm0 6h13v4H4v-4z' },
  { id: 'transactions', label: 'Transactions', icon: 'M4 7h13l-3-3M20 17H7l3 3' },
  { id: 'summary', label: 'Monthly Summary', icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
  { section: 'Business' },
  { id: 'business', label: 'Business', icon: 'M3 8h18v12H3V8zm5 0V5a1 1 0 011-1h6a1 1 0 011 1v3M3 13h18' },
  { section: 'Help' },
  { id: 'guide', label: 'How to Use', icon: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 7v8m0-11v.01' },
  { id: 'data', label: 'Data & Backup', icon: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zm0 0v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3' },
];

export default function App({ state, setState, userEmail, syncError, onSignOut }) {
  const [page, setPage] = useState('dashboard');
  const [month, setMonth] = useState(() => {
    const today = new Date().toISOString().slice(0, 7);
    return state.months.includes(today) ? today : state.months[0];
  });
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    if (!state.months.includes(month)) setMonth(state.months[0]);
  }, [state.months, month]);

  // While the mobile menu is open: lock page scroll and close on Escape.
  useEffect(() => {
    if (!navOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setNavOpen(false); };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('no-scroll');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('no-scroll');
    };
  }, [navOpen]);

  const go = (id) => {
    setPage(id);
    setNavOpen(false);
    window.scrollTo(0, 0);
  };

  const props = { state, setState, month, setMonth, go };
  const current = NAV.find((n) => n.id === page);

  return (
    <div className={`app ${navOpen ? 'nav-open' : ''}`}>
      <aside className="sidebar" id="app-sidebar" aria-label="Main menu">
        <div className="brand">
          <span className="brand-mark">₱</span>
          <div>
            <div className="brand-name">Finance Tracker</div>
            <div className="brand-sub">Cutoff budgeting</div>
          </div>
          <button className="sidebar-close" onClick={() => setNavOpen(false)} aria-label="Close menu">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <nav>
          {NAV.map((n) => n.section ? (
            <div key={n.section} className="nav-section">{n.section}</div>
          ) : (
            <button
              key={n.id}
              className={`nav-item ${page === n.id ? 'active' : ''}`}
              onClick={() => go(n.id)}
            >
              <svg viewBox="0 0 24 24" className="nav-icon" aria-hidden="true">
                <path d={n.icon} />
              </svg>
              {n.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          <button className="nav-item signout-btn" onClick={onSignOut}>
            <svg viewBox="0 0 24 24" className="nav-icon" aria-hidden="true">
              <path d="M15 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4M10 17l-5-5 5-5M5 12h11" />
            </svg>
            Sign out
          </button>
          <div className="signed-in-as" title={userEmail}>{userEmail}</div>
          <div>{syncError ? <span className="sync-error">Not saved: {syncError}</span> : 'Saved to your account automatically'}</div>
        </div>
      </aside>

      <div className="scrim" onClick={() => setNavOpen(false)} />

      <main className="main">
        <header className="topbar">
          <button
            className={`menu-btn ${navOpen ? 'is-open' : ''}`}
            onClick={() => setNavOpen((o) => !o)}
            aria-label={navOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={navOpen}
            aria-controls="app-sidebar"
          >
            <span className="burger" aria-hidden="true"><span /><span /><span /></span>
          </button>
          <h1>{current?.label}</h1>
        </header>
        <div className="content">
          {page === 'dashboard' && <Dashboard {...props} />}
          {page === 'income' && <CutoffIncome {...props} />}
          {page === 'budget' && <CutoffBudget {...props} />}
          {page === 'transactions' && <Transactions {...props} />}
          {page === 'summary' && <MonthlySummary {...props} />}
          {page === 'business' && <BusinessHub {...props} />}
          {page === 'guide' && <Guide {...props} />}
          {page === 'data' && <DataSettings {...props} />}
        </div>
      </main>
    </div>
  );
}
