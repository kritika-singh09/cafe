const BASE = `${import.meta.env.VITE_API_URL ?? ''}/api/v1`;
const KEY = 'cafe.tokens';

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}
export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: any,
  ) {
    super(message);
  }
}

export const getTokens = (): Tokens | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
};

export const setTokens = (tokens: Tokens | null): void => {
  if (tokens) localStorage.setItem(KEY, JSON.stringify({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }));
  else localStorage.removeItem(KEY);
  window.dispatchEvent(new Event('cafe:auth'));
};

interface Options {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
}

async function send(path: string, { method = 'GET', body, headers = {} }: Options): Promise<Response> {
  const token = getTokens()?.accessToken;
  try {
    return await fetch(BASE + path, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Cannot reach the server. Check your connection and try again.');
  }
}

let refreshing: Promise<boolean> | null = null;

/**
 * Refresh tokens are single use, and reusing one ends the session. So only one refresh may run at a
 * time, across every open tab.
 */
function refresh(staleAccessToken: string): Promise<boolean> {
  const run = async (): Promise<boolean> => {
    const current = getTokens();
    if (!current) return false;
    if (current.accessToken !== staleAccessToken) return true; // another tab already did it
    const res = await send('/auth/refresh', { method: 'POST', body: { refreshToken: current.refreshToken } });
    if (res.ok) {
      setTokens((await res.json()).data);
      return true;
    }
    if (res.status === 401) setTokens(null);
    return false;
  };
  refreshing ??= (navigator.locks ? navigator.locks.request('cafe.refresh', run) : run())
    .then(Boolean)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

async function call(path: string, options: Options): Promise<Response> {
  const used = getTokens()?.accessToken;
  let res = await send(path, options);
  const isCredentialCall = path === '/auth/login' || path === '/auth/register';
  if (res.status === 401 && used && !isCredentialCall) {
    if (await refresh(used)) res = await send(path, options);
    else if (!getTokens()) res = await send(path, options); // signed out: public routes still work
  }
  if (res.ok) return res;
  const error = (await res.json().catch(() => null))?.error;
  const fieldErrors =
    error?.code === 'VALIDATION_ERROR' && Array.isArray(error.details)
      ? error.details.map((d: any) => `${d.path || d.in}: ${d.message}`).join('; ')
      : '';
  throw new ApiError(res.status, error?.code ?? 'ERROR', fieldErrors || error?.message || `Request failed (${res.status})`, error?.details);
}

export async function api<T = any>(path: string, options: Options = {}): Promise<T> {
  const res = await call(path, options);
  if (res.status === 204 || res.status === 202) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text).data : undefined) as T;
}

export async function apiPage<T = any>(path: string): Promise<{ data: T[]; meta: PageMeta }> {
  return (await call(path, {})).json();
}

export async function download(path: string, filename: string): Promise<void> {
  const url = URL.createObjectURL(await (await call(path, {})).blob());
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}

/** Builds a query string, leaving out empty values. */
export const qs = (params: Record<string, unknown>): string => {
  const used = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return used.length ? `?${new URLSearchParams(used.map(([k, v]) => [k, String(v)]))}` : '';
};
