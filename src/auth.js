import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
} from 'firebase/auth';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase.js';
import { createDefaultState, loadState, normalizeState } from './data.js';

// ---------- login ----------
export const watchUser = (cb) => onAuthStateChanged(auth, cb);
export const signIn = (email, password) => signInWithEmailAndPassword(auth, email.trim(), password);
export const signUp = (email, password) => createUserWithEmailAndPassword(auth, email.trim(), password);
export const resetPassword = (email) => sendPasswordResetEmail(auth, email.trim());
export const signOut = () => fbSignOut(auth);

// Google sign-in: a popup window; falls back to a full-page redirect if the browser blocks popups.
export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(auth, provider);
  } catch (e) {
    if (e?.code === 'auth/popup-blocked' || e?.code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, provider);
    } else {
      throw e;
    }
  }
}

const MESSAGES = {
  'auth/invalid-email': 'That email address is not valid.',
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/wrong-password': 'Wrong email or password.',
  'auth/user-not-found': 'No account with that email.',
  'auth/email-already-in-use': 'An account with that email already exists. Sign in instead.',
  'auth/weak-password': 'Password must be at least 6 characters.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/network-request-failed': 'No internet connection.',
  'auth/operation-not-allowed': 'Email/Password sign-in is not turned on in Firebase.',
  'auth/popup-closed-by-user': 'Google sign-in was closed before finishing.',
  'auth/cancelled-popup-request': 'Google sign-in was closed before finishing.',
  'auth/account-exists-with-different-credential': 'This email already has an account. Sign in with email and password.',
  'auth/unauthorized-domain':'This website is not in Firebase’s Authorized domains list.',
};
export const authMessage = (e) => MESSAGES[e?.code] || e?.message || 'Something went wrong.';

// ---------- cloud data ----------
// Each user's tracker is one Firestore document: users/{uid} = { data: "<JSON>", updatedAt }.
// Data that was saved in this browser before Firebase is copied into the first account that signs in here.
const MIGRATED_KEY = 'finance-tracker-migrated-to';

const write = (uid, json) => setDoc(doc(db, 'users', uid), { data: json, updatedAt: serverTimestamp() });

export function useCloudState(uid) {
  const [state, setState] = useState(null);
  const [error, setError] = useState('');
  const synced = useRef(null); // JSON last read from or written to the cloud
  const pending = useRef(null); // JSON waiting to be written

  // Live updates from the cloud (also picks up edits made on other devices).
  useEffect(() => {
    return onSnapshot(
      doc(db, 'users', uid),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.hasPendingWrites) return;
        if (!snap.exists()) {
          if (snap.metadata.fromCache) return; // wait for the server before deciding the account is new
          const initial = localStorage.getItem(MIGRATED_KEY) ? createDefaultState() : loadState();
          localStorage.setItem(MIGRATED_KEY, uid);
          synced.current = JSON.stringify(initial);
          setState(initial);
          write(uid, synced.current).catch((e) => setError(e.message));
          return;
        }
        const json = snap.get('data');
        if (json === synced.current || json === pending.current) return;
        synced.current = json;
        try {
          setState(normalizeState(JSON.parse(json)));
        } catch {
          setError('Saved data could not be read.');
        }
      },
      (e) => setError(e.message),
    );
  }, [uid]);

  const flush = useCallback(async () => {
    const json = pending.current;
    if (!json) return;
    pending.current = null;
    synced.current = json;
    try {
      await write(uid, json);
    } catch (e) {
      setError(e.message);
    }
  }, [uid]);

  // Save changes to the cloud shortly after you stop typing.
  useEffect(() => {
    if (!state) return undefined;
    const json = JSON.stringify(state);
    if (json === synced.current) return undefined;
    pending.current = json;
    const t = setTimeout(flush, 700);
    return () => clearTimeout(t);
  }, [state, flush]);

  // Don't lose the last edit when the tab is hidden or closed.
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && flush();
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [flush]);

  return { state, setState, error, flush };
}
