import { useState } from 'react';
import { useApp } from '../context';
import { api } from '../lib/api';
import { addressLine, dateTime, money, statusLabel, words } from '../lib/format';
import type { Order, OrderStatus } from '../lib/types';
import { Modal, Status } from '../components/ui';
import { FormModal, Paged, useList } from './shared';

const FILTERS: [label: string, statuses: string][] = [
  ['New', 'PLACED'],
  ['Kitchen', 'ACCEPTED,PREPARING'],
  ['Ready', 'READY'],
  ['On the way', 'OUT_FOR_DELIVERY'],
  ['Delivered', 'DELIVERED'],
  ['Closed', 'CANCELLED,REJECTED,EXPIRED'],
  ['All', ''],
];
const NEXT: Partial<Record<OrderStatus, [OrderStatus, string]>> = {
  PLACED: ['ACCEPTED', 'Accept'],
  ACCEPTED: ['PREPARING', 'Start cooking'],
  PREPARING: ['READY', 'Mark ready'],
};

export default function Orders() {
  const [filter, setFilter] = useState('PLACED');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState<{ id: string; reload: () => Promise<void> }>();
  const path = `/admin/orders?limit=20${filter ? `&status=${filter}` : ''}${search.trim() ? `&search=${encodeURIComponent(search.trim())}` : ''}`;

  return (
    <>
      <h1>Orders</h1>
      <div className="row wrap between filters">
        <div className="row wrap">
          {FILTERS.map(([label, s]) => <button key={label} className={filter === s ? 'chip active' : 'chip'} onClick={() => setFilter(s)}>{label}</button>)}
        </div>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order no., name or phone" aria-label="Search orders" maxLength={50} />
      </div>
      <Paged<Order>
        path={path}
        every={10_000}
        head={['Order', 'Customer', 'Items', 'Total', 'Status', '']}
        empty="No orders in this view."
        row={(o, reload) => (
          <tr key={o.id}>
            <td><b>{o.number}</b><small className="muted">{dateTime(o.createdAt)}</small></td>
            <td>{o.contactName}<small className="muted">{o.contactPhone}</small></td>
            <td>{o.items.map((i) => `${i.quantity} × ${i.productName}`).join(', ')}{o.notes && <small className="problem">{o.notes}</small>}</td>
            <td>{money(o.amounts.totalPaise)}<small className="muted">{o.payment?.method === 'COD' ? 'Cash' : 'Online'}</small></td>
            <td><Status status={o.status} /></td>
            <td><button className="btn sm ghost" onClick={() => setOpenId({ id: o.id, reload })}>Open</button></td>
          </tr>
        )}
      />
      {openId && <OrderModal id={openId.id} onClose={() => (void openId.reload(), setOpenId(undefined))} />}
    </>
  );
}

