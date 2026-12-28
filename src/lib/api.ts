/**
 * Demo version: requests are answered in the browser by ./demo/server, with no backend.
 * The version that talks to the real API is kept in ./api.real.ts.
 */
import { DemoError, handle } from './demo/server';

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
  if (tokens) localStorage.setItem(KEY, JSON.stringify(tokens));
  else localStorage.removeItem(KEY);
  window.dispatchEvent(new Event('cafe:auth'));
};

interface Options {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
}

async function call(path: string, { method = 'GET', body }: Options): Promise<any> {
  await new Promise((done) => setTimeout(done, 120)); // so loading states behave as they would online
  try {
    // A copy, so that pages cannot change the stored data by accident.
    return structuredClone(handle(method, path, body, getTokens()?.accessToken));
  } catch (e) {
    if (!(e instanceof DemoError)) throw e;
    if (e.status === 401) setTokens(null);
    throw new ApiError(e.status, 'DEMO', e.message);
  }
}

export async function api<T = any>(path: string, options: Options = {}): Promise<T> {
  return (await call(path, options)).data as T;
}

export async function apiPage<T = any>(path: string): Promise<{ data: T[]; meta: PageMeta }> {
  return call(path, {});
}

export async function download(_path: string, _filename: string): Promise<void> {
  throw new ApiError(404, 'DEMO', 'Downloads are not available in the demo');
}

/** Builds a query string, leaving out empty values. */
export const qs = (params: Record<string, unknown>): string => {
  const used = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return used.length ? `?${new URLSearchParams(used.map(([k, v]) => [k, String(v)]))}` : '';
};
