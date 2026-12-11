// Client-side auth helpers: token storage and a fetch that renews an expired access token.

const ACCESS = "access_token";
const REFRESH = "refresh_token";

export function saveTokens(access: string, refresh?: string) {
  localStorage.setItem(ACCESS, access);
  if (refresh) localStorage.setItem(REFRESH, refresh);
  window.dispatchEvent(new Event("auth-change"));
}

export function clearTokens() {
  localStorage.removeItem(ACCESS);
  localStorage.removeItem(REFRESH);
  window.dispatchEvent(new Event("auth-change"));
}

export function hasToken() {
  return typeof window !== "undefined" && !!localStorage.getItem(ACCESS);
}

/** Logs in with username and password and stores both tokens. Returns false on bad credentials. */
export async function login(username: string, password: string): Promise<boolean> {
  const res = await fetch("/api/token/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) return false;
  const data = await res.json();
  saveTokens(data.access, data.refresh);
  return true;
}

let refreshing: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  const refresh = localStorage.getItem(REFRESH);
  if (!refresh) return false;
  // Share one refresh between requests that fail at the same time.
  refreshing ??= fetch("/api/token/refresh/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  })
    .then(async (res) => {
      if (!res.ok) return false;
      const data = await res.json();
      saveTokens(data.access, data.refresh);
      return true;
    })
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

export class AuthError extends Error {
  constructor() {
    super("Your session has expired. Please log in again.");
  }
}

/**
 * fetch with the Authorization header. On a 401 it renews the access token once and retries;
 * if that fails it clears the tokens and throws AuthError, so callers can send the user to /login.
 */
export async function authFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const send = () => {
    const headers = new Headers(init.headers);
    const token = localStorage.getItem(ACCESS);
    if (token) headers.set("Authorization", `Bearer ${token}`);
    if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    return fetch(url, { ...init, headers });
  };

  let res = await send();
  if (res.status === 401 && (await refreshAccessToken())) {
    res = await send();
  }
  if (res.status === 401) {
    clearTokens();
    throw new AuthError();
  }
  return res;
}

/** Path to send a logged-out user to, returning them here after login. */
export function loginPath(returnTo?: string) {
  const path = returnTo ?? (typeof window !== "undefined" ? window.location.pathname : "/");
  return `/login?next=${encodeURIComponent(path)}`;
}
