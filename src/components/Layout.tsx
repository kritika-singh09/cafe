import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context';
import { api } from '../lib/api';
import { clock, DAYS, dateTime, words } from '../lib/format';
import { useLoad } from '../lib/hooks';
import { Icon } from './Art';

export function Brand() {
  const { cafe } = useApp();
  return (
    <Link to="/" className="brand">
      {cafe?.logoUrl ? <img src={cafe.logoUrl} alt="" /> : (
        <span className="logo">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 2-4 5-4 9h4" />
          </svg>
        </span>
      )}
      <span className="brand-name">{cafe?.name ?? 'Cafe'}</span>
    </Link>
  );
}

export function Layout() {
  const { cafe, me, cart } = useApp();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const unread = useLoad(
    () => (me ? api<{ unread: number }>('/notifications/unread-count') : Promise.resolve({ unread: 0 })),
    `${me?.id}:${pathname}`,
    60_000,
  );

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    navigate(`/menu${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''}`);
  };

  return (
    <>
      {cafe && !cafe.canOrderNow && (
        <div className="closed-bar">
          {!cafe.acceptingOrders
            ? (cafe.pauseReason ?? 'We are not taking orders right now.')
            : `We are closed${cafe.opensAt ? `. Ordering opens ${dateTime(cafe.opensAt)}` : ''}. You can still browse the menu.`}
        </div>
      )}
      <header className="header">
        <div className="container row between">
          <Brand />
          <nav className={open ? 'nav open' : 'nav'}>
            <NavLink to="/" end>Home</NavLink>
            <NavLink to="/menu">Menu</NavLink>
            <NavLink to="/offers">Offers</NavLink>
            {me?.type === 'CUSTOMER' && <NavLink to="/orders">My orders</NavLink>}
            {me?.type === 'STAFF' && <NavLink to="/staff">Staff area</NavLink>}
          </nav>
          <form className="search" onSubmit={submit} role="search">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search dishes…" aria-label="Search dishes" maxLength={100} />
            <button aria-label="Search"><Icon name="search" size={18} /></button>
          </form>
          <div className="row actions">
            {me && (
              <Link to="/notifications" className="icon-btn" aria-label="Notifications">
                <Icon name="bell" />
                {!!unread.data?.unread && <span className="count">{unread.data.unread}</span>}
              </Link>
            )}
            {me?.type !== 'STAFF' && (
              <Link to="/cart" className="icon-btn" aria-label="Cart">
                <Icon name="cart" />
                {!!cart?.itemCount && <span className="count">{cart.itemCount}</span>}
              </Link>
            )}
            {me ? (
              <Link to="/account" className="icon-btn" aria-label="Account"><Icon name="user" /></Link>
            ) : me === null ? (
              <Link to="/login" className="btn sm">Sign in</Link>
            ) : null}
            <button className="icon-btn burger" onClick={() => setOpen(!open)} aria-label="Toggle navigation" aria-expanded={open}>
              <Icon name="menu" />
            </button>
          </div>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}

function Footer() {
  const { cafe } = useApp();
  if (!cafe) return null;
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Brand />
          <p className="muted">{cafe.description ?? cafe.tagline ?? 'Freshly made and delivered to your door.'}</p>
          <p className="row wrap">
            {Object.entries(cafe.socialLinks).map(([name, url]) => (
              <a key={name} href={url} target="_blank" rel="noreferrer" className="chip">{words(name.toUpperCase())}</a>
            ))}
          </p>
        </div>
        <div>
          <h4>Explore</h4>
          <Link to="/menu">Menu</Link>
          <Link to="/offers">Offers</Link>
          <Link to="/orders">Track an order</Link>
          <Link to="/account">My account</Link>
        </div>
        <div>
          <h4>Contact</h4>
          <span>{cafe.addressLine}, {cafe.city}, {cafe.state} {cafe.pincode}</span>
          {cafe.phone && <a href={`tel:${cafe.phone}`}>{cafe.phone}</a>}
          {cafe.email && <a href={`mailto:${cafe.email}`}>{cafe.email}</a>}
        </div>
        <div>
          <h4>Opening hours</h4>
          {DAYS.map((day, i) => {
            const slots = cafe.businessHours.filter((h) => h.dayOfWeek === i);
            return (
              <span key={day} className="hours">
                <b>{day.slice(0, 3)}</b>
                {slots.length ? slots.map((s) => `${clock(s.openMinute)} – ${clock(s.closeMinute)}`).join(', ') : 'Closed'}
              </span>
            );
          })}
        </div>
      </div>
      <div className="container legal muted">
        © {new Date().getFullYear()} {cafe.name}
        {cafe.fssaiLicense && ` · FSSAI ${cafe.fssaiLicense}`}
        {cafe.gstin && ` · GSTIN ${cafe.gstin}`}
      </div>
    </footer>
  );
}
