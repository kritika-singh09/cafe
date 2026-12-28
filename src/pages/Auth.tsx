import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useApp } from '../context';
import { api, type Tokens } from '../lib/api';

const Shell = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="container section auth">
    <div className="card pad">
      <h1>{title}</h1>
      {children}
    </div>
  </div>
);
const Password = ({ name = 'password', label = 'Password', isNew = true }) => (
  <label className="field">
    {label}
    <input name={name} type="password" required minLength={isNew ? 10 : 1} maxLength={128} autoComplete={isNew ? 'new-password' : 'current-password'} />
    {isNew && <small className="muted">At least 10 characters, mixing letters with digits or symbols.</small>}
  </label>
);

function useSubmit(action: (f: Record<string, string>) => Promise<void>) {
  const { attempt } = useApp();
  const [busy, setBusy] = useState(false);
  return {
    busy,
    onSubmit: async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
      setBusy(true);
      await attempt(() => action(f));
      setBusy(false);
    },
  };
}

export function Login({ register }: { register?: boolean }) {
  const { me, signIn } = useApp();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const form = useSubmit(async (f) => {
    const phone = f.phone?.replace(/[\s-]/g, '');
    await signIn(
      await api<Tokens>(register ? '/auth/register' : '/auth/login', {
        method: 'POST',
        body: register ? { name: f.name, email: f.email, password: f.password, ...(phone ? { phone } : {}) } : { email: f.email, password: f.password },
      }),
    );
  });
  if (me) return <Navigate to={me.type === 'STAFF' ? '/staff' : (from ?? '/')} replace />;

  return (
    <Shell title={register ? 'Create your account' : 'Welcome back'}>
      <p className="alert">Demo site: any email and password will sign you in. Nothing is sent anywhere.</p>
      <form className="form" {...{ onSubmit: form.onSubmit }}>
        {register && <label className="field">Name<input name="name" required maxLength={100} autoComplete="name" /></label>}
        <label className="field">Email<input name="email" type="email" required autoComplete="email" /></label>
        {register && <label className="field">Phone (optional)<input name="phone" type="tel" autoComplete="tel" /></label>}
        <Password isNew={!!register} />
        <button className="btn block" disabled={form.busy}>{register ? 'Sign up' : 'Sign in'}</button>
      </form>
      <p className="row between">
        {register ? (
          <Link to="/login" state={{ from }} className="link">Already have an account?</Link>
        ) : (
          <>
            <Link to="/register" state={{ from }} className="link">Create an account</Link>
            <Link to="/forgot-password" className="link">Forgot password?</Link>
          </>
        )}
      </p>
    </Shell>
  );
}

export function Forgot() {
  const [sent, setSent] = useState(false);
  const form = useSubmit(async (f) => {
    await api('/auth/forgot-password', { method: 'POST', body: { email: f.email } });
    setSent(true);
  });
  return (
    <Shell title="Reset your password">
      {sent ? (
        <p>If an account exists for that email, a reset link is on its way. It works for 30 minutes.</p>
      ) : (
        <form className="form" onSubmit={form.onSubmit}>
          <label className="field">Email<input name="email" type="email" required autoComplete="email" /></label>
          <button className="btn block" disabled={form.busy}>Send reset link</button>
        </form>
      )}
      <Link to="/login" className="link">Back to sign in</Link>
    </Shell>
  );
}

/** Emailed links carry the token in the URL fragment. */
const useToken = () => new URLSearchParams(useLocation().hash.slice(1)).get('token') ?? '';

export function SetPassword({ invite }: { invite?: boolean }) {
  const token = useToken();
  const [done, setDone] = useState(false);
  const form = useSubmit(async (f) => {
    await api('/auth/reset-password', { method: 'POST', body: { token, password: f.password } });
    setDone(true);
  });
  return (
    <Shell title={invite ? 'Join the team' : 'Choose a new password'}>
      {done ? (
        <p>Your password is set. <Link to="/login" className="link">Sign in</Link></p>
      ) : !token ? (
        <p>This link is incomplete. Open it again from your email.</p>
      ) : (
        <form className="form" onSubmit={form.onSubmit}>
          <Password />
          <button className="btn block" disabled={form.busy}>Save password</button>
        </form>
      )}
    </Shell>
  );
}

export function VerifyEmail() {
  const token = useToken();
  const { reloadMe } = useApp();
  const [result, setResult] = useState('Confirming your email…');
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return; // the token works once
    sent.current = true;
    api('/auth/verify-email', { method: 'POST', body: { token } }).then(
      () => (setResult('Your email is confirmed.'), void reloadMe()),
      (e: Error) => setResult(e.message),
    );
  }, [token, reloadMe]);
  return (
    <Shell title="Email confirmation">
      <p>{result}</p>
      <Link to="/" className="link">Go to the home page</Link>
    </Shell>
  );
}
