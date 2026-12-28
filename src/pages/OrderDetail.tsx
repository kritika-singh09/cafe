import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../context';
import { api, apiPage } from '../lib/api';
import { addressLine, dateTime, money, statusLabel, words } from '../lib/format';
import { useLoad } from '../lib/hooks';
import { payOnline } from '../lib/razorpay';
import type { Order, OrderStatus, PaymentIntent } from '../lib/types';
import { ErrorBox, Loading, Modal, Status } from '../components/ui';
import { Bill } from './Bill';

const STEPS: OrderStatus[] = ['PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED'];
const CLOSED: OrderStatus[] = ['DELIVERED', 'CANCELLED', 'REJECTED', 'EXPIRED'];

export default function OrderDetail() {
  const { id } = useParams();
  const { cafe, attempt } = useApp();
  const order = useLoad(() => api<Order>(`/orders/${id}`), `order:${id}`, 10_000);
  const onWay = order.data?.status === 'OUT_FOR_DELIVERY';
  const track = useLoad(() => (onWay ? api(`/delivery/track/${id}`) : Promise.resolve(null)), `track:${id}:${onWay}`, onWay ? 10_000 : undefined);
  const delivered = order.data?.status === 'DELIVERED';
  const reviews = useLoad(() => (delivered ? apiPage('/me/reviews?limit=100') : Promise.resolve(null)), `reviewed:${id}:${delivered}`);
  const [reviewing, setReviewing] = useState<{ productId: string; productName: string }>();
  const [busy, setBusy] = useState(false);

  if (order.loading) return <Loading />;
  const o = order.data;
  if (!o) return <div className="container section"><ErrorBox message={order.error!} retry={order.reload} /></div>;

  const at = (s: OrderStatus) => o.timeline?.findLast((t) => t.status === s)?.at;
  const step = STEPS.indexOf(o.status);
  const reviewed = new Set(reviews.data?.data.filter((r: any) => r.orderId === o.id).map((r: any) => r.productId));
  const products = [...new Map(o.items.map((i) => [i.productId, i])).values()];

  const run = async (action: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    await attempt(action, done);
    await order.reload();
    setBusy(false);
  };
  const pay = () =>
    run(async () => {
      const intent = await api<PaymentIntent>(`/orders/${o.id}/payment`, { method: 'POST' });
      await payOnline(o, intent, cafe!.name, cafe!.primaryColor);
    });
  const cancel = () => {
    if (confirm('Cancel this order?')) void run(() => api(`/orders/${o.id}/cancel`, { method: 'POST', body: {} }), 'Order cancelled');
  };

  return (
    <div className="container section checkout">
      <div>
        <Link to="/orders" className="link">← All orders</Link>
        <h1>{o.number} <Status status={o.status} /></h1>
        {o.closedReason && <p className="alert">{o.closedReason}</p>}
        {o.status === 'PENDING_PAYMENT' && (
          <div className="alert warn">
            Complete the payment{o.paymentExpiresAt && ` before ${dateTime(o.paymentExpiresAt)}`} to confirm your order.{' '}
            <button className="btn sm" disabled={busy} onClick={pay}>Pay {money(o.amounts.totalPaise)}</button>
          </div>
        )}
        {!CLOSED.includes(o.status) && o.estimatedDeliveryAt && <p>Expected by <b>{dateTime(o.estimatedDeliveryAt)}</b></p>}
        {o.deliveryOtp && (
          <div className="otp card pad">
            <span>Delivery code. Share it with the rider only when you have your food.</span>
            <b>{o.deliveryOtp}</b>
          </div>
        )}
        {track.data?.rider && (
          <div className="card pad">
            <b>{track.data.rider.name} is on the way</b>
            <div className="row wrap">
              {track.data.rider.phone && <a className="btn sm" href={`tel:${track.data.rider.phone}`}>Call rider</a>}
              {track.data.rider.location && (
                <a
                  className="btn sm ghost" target="_blank" rel="noreferrer"
                  href={`https://www.google.com/maps/dir/?api=1&origin=${track.data.rider.location.latitude},${track.data.rider.location.longitude}&destination=${track.data.destination.latitude},${track.data.destination.longitude}`}
                >
                  See on map
                </a>
              )}
            </div>
          </div>
        )}
        {step >= 0 && (
          <ol className="timeline card pad">
            {STEPS.map((s, i) => (
              <li key={s} className={i <= step ? 'done' : ''}>
                <b>{statusLabel[s]}</b>
                {i <= step && at(s) && <small className="muted">{dateTime(at(s)!)}</small>}
              </li>
            ))}
          </ol>
        )}
        {o.canCancel && <button className="btn ghost" disabled={busy} onClick={cancel}>Cancel order</button>}
        {delivered && products.some((p) => !reviewed.has(p.productId)) && (
          <section className="card pad">
            <h2>How was it?</h2>
            {products.filter((p) => !reviewed.has(p.productId)).map((p) => (
              <div key={p.productId} className="row between">
                <span>{p.productName}</span>
                <button className="btn sm ghost" onClick={() => setReviewing(p)}>Write a review</button>
              </div>
            ))}
          </section>
        )}
      </div>
      <aside className="card summary">
        <h2>Items</h2>
        {o.items.map((i, n) => (
          <div key={n} className="row between small">
            <span>{i.quantity} × {i.productName}<small className="muted">{[i.variantName, ...i.addOns.map((a) => a.name)].join(' · ')}</small></span>
            <span>{money(i.lineTotalPaise)}</span>
          </div>
        ))}
        <Bill amounts={o.amounts} />
        {o.payment && <p className="muted">{o.payment.method === 'COD' ? 'Cash on delivery' : 'Paid online'} · {words(o.payment.status)}</p>}
        {o.payment?.refunds.map((r) => (
          <p key={r.id} className="muted">Refund {money(r.amountPaise)} · {words(r.status)}</p>
        ))}
        <h3>Delivering to</h3>
        <p>{o.contactName}, {o.contactPhone}<br />{addressLine(o.deliveryAddress)}</p>
        {cafe?.phone && <a href={`tel:${cafe.phone}`} className="link">Need help? Call the cafe</a>}
      </aside>
      {reviewing && (
        <ReviewForm
          product={reviewing}
          onClose={() => setReviewing(undefined)}
          onSubmit={(body) =>
            attempt(async () => {
              await api(`/orders/${o.id}/reviews`, { method: 'POST', body: { productId: reviewing.productId, ...body } });
              await reviews.reload();
              setReviewing(undefined);
            }, 'Thanks for your review')
          }
        />
      )}
    </div>
  );
}

function ReviewForm({ product, onClose, onSubmit }: { product: { productName: string }; onClose: () => void; onSubmit: (body: { rating: number; comment?: string }) => void }) {
  const [rating, setRating] = useState(5);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const comment = String(new FormData(e.currentTarget).get('comment')).trim();
    onSubmit({ rating, comment: comment || undefined });
  };
  return (
    <Modal title={`Review ${product.productName}`} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <div className="star-input" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button type="button" key={n} role="radio" aria-checked={rating === n} aria-label={`${n} stars`} className={n <= rating ? 'on' : ''} onClick={() => setRating(n)}>★</button>
          ))}
        </div>
        <label className="field">Comment (optional)<textarea name="comment" maxLength={1000} /></label>
        <button className="btn">Submit review</button>
      </form>
    </Modal>
  );
}
