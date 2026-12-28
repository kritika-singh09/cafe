import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiPage } from '../lib/api';
import { dateTime, money } from '../lib/format';
import { useLoad } from '../lib/hooks';
import type { Order } from '../lib/types';
import { Empty, ErrorBox, Loading, Pager, Status } from '../components/ui';

export default function Orders() {
  const [page, setPage] = useState(1);
  const orders = useLoad(() => apiPage<Order>(`/orders?page=${page}&limit=10`), `orders:${page}`, 20_000);
  return (
    <div className="container section narrow">
      <h1>My orders</h1>
      {orders.loading && <Loading />}
      {orders.error && <ErrorBox message={orders.error} retry={orders.reload} />}
      {orders.data && !orders.data.data.length && (
        <Empty title="No orders yet"><Link to="/menu" className="btn">Order something</Link></Empty>
      )}
      {orders.data?.data.map((o) => (
        <Link key={o.id} to={`/orders/${o.id}`} className="card pad order-row">
          <div>
            <b>{o.number}</b> <Status status={o.status} />
            <small className="muted">{dateTime(o.createdAt)} · {o.items.map((i) => `${i.quantity} × ${i.productName}`).join(', ')}</small>
          </div>
          <b>{money(o.amounts.totalPaise)}</b>
        </Link>
      ))}
      {orders.data && <Pager {...orders.data.meta} onChange={setPage} />}
    </div>
  );
}
