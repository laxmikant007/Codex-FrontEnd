// Bearer session token storage (the Codex session JWT issued by /api/auth/google).
const TOKEN_KEY = 'codex_session';

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* storage unavailable */
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
}

export function authHeaders(): Record<string, string> {
  const t = getToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}

/** On a 401, drop the dead session and let the app show the login gate. */
export function handleUnauthorized(status: number): void {
  if (status === 401) {
    clearToken();
    try {
      window.dispatchEvent(new Event('codex:unauthorized'));
    } catch {
      /* non-browser */
    }
  }
}
