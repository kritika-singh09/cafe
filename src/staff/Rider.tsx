import { useEffect, useState, type FormEvent } from 'react';
import { useApp } from '../context';
import { api } from '../lib/api';
import { addressLine, money, words } from '../lib/format';
import { Empty, ErrorBox, Loading } from '../components/ui';
import { useList } from './shared';

export default function Rider() {
  const profile = useList('/rider/profile');
  const list = useList<any[]>('/rider/deliveries?open=true', 15_000);
  const available = !!profile.data?.isAvailable;
  const sharing = !!list.data?.some((d) => d.status === 'PICKED_UP');
  const [gps, setGps] = useState('');

  // While an order is on the way, the customer can follow the rider.
  useEffect(() => {
    if (!sharing) return;
    let last = 0;
    const watch = navigator.geolocation.watchPosition(
      (p) => {
        setGps('Sharing your location with the customer.');
        if (Date.now() - last < 10_000) return;
        last = Date.now();
        void api('/rider/location', { method: 'POST', body: { latitude: p.coords.latitude, longitude: p.coords.longitude } }).catch(() => undefined);
      },
      () => setGps('Allow location access so the customer can track the delivery.'),
      { enableHighAccuracy: true },
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, [sharing]);

  return (
    <>
      <header className="row between">
        <h1>My deliveries</h1>
        <button
          className={available ? 'btn' : 'btn ghost'}
          onClick={() => profile.change(() => api('/rider/profile', { method: 'PATCH', body: { isAvailable: !available } }))}
        >
          {available ? 'On duty' : 'Off duty'}
        </button>
      </header>
      {sharing && gps && <p className="alert">{gps}</p>}
      {list.loading && <Loading />}
      {list.error && <ErrorBox message={list.error} retry={list.reload} />}
      {list.data && !list.data.length && <Empty title="No deliveries right now">{!available && 'Go on duty to receive orders.'}</Empty>}
      {list.data?.map((d) => <Delivery key={d.id} d={d} reload={list.reload} />)}
    </>
  );
}

function Delivery({ d, reload }: { d: any; reload: () => Promise<void> }) {
  const { attempt } = useApp();
  const { order } = d;
  const c = order.customer;
  const cash = order.cashToCollectPaise as number;
  const run = async (step: string, body?: unknown, done?: string) => {
    await attempt(() => api(`/rider/deliveries/${d.id}/${step}`, { method: 'POST', body }), done);
    await reload();
  };
  const deliver = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const otp = String(new FormData(e.currentTarget).get('otp'));
    void run('deliver', { otp, ...(cash ? { cashCollectedPaise: cash } : {}) }, 'Delivered');
  };
  return (
    <article className="card pad">
      <header className="row between"><h2>{order.number}</h2><span className="badge">{words(d.status)}</span></header>
      <p>{order.items.map((i: any) => `${i.quantity} × ${i.name}`).join(', ')}</p>
      {c && (
        <>
          <p><b>{c.name}</b><br />{addressLine(c.address)}{c.address.instructions && <><br /><i>{c.address.instructions}</i></>}</p>
          <div className="row wrap">
            <a className="btn sm ghost" href={`tel:${c.phone}`}>Call</a>
            <a className="btn sm ghost" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${c.latitude},${c.longitude}`}>Directions</a>
          </div>
        </>
      )}
      {cash > 0 && <p className="alert warn">Collect <b>{money(cash)}</b> in cash.</p>}
      {d.status === 'ASSIGNED' && (
        <button className="btn" disabled={order.status !== 'READY'} onClick={() => run('pickup', undefined, 'Picked up')}>
          {order.status === 'READY' ? 'Picked up' : 'Waiting for the kitchen'}
        </button>
      )}
      {d.status === 'PICKED_UP' && (
        <form className="row wrap" onSubmit={deliver}>
          <input name="otp" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} required placeholder="4 digit code" aria-label="Delivery code" />
          <button className="btn">{cash ? `Cash received, deliver` : 'Deliver'}</button>
        </form>
      )}
      <button
        className="link danger"
        onClick={() => {
          const reason = prompt(d.status === 'ASSIGNED' ? 'Why are you declining?' : 'Why did the delivery fail?')?.trim();
          if (reason) void run('fail', { reason: reason.slice(0, 300) });
        }}
      >
        {d.status === 'ASSIGNED' ? 'Decline' : 'Report failed delivery'}
      </button>
    </article>
  );
}
