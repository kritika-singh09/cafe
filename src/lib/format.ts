import type { Coupon, OrderStatus } from './types';

/** Amounts arrive as integer paise. */
export const money = (paise: number): string =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100);

export const toPaise = (rupees: string | number): number => Math.round(Number(rupees) * 100);

export const dateTime = (iso: string): string =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export const clock = (minute: number): string => {
  const m = minute % 1440;
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
};

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const statusLabel: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Awaiting payment',
  PLACED: 'Order placed',
  ACCEPTED: 'Accepted',
  PREPARING: 'Preparing',
  READY: 'Ready for pickup',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  REJECTED: 'Declined',
  EXPIRED: 'Expired',
};

export const couponTitle = (c: Coupon): string =>
  c.type === 'PERCENT' ? `${c.value / 100}% OFF` : c.type === 'FLAT' ? `${money(c.value)} OFF` : 'Free delivery';

export const words = (s: string): string => s.charAt(0) + s.slice(1).toLowerCase().replaceAll('_', ' ');

export const addressLine = (a: Record<string, unknown>): string =>
  ['line1', 'line2', 'landmark', 'city', 'state', 'pincode'].map((k) => a[k]).filter(Boolean).join(', ');
