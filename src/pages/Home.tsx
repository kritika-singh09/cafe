import { Link } from 'react-router-dom';
import { useApp } from '../context';
import { api } from '../lib/api';
import { couponTitle, money } from '../lib/format';
import { useLoad } from '../lib/hooks';
import type { Category, Coupon } from '../lib/types';
import { Bowl, Icon, Photo, tint } from '../components/Art';
import { ProductCard } from '../components/ProductCard';
import { Empty, ErrorBox, Loading } from '../components/ui';

export default function Home() {
  const { cafe } = useApp();
  const menu = useLoad(() => api<Category[]>('/menu'), 'menu');
  const coupons = useLoad(() => api<Coupon[]>('/coupons'), 'coupons');

  const categories = (menu.data ?? []).filter((c) => c.products.length);
  const products = categories.flatMap((c) => c.products);
  const featured = products.filter((p) => p.isFeatured);
  const popular = (featured.length ? featured : [...products].sort((a, b) => b.rating.count - a.rating.count)).slice(0, 8);
  const spotlight = popular.find((p) => p.imageUrl === cafe?.coverImageUrl) ?? popular[0];
  const offer = coupons.data?.[0];

  return (
    <>
      <section className="container hero">
        <div className="hero-text">
          <span className="pill">Fast · Fresh · Reliable</span>
          <h1>Delicious food, <em>delivered fast</em> to your door</h1>
          <p>{cafe?.tagline ?? 'Craving something tasty? We cook your order fresh and bring it to you hot.'}</p>
          <div className="row wrap">
            <Link to="/menu" className="btn lg">Order now <Icon name="arrow" size={18} /></Link>
            <a href="#popular" className="btn lg ghost">See popular dishes</a>
          </div>
          {cafe && (
            <p className="open-note">
              <span className={cafe.canOrderNow ? 'dot on' : 'dot'} />
              {cafe.canOrderNow ? 'Open and taking orders' : 'Not taking orders right now'}
            </p>
          )}
        </div>
        <div className="hero-art">
          <div className="blob" />
          {cafe?.coverImageUrl ? <img src={cafe.coverImageUrl} alt="" /> : <Bowl />}
          {spotlight && (
            <Link to={`/menu?search=${encodeURIComponent(spotlight.name)}`} className="float spot">
              <b>{spotlight.name}</b>
              <span className="price">{money(Math.min(...spotlight.variants.map((v) => v.pricePaise)))}</span>
            </Link>
          )}
          {offer && (
            <Link to="/offers" className="float deal">
              <b>{couponTitle(offer)}</b>
              <span>Use code {offer.code}</span>
            </Link>
          )}
        </div>
      </section>

      <section className="container features">
        {[
          ['bike', 'Our own riders', 'Track your order to the door'],
          ['leaf', 'Made to order', 'Cooked when you order it'],
          ['shield', 'Secure payment', cafe?.onlinePaymentEnabled ? 'UPI, cards or cash' : 'Pay cash on delivery'],
          ['clock', 'Live updates', 'Know when it is on the way'],
        ].map(([icon, title, text]) => (
          <div key={title} className="feature">
            <span><Icon name={icon!} size={24} /></span>
            <div><b>{title}</b><small>{text}</small></div>
          </div>
        ))}
      </section>

      {menu.loading && <Loading />}
      {menu.error && <div className="container"><ErrorBox message={menu.error} retry={menu.reload} /></div>}
      {menu.data && !products.length && <Empty title="The menu is being prepared">Please check back soon.</Empty>}

      {!!categories.length && (
        <section className="container section">
          <header className="row between">
            <h2>Explore the menu</h2>
            <Link to="/menu" className="link">View all <Icon name="arrow" size={16} /></Link>
          </header>
          <div className="category-strip">
            {categories.map((c) => (
              <Link key={c.id} to={`/menu?category=${c.id}`} className="category" style={{ background: tint(c.name) }}>
                <Photo src={c.imageUrl ?? c.products[0]?.imageUrl} alt={c.name} />
                <b>{c.name}</b>
                <small>{c.products.length} {c.products.length === 1 ? 'dish' : 'dishes'}</small>
              </Link>
            ))}
          </div>
        </section>
      )}

      {!!popular.length && (
        <section className="container section" id="popular">
          <header>
            <span className="eyebrow">Tasty food you’ll love</span>
            <h2>Popular dishes</h2>
          </header>
          <div className="grid">{popular.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}

      <section className="container section story">
        <div className="story-photos">
          <img src="/images/cafe.jpg" alt="Seating area of the café" loading="lazy" />
          <img src="/images/dining.jpg" alt="Dining hall in the evening" loading="lazy" />
        </div>
        <div>
          <span className="eyebrow">Our kitchen</span>
          <h2>Cooked when you order, never before</h2>
          <p className="muted">{cafe?.description}</p>
          <ol className="steps">
            <li><b>Pick your food</b><small>Choose dishes, sizes and extras.</small></li>
            <li><b>We cook it fresh</b><small>Your order goes straight to the kitchen.</small></li>
            <li><b>Track it home</b><small>Follow every step until it reaches your door.</small></li>
          </ol>
          <Link to="/menu" className="btn">Explore the menu <Icon name="arrow" size={16} /></Link>
        </div>
      </section>

      {!!coupons.data?.length && (
        <section className="container section offers">
          {coupons.data.slice(0, 2).map((c, i) => (
            <div key={c.code} className={i ? 'offer warm' : 'offer fresh'}>
              <span className="eyebrow">Limited time offer</span>
              <h2>{couponTitle(c)}</h2>
              <p>{c.description ?? (c.minOrderPaise ? `On orders above ${money(c.minOrderPaise)}` : 'On your next order')}</p>
              <p>Use code <code>{c.code}</code></p>
              <Link to="/menu" className="btn">Order now <Icon name="arrow" size={16} /></Link>
            </div>
          ))}
        </section>
      )}

      <section className="container section">
        <div className="cta">
          <div>
            <h2>Hungry already?</h2>
            <p>Hot food from our kitchen is about 35 minutes away.</p>
          </div>
          <Link to="/menu" className="btn lg">Order now <Icon name="arrow" size={18} /></Link>
        </div>
      </section>
    </>
  );
}
