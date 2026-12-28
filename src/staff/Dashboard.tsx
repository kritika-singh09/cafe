import { useState } from 'react';
import { useApp } from '../context';
import { download } from '../lib/api';
import { money, statusLabel } from '../lib/format';
import type { OrderStatus } from '../lib/types';
import { ErrorBox, Loading } from '../components/ui';
import { Table, useList } from './shared';

const day = (ago: number) => new Date(Date.now() - ago * 86_400_000).toLocaleDateString('en-CA');

export default function Dashboard() {
  const { can, attempt } = useApp();
  const [from, setFrom] = useState(day(29));
  const [to, setTo] = useState(day(0));
  const range = `from=${from}&to=${to}`;
  const summary = useList(`/admin/analytics/summary?${range}`);
  const sales = useList<any[]>(`/admin/analytics/sales?${range}`);
  const products = useList<any[]>(`/admin/analytics/products?${range}&limit=10`);
  const s = summary.data;
  const max = Math.max(1, ...(sales.data ?? []).map((d) => d.totalPaise));
  const exportCsv = (name: string) => attempt(() => download(`/admin/reports/${name}.csv?${range}`, `${name}-${from}-${to}.csv`));

  return (
    <>
      <h1>Dashboard</h1>
      <div className="row wrap filters">
        <label>From <input type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} /></label>
        <label>To <input type="date" value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} /></label>
        {can('reports:export') && (
          <>
            <button className="btn sm ghost" onClick={() => exportCsv('orders')}>Orders CSV</button>
            <button className="btn sm ghost" onClick={() => exportCsv('tax')}>Tax CSV</button>
          </>
        )}
      </div>
      {summary.error && <ErrorBox message={summary.error} retry={summary.reload} />}
      {summary.loading && <Loading />}
      {s && (
        <div className="stats">
          {[
            ['Net sales', money(s.netSalesPaise)],
            ['Delivered orders', s.deliveredOrders],
            ['Average order', money(s.averageOrderPaise)],
            ['New customers', s.newCustomers],
            ['Discounts given', money(s.discountsPaise)],
            ['Refunded', money(s.refundedPaise)],
            ['Tax collected', money(s.taxPaise)],
            ['Minutes to deliver', s.averageMinutesToDeliver ?? '—'],
          ].map(([label, value]) => (
            <div key={label} className="card pad"><small className="muted">{label}</small><b>{value}</b></div>
          ))}
        </div>
      )}
      <section className="card pad">
        <h2>Sales by day</h2>
        {!sales.data?.length ? <p className="muted">No delivered orders in this period.</p> : (
          <div className="bars">
            {sales.data.map((d) => (
              <div key={d.bucket} title={`${d.bucket}: ${money(d.totalPaise)}, ${d.orders} orders`} style={{ height: `${(d.totalPaise / max) * 100}%` }} />
            ))}
          </div>
        )}
      </section>
      {s && !!Object.keys(s.ordersByStatus).length && (
        <p className="row wrap">
          {Object.entries(s.ordersByStatus).map(([k, v]) => <span key={k} className="chip">{statusLabel[k as OrderStatus]}: {String(v)}</span>)}
        </p>
      )}
      <h2>Best sellers</h2>
      <Table head={['Dish', 'Sold', 'Sales']}>
        {(products.data ?? []).map((p) => (
          <tr key={p.productId}><td>{p.name}</td><td>{p.quantity}</td><td>{money(p.salesPaise)}</td></tr>
        ))}
      </Table>
    </>
  );
}
