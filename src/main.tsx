import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context';
import { Layout } from './components/Layout';
import { Empty, Loading } from './components/ui';
import Home from './pages/Home';
import Menu from './pages/Menu';
import Offers from './pages/Offers';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import OrderDetail from './pages/OrderDetail';
import Account from './pages/Account';
import Notifications from './pages/Notifications';
import { Forgot, Login, SetPassword, VerifyEmail } from './pages/Auth';
import StaffLayout from './staff/StaffLayout';
import './styles.css';

function Private({ children, customer }: { children: ReactNode; customer?: boolean }) {
  const { me } = useApp();
  const { pathname } = useLocation();
  if (me === undefined) return <Loading />;
  if (!me) return <Navigate to="/login" state={{ from: pathname }} replace />;
  if (customer && me.type !== 'CUSTOMER') return <Empty title="This page is for customer accounts" />;
  return children;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AppProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="menu" element={<Menu />} />
            <Route path="offers" element={<Offers />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Login register />} />
            <Route path="forgot-password" element={<Forgot />} />
            <Route path="reset-password" element={<SetPassword />} />
            <Route path="accept-invite" element={<SetPassword invite />} />
            <Route path="verify-email" element={<VerifyEmail />} />
            <Route path="cart" element={<Private customer><Cart /></Private>} />
            <Route path="checkout" element={<Private customer><Checkout /></Private>} />
            <Route path="orders" element={<Private customer><Orders /></Private>} />
            <Route path="orders/:id" element={<Private customer><OrderDetail /></Private>} />
            <Route path="account" element={<Private><Account /></Private>} />
            <Route path="notifications" element={<Private><Notifications /></Private>} />
            <Route path="staff/*" element={<StaffLayout />} />
            <Route path="*" element={<Empty title="Page not found"><Link to="/" className="btn">Go home</Link></Empty>} />
          </Route>
        </Routes>
      </AppProvider>
    </BrowserRouter>
  </StrictMode>,
);