function OrderModal({ id, onClose }: { id: string; onClose: () => void }) {
  const { can } = useApp();
  const order = useList<Order>(`/admin/orders/${id}`, 10_000);
  const riders = useList<any[]>(can('delivery:manage') ? '/admin/delivery/riders' : '/me/sessions');
  const [ask, setAsk] = useState<'reject' | 'cancel' | 'force' | 'refund'>();
  const [refundKey] = useState(() => crypto.randomUUID());
  const o = order.data;
  if (!o) return <Modal title="Order" onClose={onClose}><p>{order.error ?? 'Loading…'}</p></Modal>;

  const next = NEXT[o.status];
  const open = o.assignments?.find((a) => a.status === 'ASSIGNED' || a.status === 'PICKED_UP');
  const post = (path: string, body: unknown, done: string) => order.change(() => api(path, { method: 'POST', body }), done);
  const refundable = o.payment ? o.payment.amountPaise - o.payment.refundedPaise : 0;

  return (
    <Modal title={o.number} onClose={onClose} wide>
      <p><Status status={o.status} /> <span className="muted">{dateTime(o.createdAt)}</span></p>
      <p><b>{o.contactName}</b>, <a href={`tel:${o.contactPhone}`}>{o.contactPhone}</a><br />{addressLine(o.deliveryAddress)}</p>
      <ul>
        {o.items.map((i, n) => (
          <li key={n}>{i.quantity} × {i.productName} ({[i.variantName, ...i.addOns.map((a) => a.name)].join(', ')}){i.notes && <span className="problem"> — {i.notes}</span>}</li>
        ))}
      </ul>
      {o.notes && <p className="alert warn">{o.notes}</p>}
      <p>
        <b>{money(o.amounts.totalPaise)}</b> · {o.payment?.method === 'COD' ? 'Cash on delivery' : 'Online'} · {words(o.payment?.status ?? 'PENDING')}
        {!!o.payment?.refundedPaise && ` · ${money(o.payment.refundedPaise)} refunded`}
      </p>

      {can('orders:manage') && (
        <div className="row wrap">
          {next && <button className="btn" onClick={() => post(`/admin/orders/${id}/status`, { status: next[0] }, 'Updated')}>{next[1]}</button>}
          {o.status === 'PLACED' && <button className="btn ghost" onClick={() => setAsk('reject')}>Decline</button>}
        </div>
      )}
      {can('delivery:manage') && ['ACCEPTED', 'PREPARING', 'READY'].includes(o.status) && (
        <div className="row wrap">
          <select
            aria-label="Assign rider"
            value={open?.staff.id ?? ''}
            onChange={(e) => e.target.value && post(`/admin/delivery/orders/${id}/assign`, { staffId: e.target.value }, 'Rider assigned')}
          >
            <option value="">Choose a rider</option>
            {(Array.isArray(riders.data) ? riders.data : []).map((r) => (
              <option key={r.id} value={r.id} disabled={!r.profile?.isAvailable}>{r.name} ({r.openDeliveries} open{r.profile?.isAvailable ? '' : ', off duty'})</option>
            ))}
          </select>
          {!open && <button className="btn ghost sm" onClick={() => post(`/admin/delivery/orders/${id}/assign`, {}, 'Rider assigned')}>Auto assign</button>}
          {open && <button className="link" onClick={() => order.change(() => api(`/admin/delivery/orders/${id}/assign`, { method: 'DELETE' }), 'Rider removed')}>Unassign</button>}
        </div>
      )}
      {open && <p className="muted">Rider: {open.staff.name} ({words(open.status)})</p>}
      <div className="row wrap">
        {can('delivery:manage') && o.status === 'OUT_FOR_DELIVERY' && <button className="link" onClick={() => setAsk('force')}>Complete without code</button>}
        {can('orders:cancel') && !['DELIVERED', 'CANCELLED', 'REJECTED', 'EXPIRED'].includes(o.status) && <button className="link danger" onClick={() => setAsk('cancel')}>Cancel order</button>}
        {can('refunds:create') && refundable >= 100 && ['CAPTURED', 'PARTIALLY_REFUNDED'].includes(o.payment!.status) && <button className="link" onClick={() => setAsk('refund')}>Refund</button>}
      </div>
      <h3>History</h3>
      {o.history?.map((h, i) => (
        <small key={i} className="muted">{dateTime(h.createdAt)} · {statusLabel[h.toStatus]}{h.note && ` · ${h.note}`}</small>
      ))}

      {ask && (
        <FormModal
          title={{ reject: 'Decline order', cancel: 'Cancel order', force: 'Complete without code', refund: 'Refund' }[ask]}
          fields={[
            ...(ask === 'refund' ? [{ name: 'amountPaise', label: 'Amount (₹)', type: 'money' as const, required: true }] : []),
            { name: 'reason', label: 'Reason', required: true },
          ]}
          initial={{ amountPaise: refundable }}
          onClose={() => setAsk(undefined)}
          onSubmit={async (v) => {
            const url = ask === 'force' ? `/admin/delivery/orders/${id}/force-deliver` : `/admin/orders/${id}/${ask === 'refund' ? 'refunds' : ask}`;
            await api(url, { method: 'POST', body: v, headers: ask === 'refund' ? { 'Idempotency-Key': refundKey } : {} });
            await order.reload();
          }}
        />
      )}
    </Modal>
  );
}
