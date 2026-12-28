import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context';
import { api, apiPage, setTokens } from '../lib/api';
import { addressLine, dateTime } from '../lib/format';
import { useLoad } from '../lib/hooks';
import type { Address } from '../lib/types';
import { AddressForm } from '../components/AddressForm';
import { ErrorBox, Loading } from '../components/ui';

export default function Account() {
  const { me, reloadMe, signOut, attempt } = useApp();
  if (!me) return <Loading />;
  const customer = me.type === 'CUSTOMER';

  const form = (action: (f: Record<string, string>) => Promise<unknown>, done: string) => async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    const ok = await attempt(() => action(Object.fromEntries(new FormData(el)) as Record<string, string>), done);
    if (ok) el.querySelectorAll<HTMLInputElement>('input[type=password]').forEach((i) => (i.value = ''));
  };

  return (
    <div className="container section narrow">
      <header className="row between">
        <h1>My account</h1>
        <button className="btn ghost" onClick={signOut}>Sign out</button>
      </header>
      {!me.emailVerifiedAt && (
        <div className="alert warn">
          Your email is not confirmed yet.{' '}
          <button className="link" onClick={() => attempt(() => api('/auth/resend-verification', { method: 'POST' }), 'Email sent')}>Send the link again</button>
        </div>
      )}
      <section className="card pad">
        <h2>Profile</h2>
        <p className="muted">{me.email}</p>
        <form className="form" onSubmit={form(async (f) => {
          await api('/me', { method: 'PATCH', body: { name: f.name, phone: f.phone?.replace(/[\s-]/g, '') || null } });
          await reloadMe();
        }, 'Profile saved')}>
          <div className="two">
            <label className="field">Name<input name="name" defaultValue={me.name} required maxLength={100} /></label>
            <label className="field">Phone<input name="phone" type="tel" defaultValue={me.phone ?? ''} /></label>
          </div>
          <button className="btn">Save</button>
        </form>
      </section>
      {customer && <Addresses />}
      {customer && <MyReviews />}
      <section className="card pad">
        <h2>Password</h2>
        <form className="form" onSubmit={form((f) => api('/auth/change-password', { method: 'POST', body: f }), 'Password changed')}>
          <div className="two">
            <label className="field">Current password<input name="currentPassword" type="password" required autoComplete="current-password" /></label>
            <label className="field">New password<input name="newPassword" type="password" required minLength={10} autoComplete="new-password" /></label>
          </div>
          <button className="btn">Change password</button>
        </form>
      </section>
      <Sessions />
      {customer && (
        <details className="card pad">
          <summary>Delete my account</summary>
          <p className="muted">This removes your personal data and cannot be undone.</p>
          <form className="row wrap" onSubmit={form(async (f) => {
            await api('/me', { method: 'DELETE', body: { password: f.password } });
            setTokens(null);
          }, 'Account deleted')}>
            <input name="password" type="password" placeholder="Your password" required autoComplete="current-password" />
            <button className="btn danger">Delete account</button>
          </form>
        </details>
      )}
    </div>
  );
}

function Addresses() {
  const { attempt } = useApp();
  const list = useLoad(() => api<Address[]>('/addresses'), 'addresses');
  const [editing, setEditing] = useState<Address | 'new'>();
  const change = async (action: () => Promise<unknown>) => {
    await attempt(action);
    await list.reload();
  };
  return (
    <section className="card pad">
      <header className="row between"><h2>Addresses</h2><button className="link" onClick={() => setEditing('new')}>Add new</button></header>
      {list.error && <ErrorBox message={list.error} />}
      {list.data?.map((a) => (
        <div key={a.id} className="row between wrap list-row">
          <div>
            <b>{a.label || a.contactName}</b> {a.isDefault && <span className="badge">Default</span>}
            <small className="muted">{addressLine(a as any)}</small>
          </div>
          <div className="row">
            {!a.isDefault && <button className="link" onClick={() => change(() => api(`/addresses/${a.id}`, { method: 'PATCH', body: { isDefault: true } }))}>Make default</button>}
            <button className="link" onClick={() => setEditing(a)}>Edit</button>
            <button className="link danger" onClick={() => confirm('Delete this address?') && change(() => api(`/addresses/${a.id}`, { method: 'DELETE' }))}>Delete</button>
          </div>
        </div>
      ))}
      {editing && <AddressForm address={editing === 'new' ? undefined : editing} onClose={() => setEditing(undefined)} onSaved={() => void list.reload()} />}
    </section>
  );
}

function MyReviews() {
  const { attempt } = useApp();
  const list = useLoad(() => apiPage('/me/reviews?limit=20'), 'my-reviews');
  if (!list.data?.data.length) return null;
  return (
    <section className="card pad">
      <h2>My reviews</h2>
      {list.data.data.map((r: any) => (
        <div key={r.id} className="row between list-row">
          <div>
            <span className="stars">{'★'.repeat(r.rating)}</span> {r.comment}
            {r.reply && <small className="muted">Cafe replied: {r.reply}</small>}
            <small><Link to={`/orders/${r.orderId}`} className="link">View order</Link></small>
          </div>
          <button className="link danger" onClick={async () => {
            if (!confirm('Delete this review?')) return;
            await attempt(() => api(`/me/reviews/${r.id}`, { method: 'DELETE' }));
            await list.reload();
          }}>Delete</button>
        </div>
      ))}
    </section>
  );
}

function Sessions() {
  const { attempt } = useApp();
  const list = useLoad(() => api<any[]>('/me/sessions'), 'sessions');
  const end = async (path: string) => {
    await attempt(() => api(path, { method: 'DELETE' }), 'Signed out');
    await list.reload();
  };
  return (
    <section className="card pad">
      <header className="row between">
        <h2>Signed-in devices</h2>
        {(list.data?.length ?? 0) > 1 && <button className="link danger" onClick={() => end('/me/sessions')}>Sign out all others</button>}
      </header>
      {list.data?.map((s) => (
        <div key={s.id} className="row between list-row">
          <div>
            <span className="clamp">{s.userAgent ?? 'Unknown device'}</span>
            <small className="muted">Last used {dateTime(s.lastUsedAt)}</small>
          </div>
          {s.isCurrent ? <span className="badge">This device</span> : <button className="link" onClick={() => end(`/me/sessions/${s.id}`)}>Sign out</button>}
        </div>
      ))}
    </section>
  );
}
