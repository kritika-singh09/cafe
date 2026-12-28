import { useState } from 'react';
import { useApp } from '../context';
import { api } from '../lib/api';
import { couponTitle, dateTime, money, toPaise, words } from '../lib/format';
import { FormModal, Paged, type Field } from './shared';

export function Inventory() {
  const { can } = useApp();
  const [low, setLow] = useState(false);
  const [edit, setEdit] = useState<{ item: any; kind: 'adjust' | 'track'; reload: () => Promise<void> }>();
  const [version, setVersion] = useState(0);
  return (
    <>
      <h1>Stock</h1>
      <div className="row wrap between filters">
        <label className="option"><input type="checkbox" checked={low} onChange={(e) => setLow(e.target.checked)} /><span>Low stock only</span></label>
        {can('inventory:write') && can('menu:write') && <TrackNew onDone={() => setVersion((v) => v + 1)} />}
      </div>
      <Paged
        key={version}
        path={`/admin/inventory?limit=30${low ? '&low=true' : ''}`}
        head={['Item', 'In stock', 'Alert at', '']}
        empty="No items have stock tracking turned on."
        row={(v: any, reload) => (
          <tr key={v.id}>
            <td>{v.product.name} <small className="muted">{v.name}</small></td>
            <td className={v.stockQty <= v.lowStockThreshold ? 'problem' : ''}>{v.stockQty}</td>
            <td>{v.lowStockThreshold}</td>
            <td className="actions">
              {can('inventory:write') && (
                <>
                  <button className="link" onClick={() => setEdit({ item: v, kind: 'adjust', reload })}>Adjust</button>
                  <button className="link" onClick={() => setEdit({ item: v, kind: 'track', reload })}>Recount</button>
                  <button className="link danger" onClick={async () => {
                    if (!confirm('Stop tracking stock for this item?')) return;
                    await api(`/admin/inventory/${v.id}/tracking`, { method: 'PUT', body: { tracked: false } });
                    await reload();
                  }}>Stop tracking</button>
                </>
              )}
            </td>
          </tr>
        )}
      />
      {edit && (
        <FormModal
          title={`${edit.item.product.name} · ${edit.item.name}`}
          fields={edit.kind === 'adjust'
            ? [
                { name: 'delta', label: 'Change (+ add, − remove)', type: 'number', required: true },
                { name: 'reason', label: 'Reason', type: 'select', options: [['RESTOCK', 'Restock'], ['ADJUSTMENT', 'Correction'], ['WASTAGE', 'Wastage']] },
                { name: 'note', label: 'Note' },
              ]
            : [
                { name: 'stockQty', label: 'Counted quantity', type: 'number', required: true },
                { name: 'lowStockThreshold', label: 'Alert at', type: 'number' },
              ]}
          initial={edit.kind === 'track' ? edit.item : {}}
          onClose={() => setEdit(undefined)}
          onSubmit={async (v) => {
            await (edit.kind === 'adjust'
              ? api(`/admin/inventory/${edit.item.id}/adjustments`, { method: 'POST', body: v })
              : api(`/admin/inventory/${edit.item.id}/tracking`, { method: 'PUT', body: { tracked: true, ...v } }));
            await edit.reload();
          }}
        />
      )}
    </>
  );
}

function TrackNew({ onDone }: { onDone: () => void }) {
  const { attempt } = useApp();
  const [options, setOptions] = useState<[string, string][]>();
  const open = () =>
    attempt(async () => {
      const products = await api<any[]>('/admin/products?limit=100');
      setOptions(products.flatMap((p) => p.variants.filter((v: any) => v.stockQty === null).map((v: any) => [v.id, `${p.name} · ${v.name}`] as [string, string])));
    });
  return (
    <>
      <button className="btn sm" onClick={open}>Track an item</button>
      {options && (
        <FormModal
          title="Track stock"
          fields={[
            { name: 'variantId', label: 'Item', type: 'select', options, required: true },
            { name: 'stockQty', label: 'Quantity now', type: 'number', required: true },
            { name: 'lowStockThreshold', label: 'Alert at', type: 'number' },
          ]}
          onClose={() => setOptions(undefined)}
          onSubmit={async ({ variantId, ...v }) => {
            await api(`/admin/inventory/${variantId}/tracking`, { method: 'PUT', body: { tracked: true, ...v } });
            onDone();
          }}
        />
      )}
    </>
  );
}

const couponFields = (isNew: boolean): Field[] => [
  ...(isNew
    ? [
        { name: 'code', label: 'Code', required: true },
        { name: 'type', label: 'Type', type: 'select' as const, options: [['PERCENT', 'Percent off'], ['FLAT', 'Amount off'], ['FREE_DELIVERY', 'Free delivery']] as [string, string][] },
      ]
    : []),
  { name: 'amount', label: 'Value (percent or ₹)', type: 'number', hint: 'Leave empty for free delivery.' },
  { name: 'description', label: 'Description', nullable: true },
  { name: 'minOrderPaise', label: 'Minimum order (₹)', type: 'money' },
  { name: 'maxDiscountPaise', label: 'Maximum discount (₹)', type: 'money', nullable: true },
  { name: 'startsAt', label: 'Starts', type: 'datetime', required: true },
  { name: 'endsAt', label: 'Ends', type: 'datetime', required: true },
  { name: 'totalLimit', label: 'Total uses allowed', type: 'number', nullable: true },
  { name: 'perUserLimit', label: 'Uses per customer', type: 'number' },
  { name: 'firstOrderOnly', label: 'First order only', type: 'checkbox' },
  { name: 'isPublic', label: 'Show on the offers page', type: 'checkbox' },
  { name: 'isActive', label: 'Active', type: 'checkbox' },
];

