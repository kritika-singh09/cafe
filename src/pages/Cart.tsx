import { Link } from 'react-router-dom';
import { useApp } from '../context';
import { api } from '../lib/api';
import { money, words } from '../lib/format';
import type { Cart as CartData } from '../lib/types';
import { useEffect, useState } from 'react';
import { Photo } from '../components/Art';
import { Empty, Loading } from '../components/ui';

export default function Cart() {
  const { cart, setCart, reloadCart, attempt } = useApp();
  const [busy, setBusy] = useState(false);
  useEffect(() => void reloadCart(), [reloadCart]);

  const change = async (id: string, quantity: number) => {
    setBusy(true);
    await attempt(async () => setCart(await api<CartData>(`/cart/items/${id}`, { method: 'PATCH', body: { quantity } })));
    setBusy(false);
  };

  if (!cart) return <Loading />;
  if (!cart.items.length)
    return (
      <Empty title="Your cart is empty">
        <Link to="/menu" className="btn">Browse the menu</Link>
      </Empty>
    );

  return (
    <div className="container section checkout">
      <div>
        <h1>Your cart</h1>
        {cart.items.map((i) => (
          <div key={i.itemId} className="card line">
            <Photo src={i.imageUrl} alt={i.productName} />
            <div className="grow">
              <b>{i.productName}</b>
              <small className="muted">{[i.variantName, ...i.addOns.map((a) => a.name)].join(' · ')}</small>
              {i.notes && <small className="muted">“{i.notes}”</small>}
              {i.issues.map((x) => <small key={x} className="problem">{words(x)}</small>)}
            </div>
            <div className="stepper">
              <button disabled={busy} onClick={() => change(i.itemId, i.quantity - 1)} aria-label={`Decrease ${i.productName}`}>−</button>
              <span>{i.quantity}</span>
              <button disabled={busy || i.quantity >= 50} onClick={() => change(i.itemId, i.quantity + 1)} aria-label={`Increase ${i.productName}`}>+</button>
            </div>
            <b className="amount">{money(i.lineTotalPaise)}</b>
          </div>
        ))}
        <button
          className="link"
          onClick={() => attempt(async () => { await api('/cart', { method: 'DELETE' }); await reloadCart(); })}
        >
          Empty cart
        </button>
      </div>
      <aside className="card summary">
        <h2>Summary</h2>
        <div className="row between"><span>Items ({cart.itemCount})</span><b>{money(cart.subtotalPaise)}</b></div>
        <p className="muted">Delivery, packaging and tax are calculated at checkout.</p>
        {cart.isOrderable ? (
          <Link to="/checkout" className="btn block">Checkout</Link>
        ) : (
          <p className="alert error">Remove or adjust the marked items to continue.</p>
        )}
        <Link to="/menu" className="link">Add more items</Link>
      </aside>
    </div>
  );
}
