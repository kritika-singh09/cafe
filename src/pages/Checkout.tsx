import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useApp } from '../context';
import { api, ApiError } from '../lib/api';
import { addressLine, money } from '../lib/format';
import { useLoad } from '../lib/hooks';
import { payOnline } from '../lib/razorpay';
import type { Address, Order, PaymentIntent, Quote } from '../lib/types';
import { AddressForm } from '../components/AddressForm';
import { ErrorBox, Loading } from '../components/ui';
import { Bill } from './Bill';

export default function Checkout() {
  const { cart, cafe, attempt, toast, reloadCart, reloadCafe } = useApp();
  const navigate = useNavigate();
  const addresses = useLoad(() => api<Address[]>('/addresses'), 'addresses');
  const [addressId, setAddressId] = useState('');
  const [method, setMethod] = useState<'COD' | 'RAZORPAY'>();
  const [code, setCode] = useState('');
  const [coupon, setCoupon] = useState('');
  const [notes, setNotes] = useState('');
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const placed = useRef(false);
  /** One key per distinct request: a retry after a lost response must not order twice. */
  const attemptKey = useRef<{ request: string; key: string }>({ request: '', key: '' });

  useEffect(() => void reloadCart(), [reloadCart]);
  useEffect(() => {
    const first = addresses.data?.find((a) => a.isDeliverable);
    if (!addressId && first) setAddressId(first.id);
  }, [addresses.data, addressId]);

  const payment = method ?? (cafe?.onlinePaymentEnabled ? 'RAZORPAY' : 'COD');
  const request = { addressId, paymentMethod: payment, ...(coupon ? { couponCode: coupon } : {}) };
  const quote = useLoad(
    () => (addressId ? api<Quote>('/checkout/quote', { method: 'POST', body: request }) : Promise.resolve(null)),
    JSON.stringify([request, cart?.subtotalPaise, cart?.itemCount]),
  );

  if (!cart || !cafe || addresses.loading) return <Loading />;
  if (!cart.items.length && !placed.current) return <Navigate to="/cart" replace />;

  const place = async () => {
    if (!quote.data) return;
    const body = { ...request, notes: notes.trim() || undefined, expectedTotalPaise: quote.data.totalPaise };
    const serialised = JSON.stringify(body);
    if (attemptKey.current.request !== serialised) attemptKey.current = { request: serialised, key: crypto.randomUUID() };
    setBusy(true);
    try {
      const result = await api<{ order: Order; payment: PaymentIntent | null }>('/orders', {
        method: 'POST', body, headers: { 'Idempotency-Key': attemptKey.current.key },
      });
      placed.current = true;
      void reloadCart();
      if (result.payment) {
        await attempt(async () => {
          if (!(await payOnline(result.order, result.payment!, cafe.name, cafe.primaryColor))) {
            toast('Payment not completed. You can pay from the order page.', 'error');
          }
        });
      }
      navigate(`/orders/${result.order.id}`, { replace: true });
    } catch (e) {
      toast((e as Error).message, 'error');
      if (e instanceof ApiError && e.status !== 0) {
        attemptKey.current = { request: '', key: '' };
        await Promise.all([quote.reload(), reloadCart(), reloadCafe()]);
      }
      setBusy(false);
    }
  };

  const codBlocked = !!quote.data && payment === 'COD' && quote.data.totalPaise > cafe.codMaxPaise;

  return (
    <div className="container section checkout">
      <div>
        <h1>Checkout</h1>
        <section className="card pad">
          <header className="row between"><h2>Delivery address</h2><button className="link" onClick={() => setAdding(true)}>Add new</button></header>
          {addresses.error && <ErrorBox message={addresses.error} retry={addresses.reload} />}
          {!addresses.data?.length && <p className="muted">Add an address to see delivery charges.</p>}
          {addresses.data?.map((a) => (
            <label key={a.id} className="option tall">
              <input type="radio" name="address" checked={a.id === addressId} disabled={!a.isDeliverable} onChange={() => setAddressId(a.id)} />
              <span>
                <b>{a.label || a.contactName}</b>
                <small className="muted">{addressLine(a as any)}</small>
                {!a.isDeliverable && <small className="problem">Outside our delivery area</small>}
              </span>
            </label>
          ))}
        </section>
        <section className="card pad">
          <h2>Payment</h2>
          {cafe.onlinePaymentEnabled && (
            <label className="option"><input type="radio" name="pay" checked={payment === 'RAZORPAY'} onChange={() => setMethod('RAZORPAY')} /><span>Pay online (UPI, card, netbanking)</span></label>
          )}
          {cafe.codEnabled && (
            <label className="option"><input type="radio" name="pay" checked={payment === 'COD'} onChange={() => setMethod('COD')} /><span>Cash on delivery (up to {money(cafe.codMaxPaise)})</span></label>
          )}
          {!cafe.codEnabled && !cafe.onlinePaymentEnabled && <p className="problem">No payment method is available right now.</p>}
        </section>
        <section className="card pad">
          <label className="field">Note for the cafe<textarea value={notes} maxLength={300} onChange={(e) => setNotes(e.target.value)} /></label>
        </section>
      </div>
      <aside className="card summary">
        <h2>Your order</h2>
        {cart.items.map((i) => (
          <div key={i.itemId} className="row between small"><span>{i.quantity} × {i.productName}</span><span>{money(i.lineTotalPaise)}</span></div>
        ))}
        <form className="row coupon" onSubmit={(e) => { e.preventDefault(); setCoupon(code.trim().toUpperCase()); }}>
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Coupon code" aria-label="Coupon code" maxLength={30} />
          <button className="btn ghost sm">Apply</button>
        </form>
        {coupon && <button className="chip active" onClick={() => { setCoupon(''); setCode(''); }}>{coupon} ✕</button>}
        {addressId && quote.loading && <Loading />}
        {quote.error && <ErrorBox message={quote.error} retry={quote.reload} />}
        {quote.data && !quote.loading && !quote.error && (
          <>
            <Bill amounts={quote.data} />
            <p className="muted">Arrives in about {quote.data.etaMinutes} minutes.</p>
          </>
        )}
        {codBlocked && <p className="problem">This total is above the cash on delivery limit.</p>}
        <button className="btn block" disabled={busy || !quote.data || quote.loading || !!quote.error || codBlocked || !cafe.canOrderNow} onClick={place}>
          {busy ? 'Placing order…' : !cafe.canOrderNow ? 'Ordering is closed' : quote.data ? `Place order · ${money(quote.data.totalPaise)}` : 'Select an address'}
        </button>
        <Link to="/cart" className="link">Back to cart</Link>
      </aside>
      {adding && (
        <AddressForm onClose={() => setAdding(false)} onSaved={async (a) => { await addresses.reload(); setAddressId(a.id); }} />
      )}
    </div>
  );
}
