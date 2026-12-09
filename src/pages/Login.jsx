import React, { useState } from 'react';
import { authMessage, resetPassword, signIn, signInWithGoogle, signUp } from '../auth.js';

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

  const google = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await signInWithGoogle();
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

        {mode !== 'reset' && (
          <>
            <button type="button" className="btn google-btn" onClick={google} disabled={busy}>
              <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.5 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.7 17.7 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z" />
                <path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6C1 16.5 0 20.1 0 24s1 7.5 2.6 10.7l7.8-6z" />
                <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.7-4.2-13.6-10l-7.8 6C6.6 42.6 14.6 48 24 48z" />
              </svg>
              Continue with Google
            </button>
            <div className="login-divider"><span>or use email</span></div>
          </>
        )}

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
