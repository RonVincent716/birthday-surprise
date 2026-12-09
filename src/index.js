import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import Login from './pages/Login.jsx';
import { isSignedIn, signOut } from './auth.js';
import './styles/index.css';
import './styles/App.css';

function Root() {
  const [signedIn, setSignedIn] = useState(isSignedIn);

  if (!signedIn) return <Login onSuccess={() => setSignedIn(true)} />;

  return (
    <App
      onSignOut={() => {
        signOut();
        setSignedIn(false);
      }}
    />
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