export function Coupons() {
  const { attempt } = useApp();
  const [edit, setEdit] = useState<{ coupon?: any; reload: () => Promise<void> }>();
  const [version, setVersion] = useState(0);
  const c = edit?.coupon;
  return (
    <>
      <header className="row between">
        <h1>Coupons</h1>
        <button className="btn sm" onClick={() => setEdit({ reload: async () => setVersion((v) => v + 1) })}>New coupon</button>
      </header>
      <Paged
        key={version}
        path="/admin/coupons?limit=20"
        head={['Code', 'Offer', 'Ends', 'Used', 'Active', '']}
        row={(x: any, reload) => (
          <tr key={x.id}>
            <td><b>{x.code}</b></td>
            <td>{couponTitle(x)}</td>
            <td>{dateTime(x.endsAt)}</td>
            <td>{x.timesUsed}{x.totalLimit ? ` / ${x.totalLimit}` : ''}</td>
            <td>{x.isActive ? 'Yes' : 'No'}</td>
            <td className="actions">
              <button className="link" onClick={() => setEdit({ coupon: x, reload })}>Edit</button>
              {!x.timesUsed && <button className="link danger" onClick={async () => {
                if (!confirm(`Delete ${x.code}?`)) return;
                await attempt(() => api(`/admin/coupons/${x.id}`, { method: 'DELETE' }), 'Deleted');
                await reload();
              }}>Delete</button>}
            </td>
          </tr>
        )}
      />
      {edit && (
        <FormModal
          title={c ? c.code : 'New coupon'}
          fields={couponFields(!c)}
          // Percent is stored in basis points and flat amounts in paise, so both show as value / 100.
          initial={c ? { ...c, amount: c.value / 100 } : { isActive: true, isPublic: true, perUserLimit: 1, startsAt: new Date().toISOString(), endsAt: new Date(Date.now() + 30 * 86_400_000).toISOString() }}
          onClose={() => setEdit(undefined)}
          onSubmit={async ({ amount, ...v }) => {
            const body = { ...v, value: (c?.type ?? v.type) === 'FREE_DELIVERY' ? 0 : toPaise(amount ?? 0) };
            await api(c ? `/admin/coupons/${c.id}` : '/admin/coupons', { method: c ? 'PATCH' : 'POST', body });
            await edit.reload();
          }}
        />
      )}
    </>
  );
}

export function Reviews() {
  const { attempt } = useApp();
  const [reply, setReply] = useState<{ review: any; reload: () => Promise<void> }>();
  return (
    <>
      <h1>Reviews</h1>
      <Paged
        path="/admin/reviews?limit=20"
        head={['Dish', 'Rating', 'Comment', 'Customer', '']}
        row={(r: any, reload) => (
          <tr key={r.id}>
            <td>{r.product.name}</td>
            <td className="stars">{'★'.repeat(r.rating)}</td>
            <td>{r.comment}{r.reply && <small className="muted">Reply: {r.reply}</small>}{r.status === 'HIDDEN' && <span className="badge">Hidden</span>}</td>
            <td>{r.user.name}</td>
            <td className="actions">
              <button className="link" onClick={() => setReply({ review: r, reload })}>Reply</button>
              <button className="link" onClick={async () => {
                await attempt(() => api(`/admin/reviews/${r.id}`, { method: 'PATCH', body: { status: r.status === 'HIDDEN' ? 'PUBLISHED' : 'HIDDEN' } }));
                await reload();
              }}>{r.status === 'HIDDEN' ? 'Publish' : 'Hide'}</button>
            </td>
          </tr>
        )}
      />
      {reply && (
        <FormModal
          title="Reply to review"
          fields={[{ name: 'reply', label: 'Reply', type: 'textarea', nullable: true }]}
          initial={reply.review}
          onClose={() => setReply(undefined)}
          onSubmit={async (v) => { await api(`/admin/reviews/${reply.review.id}`, { method: 'PATCH', body: v }); await reply.reload(); }}
        />
      )}
    </>
  );
}

export function Customers() {
  const { can, attempt } = useApp();
  const [search, setSearch] = useState('');
  return (
    <>
      <h1>Customers</h1>
      <input className="filters" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, email or phone" aria-label="Search customers" />
      <Paged
        path={`/admin/customers?limit=20${search.trim() ? `&search=${encodeURIComponent(search.trim())}` : ''}`}
        head={['Name', 'Contact', 'Joined', 'Status', '']}
        row={(c: any, reload) => (
          <tr key={c.id}>
            <td>{c.name}</td>
            <td>{c.email}<small className="muted">{c.phone}</small></td>
            <td>{dateTime(c.createdAt)}</td>
            <td>{words(c.status)}</td>
            <td className="actions">
              <button className="link" onClick={() => attempt(async () => {
                const { stats } = await api(`/admin/customers/${c.id}`);
                alert(`${c.name}\nDelivered orders: ${stats.deliveredOrders}\nTotal spent: ${money(stats.totalSpentPaise)}`);
              })}>Stats</button>
              {can('customers:manage') && c.status !== 'DELETED' && (
                <button className="link danger" onClick={async () => {
                  const status = c.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
                  const reason = prompt(`Reason to ${status === 'ACTIVE' ? 'reactivate' : 'suspend'} ${c.name}:`)?.trim();
                  if (!reason) return;
                  await attempt(() => api(`/admin/customers/${c.id}/status`, { method: 'PATCH', body: { status, reason } }), 'Updated');
                  await reload();
                }}>{c.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}</button>
              )}
            </td>
          </tr>
        )}
      />
    </>
  );
}
