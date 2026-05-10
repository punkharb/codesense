const SESSION_KEY = 'codesense.sessionId';
const NAME_KEY = 'codesense.displayName';
const TOKEN_KEY = 'codesense.authToken';

const NAME_LISTENERS = new Set<() => void>();
const AUTH_LISTENERS = new Set<() => void>();

export function getSessionId(): string {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export function getDisplayName(): string | null {
  const raw = localStorage.getItem(NAME_KEY);
  if (!raw) return null;
  const trimmed = raw.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export function setDisplayName(name: string | null): void {
  if (name === null || name.trim().length === 0) {
    localStorage.removeItem(NAME_KEY);
  } else {
    localStorage.setItem(NAME_KEY, name.trim().slice(0, 30));
  }
  NAME_LISTENERS.forEach((fn) => fn());
}

export function onDisplayNameChange(cb: () => void): () => void {
  NAME_LISTENERS.add(cb);
  return () => NAME_LISTENERS.delete(cb);
}

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
  AUTH_LISTENERS.forEach((fn) => fn());
}

export function onAuthChange(cb: () => void): () => void {
  AUTH_LISTENERS.add(cb);
  return () => AUTH_LISTENERS.delete(cb);
}
