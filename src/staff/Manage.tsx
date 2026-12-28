import { useState, type FormEvent } from 'react';
import { useApp } from '../context';
import { api } from '../lib/api';
import { clock, DAYS, dateTime, money, words } from '../lib/format';
import { ErrorBox, Loading } from '../components/ui';
import { FormModal, Paged, Table, useList, type Field } from './shared';

const zoneFields: Field[] = [
  { name: 'name', label: 'Name', required: true },
  { name: 'minMeters', label: 'From (metres)', type: 'number', required: true },
  { name: 'maxMeters', label: 'To (metres)', type: 'number', required: true },
  { name: 'baseFeePaise', label: 'Base fee (₹)', type: 'money', required: true },
  { name: 'perKmFeePaise', label: 'Extra fee per km (₹)', type: 'money' },
  { name: 'minOrderPaise', label: 'Minimum order (₹)', type: 'money' },
  { name: 'freeAbovePaise', label: 'Free delivery above (₹)', type: 'money', nullable: true },
  { name: 'travelMinutes', label: 'Travel minutes', type: 'number', required: true },
  { name: 'isActive', label: 'Active', type: 'checkbox' },
];

export function Delivery() {
  const zones = useList<any[]>('/admin/delivery/zones');
  const riders = useList<any[]>('/admin/delivery/riders', 30_000);
  const [zone, setZone] = useState<any>();
  return (
    <>
      <h1>Delivery</h1>
      <header className="row between"><h2>Zones</h2><button className="btn sm" onClick={() => setZone({ isActive: true })}>Add zone</button></header>
      {zones.error && <ErrorBox message={zones.error} />}
      <Table head={['Zone', 'Distance', 'Fee', 'Minimum', 'Active', '']}>
        {(zones.data ?? []).map((z) => (
          <tr key={z.id}>
            <td>{z.name}</td>
            <td>{z.minMeters / 1000}–{z.maxMeters / 1000} km</td>
            <td>{money(z.baseFeePaise)}{!!z.perKmFeePaise && ` + ${money(z.perKmFeePaise)}/km`}</td>
            <td>{money(z.minOrderPaise)}</td>
            <td>{z.isActive ? 'Yes' : 'No'}</td>
            <td className="actions">
              <button className="link" onClick={() => setZone(z)}>Edit</button>
              <button className="link danger" onClick={() => confirm(`Delete ${z.name}?`) && zones.change(() => api(`/admin/delivery/zones/${z.id}`, { method: 'DELETE' }))}>Delete</button>
            </td>
          </tr>
        ))}
      </Table>
      <h2>Riders</h2>
      <Table head={['Name', 'Phone', 'Duty', 'Open deliveries']} empty="Invite someone with the Delivery staff role from the Team page.">
        {(riders.data ?? []).map((r) => (
          <tr key={r.id}>
            <td>{r.name}</td>
            <td>{r.phone}</td>
            <td>
              <button className="chip" onClick={() => riders.change(() => api(`/admin/delivery/riders/${r.id}`, { method: 'PATCH', body: { isAvailable: !r.profile?.isAvailable } }))}>
                {r.profile?.isAvailable ? 'On duty' : 'Off duty'}
              </button>
            </td>
            <td>{r.openDeliveries}</td>
          </tr>
        ))}
      </Table>
      {zone && (
        <FormModal
          title={zone.id ? zone.name : 'New zone'}
          fields={zoneFields}
          initial={zone}
          onClose={() => setZone(undefined)}
          onSubmit={async (v) => {
            await api(zone.id ? `/admin/delivery/zones/${zone.id}` : '/admin/delivery/zones', { method: zone.id ? 'PATCH' : 'POST', body: v });
            await zones.reload();
          }}
        />
      )}
    </>
  );
}

export function Payments() {
  return (
    <>
      <h1>Payments</h1>
      <p className="muted">To refund, open the order from the Orders page.</p>
      <Paged
        path="/admin/payments?limit=20"
        head={['Order', 'Date', 'Method', 'Amount', 'Refunded', 'Status']}
        row={(p: any) => (
          <tr key={p.id}>
            <td>CF-{String(p.order.number).padStart(6, '0')}</td>
            <td>{dateTime(p.createdAt)}</td>
            <td>{p.method === 'COD' ? 'Cash' : 'Online'}</td>
            <td>{money(p.amountPaise)}</td>
            <td>{p.refundedPaise ? money(p.refundedPaise) : '—'}</td>
            <td>{words(p.status)}</td>
          </tr>
        )}
      />
    </>
  );
}

