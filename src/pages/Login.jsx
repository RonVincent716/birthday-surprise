import React, { useState } from 'react';
import { authMessage, resetPassword, signIn, signUp } from '../auth.js';

const TITLES = {
  signin: 'Sign in to continue',
  signup: 'Create your account',
  reset: 'Reset your password',
};

export default function Login() {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const switchTo = (m) => {
    setMode(m);
    setError('');
    setNotice('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!email.trim()) return setError('Enter your email.');
    if (mode !== 'reset' && !password) return setError('Enter your password.');
    if (mode === 'signup' && password !== confirm) return setError('Passwords do not match.');
    setBusy(true);
    try {
      if (mode === 'signin') await signIn(email, password);
      else if (mode === 'signup') await signUp(email, password);
      else {
        await resetPassword(email);
        setNotice('Check your email for a link to reset your password.');
      }
    } catch (err) {
      setError(authMessage(err));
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
            <div className="muted">{TITLES[mode]}</div>
          </div>
        </div>

        <label className="login-field">
          <span>Email</span>
          <input
            className="input-blue"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
          />
        </label>

        {mode !== 'reset' && (
          <label className="login-field">
            <span>Password</span>
            <input
              className="input-blue"
              type="password"
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        )}

        {mode === 'signup' && (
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
        {notice && <div className="notice">{notice}</div>}

        <button className="btn primary login-btn" type="submit" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send reset link'}
        </button>

        <div className="login-links">
          {mode === 'signin' ? (
            <>
              <button type="button" className="link" onClick={() => switchTo('signup')}>Create an account</button>
              <button type="button" className="link" onClick={() => switchTo('reset')}>Forgot password?</button>
            </>
          ) : (
            <button type="button" className="link" onClick={() => switchTo('signin')}>Back to sign in</button>
          )}
        </div>
      </form>
    </div>
  );
}
