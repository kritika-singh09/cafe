import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, getTokens, setTokens, type Tokens } from './lib/api';
import { useLoad } from './lib/hooks';
import type { Cafe, Cart, Me } from './lib/types';

interface App {
  cafe: Cafe | undefined;
  reloadCafe: () => Promise<void>;
  /** undefined while loading, null when signed out. */
  me: Me | null | undefined;
  reloadMe: () => Promise<void>;
  signIn: (tokens: Tokens) => Promise<void>;
  signOut: () => Promise<void>;
  cart: Cart | undefined;
  setCart: (cart: Cart | undefined) => void;
  reloadCart: () => Promise<void>;
  toast: (message: string, kind?: 'ok' | 'error') => void;
  /** Runs an action and reports its failure; resolves true on success. */
  attempt: (action: () => Promise<unknown>, done?: string) => Promise<boolean>;
  can: (permission: string) => boolean;
}

const Context = createContext<App | null>(null);
export const useApp = (): App => useContext(Context)!;

export function AppProvider({ children }: { children: ReactNode }) {
  const cafe = useLoad(() => api<Cafe>('/cafe'), 'cafe', 60_000);
  const [me, setMe] = useState<Me | null | undefined>(getTokens() ? undefined : null);
  const [cart, setCart] = useState<Cart>();
  const [toasts, setToasts] = useState<{ id: number; message: string; kind: string }[]>([]);

  const toast = useCallback((message: string, kind: 'ok' | 'error' = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, message, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000);
  }, []);

  const reloadMe = useCallback(async () => {
    if (!getTokens()) return setMe(null);
    try {
      setMe(await api<Me>('/me'));
    } catch {
      setMe(null);
    }
  }, []);

  const reloadCart = useCallback(async () => {
    try {
      setCart(await api<Cart>('/cart'));
    } catch {
      setCart(undefined);
    }
  }, []);

  useEffect(() => {
    void reloadMe();
    // Signing out here or in another tab, or an expired session.
    const sync = () => !getTokens() && (setMe(null), setCart(undefined));
    window.addEventListener('cafe:auth', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('cafe:auth', sync);
      window.removeEventListener('storage', sync);
    };
  }, [reloadMe]);

  useEffect(() => {
    if (me?.type === 'CUSTOMER') void reloadCart();
    else setCart(undefined);
  }, [me?.id, me?.type, reloadCart]);

  useEffect(() => {
    if (!cafe.data) return;
    document.title = `${cafe.data.name} | Order online`;
    const root = document.documentElement.style;
    // The built-in palette stays until the owner picks a colour other than the database default.
    if (cafe.data.primaryColor.toLowerCase() !== '#6f4e37') root.setProperty('--brand', cafe.data.primaryColor);
  }, [cafe.data]);

  const value = useMemo<App>(
    () => ({
      cafe: cafe.data,
      reloadCafe: cafe.reload,
      me,
      reloadMe,
      signIn: async (tokens) => {
        setTokens(tokens);
        setMe(undefined);
        await reloadMe();
      },
      signOut: async () => {
        await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
        setTokens(null);
      },
      cart,
      setCart,
      reloadCart,
      toast,
      attempt: async (action, done) => {
        try {
          await action();
          if (done) toast(done);
          return true;
        } catch (e) {
          toast((e as Error).message, 'error');
          return false;
        }
      },
      can: (permission) => !!me?.permissions.includes(permission),
    }),
    [cafe.data, cafe.reload, me, cart, reloadMe, reloadCart, toast],
  );

  return (
    <Context.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>{t.message}</div>
        ))}
      </div>
    </Context.Provider>
  );
}