export function Team() {
  const { can, attempt } = useApp();
  const roles = useList('/admin/roles');
  const [edit, setEdit] = useState<{ staff?: any; reload: () => Promise<void> }>();
  const [role, setRole] = useState(false);
  const [version, setVersion] = useState(0);
  const roleOptions: [string, string][] = (roles.data?.roles ?? []).map((r: any) => [r.id, r.name]);
  const s = edit?.staff;
  return (
    <>
      <header className="row between wrap">
        <h1>Team</h1>
        <span className="row">
          {can('roles:manage') && <button className="btn sm ghost" onClick={() => setRole(true)}>New role</button>}
          {can('staff:manage') && <button className="btn sm" onClick={() => setEdit({ reload: async () => setVersion((v) => v + 1) })}>Invite</button>}
        </span>
      </header>
      <Paged
        key={version}
        path="/admin/staff?limit=30"
        head={['Name', 'Email', 'Role', 'Status', '']}
        row={(m: any, reload) => (
          <tr key={m.id}>
            <td>{m.name}<small className="muted">{m.phone}</small></td>
            <td>{m.email}</td>
            <td>{m.role?.name}</td>
            <td>{words(m.status)}</td>
            <td className="actions">
              {can('staff:manage') && (
                <>
                  <button className="link" onClick={() => setEdit({ staff: m, reload })}>Edit</button>
                  {!m.lastLoginAt && <button className="link" onClick={() => attempt(() => api(`/admin/staff/${m.id}/resend-invite`, { method: 'POST' }), 'Invitation sent')}>Resend invite</button>}
                </>
              )}
            </td>
          </tr>
        )}
      />
      {edit && (
        <FormModal
          title={s ? s.name : 'Invite a team member'}
          fields={[
            ...(s ? [] : [{ name: 'email', label: 'Email', type: 'email' as const, required: true }]),
            { name: 'name', label: 'Name', required: true },
            { name: 'phone', label: 'Phone', nullable: !!s },
            { name: 'roleId', label: 'Role', type: 'select', options: roleOptions },
            ...(s ? [{ name: 'status', label: 'Status', type: 'select' as const, options: [['ACTIVE', 'Active'], ['SUSPENDED', 'Suspended']] as [string, string][] }] : []),
          ]}
          initial={s ? { ...s, roleId: s.role?.id } : {}}
          onClose={() => setEdit(undefined)}
          onSubmit={async (v) => { await api(s ? `/admin/staff/${s.id}` : '/admin/staff', { method: s ? 'PATCH' : 'POST', body: v }); await edit.reload(); }}
        />
      )}
      {role && roles.data && (
        <FormModal
          title="New role"
          fields={[
            { name: 'name', label: 'Name', required: true },
            { name: 'key', label: 'Key', required: true, hint: 'Lowercase letters, digits and _' },
            ...roles.data.permissions.map((p: string) => ({ name: p, label: p, type: 'checkbox' as const })),
          ]}
          onClose={() => setRole(false)}
          onSubmit={async ({ name, key, ...flags }) => {
            await api('/admin/roles', { method: 'POST', body: { name, key, permissions: Object.keys(flags).filter((k) => flags[k]) } });
            await roles.reload();
          }}
        />
      )}
    </>
  );
}

const text = (name: string, label: string, extra: Partial<Field> = {}): Field => ({ name, label, ...extra });
const num = (name: string, label: string): Field => ({ name, label, type: 'number' });
const settingsFields: Field[] = [
  text('name', 'Cafe name', { required: true }),
  text('tagline', 'Tagline', { nullable: true }),
  text('description', 'About', { type: 'textarea', nullable: true }),
  text('logoUrl', 'Logo URL (https)', { type: 'url', nullable: true }),
  text('coverImageUrl', 'Home page photo URL (https)', { type: 'url', nullable: true }),
  text('primaryColor', 'Brand colour', { type: 'color' }),
  text('phone', 'Phone', { nullable: true }),
  text('email', 'Email', { type: 'email', nullable: true }),
  text('addressLine', 'Address', { required: true }),
  text('city', 'City', { required: true }),
  text('state', 'State', { required: true }),
  text('pincode', 'PIN code', { required: true }),
  num('latitude', 'Latitude'),
  num('longitude', 'Longitude'),
  text('gstin', 'GSTIN', { nullable: true }),
  text('fssaiLicense', 'FSSAI licence', { nullable: true }),
  text('timezone', 'Time zone'),
  { name: 'acceptingOrders', label: 'Accepting orders', type: 'checkbox' },
  text('pauseReason', 'Message while paused', { nullable: true }),
  { name: 'codEnabled', label: 'Cash on delivery', type: 'checkbox' },
  { name: 'codMaxPaise', label: 'Cash limit (₹)', type: 'money' },
  { name: 'onlinePaymentEnabled', label: 'Online payment', type: 'checkbox' },
  { name: 'packagingFeePaise', label: 'Packaging fee (₹)', type: 'money' },
  { name: 'feeTaxRateBps', label: 'Tax on fees %', type: 'percent' },
  num('maxDeliveryKm', 'Maximum delivery distance (km)'),
  num('roadFactorPercent', 'Road distance factor (%)'),
  num('basePrepMinutes', 'Preparation minutes'),
  num('paymentWindowMinutes', 'Minutes to complete payment'),
  { name: 'autoAssignDelivery', label: 'Assign riders automatically', type: 'checkbox' },
];

