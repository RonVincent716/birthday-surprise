import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import Login from './pages/Login.jsx';
import { firebaseReady } from './firebase.js';
import { signOut, useCloudState, watchUser } from './auth.js';
import './styles/index.css';
import './styles/App.css';

function Screen({ children }) {
  return (
    <div className="login-wrap">
      <div className="login-card login-status">{children}</div>
    </div>
  );
}

function SignedInApp({ user }) {
  const { state, setState, error, flush } = useCloudState(user.uid);

  if (!state) {
    return (
      <Screen>
        {error ? <div className="alert">Could not load your data: {error}</div> : 'Loading your data…'}
      </Screen>
    );
  }

  return (
    <App
      state={state}
      setState={setState}
      userEmail={user.email}
      syncError={error}
      onSignOut={async () => {
        await flush();
        await signOut();
      }}
    />
  );
}

function Root() {
  const [user, setUser] = useState(undefined); // undefined = still checking

  useEffect(() => (firebaseReady ? watchUser(setUser) : undefined), []);

  if (!firebaseReady) {
    return (
      <Screen>
        <div className="alert">
          Firebase is not set up yet. Add the REACT_APP_FIREBASE_* environment variables and rebuild.
        </div>
      </Screen>
    );
  }
  if (user === undefined) return <Screen>Loading…</Screen>;
  if (!user) return <Login />;
  return <SignedInApp key={user.uid} user={user} />;
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
