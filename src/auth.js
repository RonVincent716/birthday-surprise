// Browser-only login. The password is never stored; only a salted SHA-256 hash.
const AUTH_KEY = 'finance-tracker-auth';
const SESSION_KEY = 'finance-tracker-session';

const toHex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');

async function hash(salt, username, password) {
  const data = new TextEncoder().encode(`${salt}:${username.trim().toLowerCase()}:${password}`);
  return toHex(await crypto.subtle.digest('SHA-256', data));
}

function readAccount() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEY));
  } catch {
    return null;
  }
}

export const hasAccount = () => !!readAccount()?.hash;

export async function createAccount(username, password) {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  localStorage.setItem(AUTH_KEY, JSON.stringify({ salt, hash: await hash(salt, username, password) }));
  localStorage.setItem(SESSION_KEY, '1');
}

export async function signIn(username, password) {
  const acc = readAccount();
  if (!acc) return false;
  const ok = (await hash(acc.salt, username, password)) === acc.hash;
  if (ok) localStorage.setItem(SESSION_KEY, '1');
  return ok;
}

export const isSignedIn = () => hasAccount() && localStorage.getItem(SESSION_KEY) === '1';

export const signOut = () => localStorage.removeItem(SESSION_KEY);
