import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';

// Values come from environment variables (.env.local locally, Vercel → Environment Variables in production).
// clean() removes stray spaces, quotes and trailing commas copied from the firebaseConfig snippet.
const clean = (v) => (v || '').trim().replace(/,$/, '').trim().replace(/^["']|["']$/g, '').trim();

const config = {
  apiKey: clean(process.env.REACT_APP_FIREBASE_API_KEY),
  authDomain: clean(process.env.REACT_APP_FIREBASE_AUTH_DOMAIN),
  projectId: clean(process.env.REACT_APP_FIREBASE_PROJECT_ID),
  storageBucket: clean(process.env.REACT_APP_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: clean(process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID),
  appId: clean(process.env.REACT_APP_FIREBASE_APP_ID),
};

export const firebaseReady = Boolean(config.apiKey && config.authDomain && config.projectId);

const app = firebaseReady ? initializeApp(config) : null;

export const auth = app ? getAuth(app) : null;

// Offline cache: the app keeps working without internet and syncs when back online.
export const db = app
  ? initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })
  : null;
