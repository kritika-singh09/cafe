import { useApp } from '../context';
import { api } from '../lib/api';
import { couponTitle, dateTime, money } from '../lib/format';
import { useLoad } from '../lib/hooks';
import type { Coupon } from '../lib/types';
import { Empty, ErrorBox, Loading } from '../components/ui';

export default function Offers() {
  const { toast } = useApp();
  const coupons = useLoad(() => api<Coupon[]>('/coupons'), 'coupons');
  return (
    <div className="container section">
      <h1>Offers</h1>
      {coupons.loading && <Loading />}
      {coupons.error && <ErrorBox message={coupons.error} retry={coupons.reload} />}
      {coupons.data && !coupons.data.length && <Empty title="No offers right now">Check back soon.</Empty>}
      <div className="grid wide-grid">
        {coupons.data?.map((c) => (
          <div key={c.code} className="offer fresh">
            <h2>{couponTitle(c)}</h2>
            <p>{c.description}</p>
            <ul className="muted">
              {!!c.minOrderPaise && <li>Minimum order {money(c.minOrderPaise)}</li>}
              {c.maxDiscountPaise !== null && <li>Up to {money(c.maxDiscountPaise)}</li>}
              {c.firstOrderOnly && <li>First order only</li>}
              <li>Ends {dateTime(c.endsAt)}</li>
            </ul>
            <button className="btn" onClick={() => navigator.clipboard.writeText(c.code).then(() => toast('Code copied'), () => toast(`Your code is ${c.code}`))}>
              Copy {c.code}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