const minutes = (v: string) => Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5));
const timeValue = (m?: number) => (m === undefined ? '' : `${String(Math.floor((m % 1440) / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);

export function Settings() {
  const { cafe, reloadCafe, attempt } = useApp();
  const settings = useList('/admin/settings');
  const [open, setOpen] = useState<'details' | 'holiday'>();

  const saveHours = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const slots = DAYS.flatMap((_, dayOfWeek) => {
      const from = String(f.get(`from${dayOfWeek}`));
      const to = String(f.get(`to${dayOfWeek}`));
      if (!from || !to) return [];
      const openMinute = minutes(from);
      // A closing time at or before opening means past midnight.
      const closeMinute = minutes(to) <= openMinute ? minutes(to) + 1440 : minutes(to);
      return [{ dayOfWeek, openMinute, closeMinute }];
    });
    void attempt(async () => { await api('/admin/settings/hours', { method: 'PUT', body: { slots } }); await reloadCafe(); }, 'Hours saved');
  };

  if (!settings.data || !cafe) return settings.error ? <ErrorBox message={settings.error} /> : <Loading />;
  const s = settings.data;
  return (
    <>
      <h1>Settings</h1>
      <section className="card pad">
        <header className="row between wrap">
          <h2>{s.name}</h2>
          <button className="btn sm" onClick={() => setOpen('details')}>Edit details</button>
        </header>
        <p>{s.addressLine}, {s.city} {s.pincode} <small className="muted">Delivery distances are measured from {s.latitude}, {s.longitude}</small></p>
        <button
          className={s.acceptingOrders ? 'btn ghost' : 'btn'}
          onClick={async () => { await settings.change(() => api('/admin/settings', { method: 'PATCH', body: { acceptingOrders: !s.acceptingOrders } })); await reloadCafe(); }}
        >
          {s.acceptingOrders ? 'Pause ordering' : 'Resume ordering'}
        </button>
      </section>
      <section className="card pad">
        <h2>Weekly hours</h2>
        <p className="muted">Leave a day empty to stay closed. Saving keeps one opening period per day.</p>
        <form className="form" onSubmit={saveHours}>
          {DAYS.map((d, i) => {
            const slot = cafe.businessHours.find((h) => h.dayOfWeek === i);
            return (
              <div key={d} className="row">
                <b className="day">{d}</b>
                <input type="time" name={`from${i}`} defaultValue={timeValue(slot?.openMinute)} aria-label={`${d} opens`} />
                <input type="time" name={`to${i}`} defaultValue={timeValue(slot?.closeMinute)} aria-label={`${d} closes`} />
              </div>
            );
          })}
          <button className="btn">Save hours</button>
        </form>
      </section>
      <section className="card pad">
        <header className="row between"><h2>Holidays</h2><button className="link" onClick={() => setOpen('holiday')}>Add closed day</button></header>
        {cafe.upcomingSpecialDays.map((d) => (
          <div key={d.id} className="row between list-row">
            <span>{d.date.slice(0, 10)} · {d.isClosed ? 'Closed' : `${clock(d.openMinute!)} – ${clock(d.closeMinute!)}`} <small className="muted">{d.reason}</small></span>
            <button className="link danger" onClick={() => attempt(async () => { await api(`/admin/settings/special-days/${d.id}`, { method: 'DELETE' }); await reloadCafe(); })}>Remove</button>
          </div>
        ))}
      </section>
      {open === 'details' && (
        <FormModal
          title="Cafe details"
          fields={settingsFields}
          initial={s}
          onClose={() => setOpen(undefined)}
          onSubmit={async (v) => { await api('/admin/settings', { method: 'PATCH', body: v }); await Promise.all([settings.reload(), reloadCafe()]); }}
        />
      )}
      {open === 'holiday' && (
        <FormModal
          title="Closed day"
          fields={[{ name: 'date', label: 'Date (YYYY-MM-DD)', required: true }, { name: 'reason', label: 'Reason' }]}
          onClose={() => setOpen(undefined)}
          onSubmit={async (v) => { await api('/admin/settings/special-days', { method: 'PUT', body: { ...v, isClosed: true } }); await reloadCafe(); }}
        />
      )}
    </>
  );
}

export function Log() {
  const { can, attempt } = useApp();
  return (
    <>
      <h1>Activity log</h1>
      <Paged
        path="/admin/audit-logs?limit=30"
        head={['When', 'Who', 'Action', 'On']}
        row={(l: any) => (
          <tr key={l.id}><td>{dateTime(l.createdAt)}</td><td>{l.actorEmail ?? 'System'}</td><td>{l.action}</td><td>{l.entityType}</td></tr>
        )}
      />
      {can('system:manage') && (
        <>
          <h2>Failed background tasks</h2>
          <Paged
            path="/admin/system/failed-events"
            head={['When', 'Task', '']}
            empty="Nothing has failed."
            row={(e: any, reload) => (
              <tr key={e.id}>
                <td>{dateTime(e.failedAt)}</td>
                <td>{e.type}</td>
                <td><button className="link" onClick={async () => { await attempt(() => api(`/admin/system/failed-events/${e.id}/retry`, { method: 'POST' }), 'Queued'); await reload(); }}>Retry</button></td>
              </tr>
            )}
          />
        </>
      )}
    </>
  );
}
