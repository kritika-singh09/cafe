import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context';
import { api, apiPage } from '../lib/api';
import { money } from '../lib/format';
import { useLoad } from '../lib/hooks';
import type { Cart, Product } from '../lib/types';
import { Icon, Photo } from './Art';
import { FoodMark, Modal } from './ui';

export function ProductCard({ product }: { product: Product }) {
  const [open, setOpen] = useState(false);
  const inStock = product.variants.some((v) => v.inStock);
  const from = Math.min(...product.variants.map((v) => v.pricePaise));
  return (
    <article className={inStock ? 'card product' : 'card product sold-out'}>
      <button className="product-media" onClick={() => setOpen(true)} aria-label={`View ${product.name}`}>
        <Photo src={product.imageUrl} alt={product.name} />
        {product.isFeatured && <span className="tag">Bestseller</span>}
      </button>
      <div className="product-info">
        <h3><FoodMark type={product.foodType} /> {product.name}</h3>
        <p className="muted clamp">{product.description}</p>
        <div className="row between">
          <span className="price">
            {product.variants.length > 1 && <small>from </small>}
            {money(from)}
          </span>
          {product.rating.average !== null && <span className="rating">★ {product.rating.average} <small>({product.rating.count})</small></span>}
          <button className="btn sm add" disabled={!inStock} onClick={() => setOpen(true)}>
            {inStock ? <><Icon name="plus" size={16} /> Add</> : 'Sold out'}
          </button>
        </div>
      </div>
      {open && <ProductDialog product={product} onClose={() => setOpen(false)} />}
    </article>
  );
}

export function ProductDialog({ product, onClose }: { product: Product; onClose: () => void }) {
  const { me, setCart, attempt } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [variantId, setVariantId] = useState(
    () => (product.variants.find((v) => v.isDefault && v.inStock) ?? product.variants.find((v) => v.inStock))?.id,
  );
  const [addOnIds, setAddOnIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const reviews = useLoad(() => apiPage(`/products/${product.id}/reviews?limit=3`), product.id);

  const variant = product.variants.find((v) => v.id === variantId);
  const addOns = product.addOnGroups.flatMap((g) => g.addOns).filter((a) => addOnIds.includes(a.id));
  const total = ((variant?.pricePaise ?? 0) + addOns.reduce((n, a) => n + a.pricePaise, 0)) * quantity;
  const missing = product.addOnGroups.find((g) => g.addOns.filter((a) => addOnIds.includes(a.id)).length < g.minSelect);

  const toggle = (group: Product['addOnGroups'][number], id: string) =>
    setAddOnIds((chosen) => {
      if (chosen.includes(id)) return chosen.filter((c) => c !== id);
      const inGroup = group.addOns.map((a) => a.id);
      if (group.maxSelect === 1) return [...chosen.filter((c) => !inGroup.includes(c)), id];
      return chosen.filter((c) => inGroup.includes(c)).length >= group.maxSelect ? chosen : [...chosen, id];
    });

  const add = async () => {
    if (!me) return navigate('/login', { state: { from: location.pathname + location.search } });
    setBusy(true);
    const ok = await attempt(async () => {
      setCart(await api<Cart>('/cart/items', { method: 'POST', body: { variantId, quantity, addOnIds, notes: notes.trim() || undefined } }));
    }, `${product.name} added to cart`);
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Modal title={product.name} onClose={onClose}>
      <div className="dialog-photo"><Photo src={product.imageUrl} alt={product.name} /></div>
      <p><FoodMark type={product.foodType} /> {product.description}</p>
      {product.variants.length > 1 && (
        <fieldset>
          <legend>Choose a size</legend>
          {product.variants.map((v) => (
            <label key={v.id} className="option">
              <input type="radio" name="variant" checked={v.id === variantId} disabled={!v.inStock} onChange={() => setVariantId(v.id)} />
              <span>{v.name}{!v.inStock && ' (sold out)'}</span>
              <b>{money(v.pricePaise)}</b>
            </label>
          ))}
        </fieldset>
      )}
      {product.addOnGroups.map((g) => (
        <fieldset key={g.id}>
          <legend>{g.name} <small>{g.minSelect ? `choose at least ${g.minSelect}, ` : 'optional, '}up to {g.maxSelect}</small></legend>
          {g.addOns.map((a) => (
            <label key={a.id} className="option">
              <input type="checkbox" checked={addOnIds.includes(a.id)} disabled={!a.isAvailable} onChange={() => toggle(g, a.id)} />
              <span><FoodMark type={a.foodType} /> {a.name}{!a.isAvailable && ' (unavailable)'}</span>
              <b>+{money(a.pricePaise)}</b>
            </label>
          ))}
        </fieldset>
      ))}
      <label className="field">
        Note for the kitchen
        <input value={notes} maxLength={200} onChange={(e) => setNotes(e.target.value)} placeholder="Less spicy, no onion…" />
      </label>
      {!!reviews.data?.data.length && (
        <div className="reviews">
          <h3>Reviews</h3>
          {reviews.data.data.map((r: any) => (
            <p key={r.id}>
              <span className="stars">{'★'.repeat(r.rating)}</span> <b>{r.author}</b> {r.comment}
              {r.reply && <span className="reply">Cafe: {r.reply}</span>}
            </p>
          ))}
        </div>
      )}
      {me?.type === 'STAFF' ? (
        <p className="alert">Sign in with a customer account to order.</p>
      ) : (
        <div className="row between sticky-foot">
          <div className="stepper">
            <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
            <span>{quantity}</span>
            <button type="button" onClick={() => setQuantity((q) => Math.min(50, q + 1))} aria-label="Increase quantity">+</button>
          </div>
          <button className="btn grow" disabled={busy || !variant || !!missing} onClick={add}>
            {!variant ? 'Sold out' : missing ? `Choose ${missing.name}` : `Add to cart · ${money(total)}`}
          </button>
        </div>
      )}
    </Modal>
  );
}
