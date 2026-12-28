import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context';
import { api, apiPage } from '../lib/api';
import { dateTime } from '../lib/format';
import { useLoad } from '../lib/hooks';
import { Empty, ErrorBox, Loading, Pager } from '../components/ui';

export default function Notifications() {
  const { me, attempt } = useApp();
  const [page, setPage] = useState(1);
  const list = useLoad(() => apiPage(`/notifications?page=${page}`), `notifications:${page}`, 30_000);
  const read = async (path: string) => {
    await attempt(() => api(path, { method: 'POST' }));
    await list.reload();
  };
  return (
    <div className="container section narrow">
      <header className="row between">
        <h1>Notifications</h1>
        <button className="link" onClick={() => read('/notifications/read-all')}>Mark all read</button>
      </header>
      {list.loading && <Loading />}
      {list.error && <ErrorBox message={list.error} retry={list.reload} />}
      {list.data && !list.data.data.length && <Empty title="Nothing yet" />}
      {list.data?.data.map((n: any) => (
        <div key={n.id} className={`card pad row between ${n.readAt ? '' : 'unread'}`}>
          <div>
            <b>{n.title}</b>
            <small>{n.body}</small>
            <small className="muted">{dateTime(n.createdAt)}</small>
          </div>
          <div className="row">
            {n.data?.orderId && (
              <Link to={me?.type === 'STAFF' ? '/staff' : `/orders/${n.data.orderId}`} className="link" onClick={() => !n.readAt && void read(`/notifications/${n.id}/read`)}>View</Link>
            )}
            {!n.readAt && <button className="link" onClick={() => read(`/notifications/${n.id}/read`)}>Mark read</button>}
          </div>
        </div>
      ))}
      {list.data && <Pager {...list.data.meta} onChange={setPage} />}
    </div>
  );
}
