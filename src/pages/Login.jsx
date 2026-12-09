import React, { useState } from 'react';
import { hasAccount, createAccount, signIn } from '../auth.js';

export default function Login({ onSuccess }) {
  const [setup] = useState(() => !hasAccount());
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) return setError('Enter a username and password.');
    if (setup) {
      if (password.length < 6) return setError('Password must be at least 6 characters.');
      if (password !== confirm) return setError('Passwords do not match.');
    }
    setBusy(true);
    try {
      if (setup) {
        await createAccount(username, password);
        onSuccess();
      } else if (await signIn(username, password)) {
        onSuccess();
      } else {
        setError('Wrong username or password.');
      }
    } catch {
      setError('Login is not available in this browser.');
    }
    setBusy(false);
  };

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand">
          <span className="brand-mark">₱</span>
          <div>
            <div className="login-title">Finance Tracker</div>
            <div className="muted">{setup ? 'Create your login' : 'Sign in to continue'}</div>
          </div>
        </div>

        {setup && (
          <p className="hint">
            First time here. Choose a username and password. You'll need them to open the tracker in this browser.
          </p>
        )}

        <label className="login-field">
          <span>Username</span>
          <input
            className="input-blue"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoFocus
          />
        </label>
        <label className="login-field">
          <span>Password</span>
          <input
            className="input-blue"
            type="password"
            autoComplete={setup ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {setup && (
          <label className="login-field">
            <span>Confirm password</span>
            <input
              className="input-blue"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </label>
        )}

        {error && <div className="alert">{error}</div>}

        <button className="btn primary login-btn" type="submit" disabled={busy}>
          {busy ? 'Please wait…' : setup ? 'Create login' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}
