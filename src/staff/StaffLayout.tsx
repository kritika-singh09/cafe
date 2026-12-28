import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { useApp } from '../context';
import { Empty, Loading } from '../components/ui';
import Orders from './Orders';
import Rider from './Rider';
import Dashboard from './Dashboard';
import MenuAdmin from './MenuAdmin';
import { Coupons, Customers, Inventory, Reviews } from './Catalog';
import { Delivery, Log, Payments, Settings, Team } from './Manage';

const SECTIONS = [
  { path: 'dashboard', label: 'Dashboard', permission: 'analytics:read', element: <Dashboard /> },
  { path: 'orders', label: 'Orders', permission: 'orders:read', element: <Orders /> },
  { path: 'rider', label: 'My deliveries', permission: 'delivery:execute', element: <Rider /> },
  { path: 'menu', label: 'Menu', permission: 'menu:write', element: <MenuAdmin /> },
  { path: 'inventory', label: 'Stock', permission: 'inventory:read', element: <Inventory /> },
  { path: 'delivery', label: 'Delivery', permission: 'delivery:manage', element: <Delivery /> },
  { path: 'payments', label: 'Payments', permission: 'payments:read', element: <Payments /> },
  { path: 'coupons', label: 'Coupons', permission: 'coupons:manage', element: <Coupons /> },
  { path: 'reviews', label: 'Reviews', permission: 'reviews:moderate', element: <Reviews /> },
  { path: 'customers', label: 'Customers', permission: 'customers:read', element: <Customers /> },
  { path: 'team', label: 'Team', permission: 'staff:read', element: <Team /> },
  { path: 'settings', label: 'Settings', permission: 'settings:write', element: <Settings /> },
  { path: 'log', label: 'Activity log', permission: 'audit:read', element: <Log /> },
];

export default function StaffLayout() {
  const { me, can } = useApp();
  const { pathname } = useLocation();
  if (me === undefined) return <Loading />;
  if (!me) return <Navigate to="/login" state={{ from: pathname }} replace />;
  // The server enforces permissions; this only hides what would be refused.
  const allowed = SECTIONS.filter((s) => can(s.permission));
  if (me.type !== 'STAFF' || !allowed.length) return <Empty title="This area is for cafe staff" />;

  return (
    <div className="container section side-layout">
      <aside className="side">
        {allowed.map((s) => <NavLink key={s.path} to={`/staff/${s.path}`}>{s.label}</NavLink>)}
      </aside>
      <div className="staff-content">
        <Routes>
          {allowed.map((s) => <Route key={s.path} path={s.path} element={s.element} />)}
          <Route path="*" element={<Navigate to={`/staff/${allowed[0]!.path}`} replace />} />
        </Routes>
      </div>
    </div>
  );
}
