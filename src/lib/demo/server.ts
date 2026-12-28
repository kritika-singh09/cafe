/**
 * Stands in for the backend: answers the customer site's requests from sample data and keeps
 * accounts, carts and orders in localStorage. Nothing is sent over the network.
 */
import type { Address, Amounts, Cart, CartItem, Order, OrderStatus } from '../types';
import { cafe, coupons, menu } from './data';

export class DemoError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

interface User {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  addresses: Address[];
  cart: { itemId: string; variantId: string; addOnIds: string[]; quantity: number; notes: string | null }[];
  orders: (Order & { cancelledAt?: string })[];
  reviews: { id: string; orderId: string; productId: string; rating: number; comment: string | null }[];
  read: string[];
}

const KEY = 'cafe.demo';
const load = (): Record<string, User> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
};

const newId = () => crypto.randomUUID();
const newUser = (email: string, name?: string, phone?: string): User => ({
  id: newId(), email, name: name || email.split('@')[0]!, phone: phone || null, addresses: [], cart: [], orders: [], reviews: [], read: [],
});

const products = menu.flatMap((c) => c.products);

function priceCart(user: User): Cart {
  const items: CartItem[] = user.cart.flatMap((line) => {
    const product = products.find((p) => p.variants.some((v) => v.id === line.variantId));
    if (!product) return [];
    const variant = product.variants.find((v) => v.id === line.variantId)!;
    const addOns = product.addOnGroups.flatMap((g) => g.addOns).filter((a) => line.addOnIds.includes(a.id));
    const unit = variant.pricePaise + addOns.reduce((n, a) => n + a.pricePaise, 0);
    return [{
      itemId: line.itemId, productId: product.id, variantId: variant.id, productName: product.name, variantName: variant.name,
      imageUrl: product.imageUrl, addOns, notes: line.notes, quantity: line.quantity,
      unitPricePaise: unit, lineTotalPaise: unit * line.quantity, issues: [],
    }];
  });
  return {
    items,
    itemCount: items.reduce((n, i) => n + i.quantity, 0),
    subtotalPaise: items.reduce((n, i) => n + i.lineTotalPaise, 0),
    isOrderable: true,
  };
}

function quote(user: User, code?: string) {
  const { subtotalPaise } = priceCart(user);
  let discountPaise = 0;
  let deliveryDiscountPaise = 0;
  const deliveryFeePaise = 3900;
  if (code) {
    const c = coupons.find((x) => x.code === code);
    if (!c) throw new DemoError(422, 'This coupon code does not exist');
    if (subtotalPaise < c.minOrderPaise) throw new DemoError(422, `Add items worth ₹${(c.minOrderPaise - subtotalPaise) / 100} more to use ${c.code}`);
    if (c.firstOrderOnly && user.orders.some((o) => !o.cancelledAt)) throw new DemoError(422, `${c.code} is for your first order only`);
    if (c.type === 'PERCENT') discountPaise = Math.min(Math.round((subtotalPaise * c.value) / 10000), c.maxDiscountPaise ?? Infinity);
    else if (c.type === 'FLAT') discountPaise = c.value;
    else deliveryDiscountPaise = deliveryFeePaise;
  }
  const packagingFeePaise = 1500;
  const taxPaise = Math.round((subtotalPaise - discountPaise) * 0.05);
  const amounts: Amounts = {
    subtotalPaise, discountPaise, packagingFeePaise, deliveryFeePaise, deliveryDiscountPaise, taxPaise,
    totalPaise: subtotalPaise - discountPaise + packagingFeePaise + deliveryFeePaise - deliveryDiscountPaise + taxPaise,
  };
  return { ...amounts, couponCode: code ?? null, distanceMeters: 2400, zoneName: 'City', etaMinutes: 35 };
}

/** Orders move along by themselves so that tracking can be seen: delivered after about 3 minutes. */
const PROGRESS: [OrderStatus, number][] = [
  ['PLACED', 0], ['ACCEPTED', 20], ['PREPARING', 45], ['READY', 90], ['OUT_FOR_DELIVERY', 120], ['DELIVERED', 180],
];

function view(order: User['orders'][number]): Order {
  const start = Date.parse(order.createdAt);
  const age = ((order.cancelledAt ? Date.parse(order.cancelledAt) : Date.now()) - start) / 1000;
  const timeline = PROGRESS.filter(([, s]) => age >= s).map(([status, s]) => ({ status, at: new Date(start + s * 1000).toISOString() }));
  const status: OrderStatus = order.cancelledAt ? 'CANCELLED' : timeline.at(-1)!.status;
  return {
    ...order,
    status,
    timeline,
    canCancel: status === 'PLACED' || status === 'ACCEPTED',
    deliveryOtp: status === 'OUT_FOR_DELIVERY' ? order.deliveryOtp : null,
    payment: { ...order.payment!, status: status === 'DELIVERED' ? 'PAID' : status === 'CANCELLED' ? 'CANCELLED' : 'PENDING' },
  };
}

const paginate = <T>(all: T[], params: URLSearchParams) => {
  const page = Number(params.get('page') ?? 1);
  const limit = Number(params.get('limit') ?? 20);
  return { data: all.slice((page - 1) * limit, page * limit), meta: { page, limit, total: all.length, totalPages: Math.ceil(all.length / limit) || 1 } };
};

const notificationsFor = (user: User) =>
  user.orders.map((o) => {
    const v = view(o);
    const id = `${o.id}:${v.status}`;
    const at = o.cancelledAt ?? v.timeline!.at(-1)!.at;
    return {
      id, title: `Order ${o.number}`, body: `Status: ${v.status.toLowerCase().replaceAll('_', ' ')}`,
      createdAt: at, readAt: user.read.includes(id) ? at : null, data: { orderId: o.id },
    };
  });

/** Returns the same JSON envelope the backend would: `{ data, meta? }`. */
export function handle(method: string, url: string, body: any, token: string | undefined): { data?: unknown; meta?: unknown } {
  const [path = '', query = ''] = url.split('?');
  const params = new URLSearchParams(query);
  const seg = path.split('/').filter(Boolean);
  const route = `${method} ${path}`;
  const users = load();
  const save = () => localStorage.setItem(KEY, JSON.stringify(users));
  const email = token?.startsWith('demo:') ? token.slice(5) : '';
  const signedIn = (): User => {
    const user = users[email];
    if (!user) throw new DemoError(401, 'Please sign in');
    return user;
  };

  if (route === 'GET /cafe') return { data: cafe };
  if (route === 'GET /menu') return { data: menu };
  if (route === 'GET /coupons') return { data: coupons };
  if (seg[0] === 'products' && seg[2] === 'reviews') return { data: [], meta: paginate([], params).meta };
  if (route === 'POST /delivery/check') return { data: { isDeliverable: true, etaMinutes: 35, maxDeliveryKm: 8 } };

  // Passwords are neither checked nor stored in the demo.
  if (route === 'POST /auth/login' || route === 'POST /auth/register') {
    const key = String(body.email).trim().toLowerCase();
    users[key] ??= newUser(key, body.name, body.phone);
    save();
    return { data: { accessToken: `demo:${key}`, refreshToken: `demo:${key}` } };
  }
  if (seg[0] === 'auth') return {};

  if (route === 'GET /notifications/unread-count') return { data: { unread: notificationsFor(signedIn()).filter((n) => !n.readAt).length } };

  const user = signedIn();

  if (path === '/me') {
    if (method === 'PATCH') Object.assign(user, { name: body.name, phone: body.phone });
    if (method === 'DELETE') delete users[email];
    save();
    return {
      data: { id: user.id, email: user.email, name: user.name, phone: user.phone, type: 'CUSTOMER', emailVerifiedAt: new Date(0).toISOString(), role: null, permissions: [] },
    };
  }
  if (route === 'GET /me/sessions') return { data: [{ id: 'this', userAgent: navigator.userAgent, lastUsedAt: new Date().toISOString(), isCurrent: true }] };

  if (seg[0] === 'cart') {
    if (route === 'POST /cart/items') {
      const { variantId, quantity, addOnIds = [], notes = null } = body;
      const same = user.cart.find((l) => l.variantId === variantId && l.notes === notes && [...l.addOnIds].sort().join() === [...addOnIds].sort().join());
      if (same) same.quantity = Math.min(50, same.quantity + quantity);
      else user.cart.push({ itemId: newId(), variantId, quantity, addOnIds, notes });
    } else if (method === 'PATCH') {
      const line = user.cart.find((l) => l.itemId === seg[2]);
      if (line) line.quantity = body.quantity;
      user.cart = user.cart.filter((l) => l.quantity > 0);
    } else if (method === 'DELETE') {
      user.cart = [];
    }
    save();
    return { data: priceCart(user) };
  }

  if (seg[0] === 'addresses') {
    const found = user.addresses.find((a) => a.id === seg[1]);
    if (method === 'POST') {
      const address: Address = { line2: null, landmark: null, instructions: null, label: null, ...body, id: newId(), isDefault: !user.addresses.length, isDeliverable: true };
      user.addresses.push(address);
      save();
      return { data: address };
    }
    if (method === 'PATCH' && found) {
      if (body.isDefault) user.addresses.forEach((a) => (a.isDefault = false));
      Object.assign(found, body);
    }
    if (method === 'DELETE') user.addresses = user.addresses.filter((a) => a.id !== seg[1]);
    save();
    return { data: method === 'GET' ? user.addresses : found };
  }

  if (route === 'POST /checkout/quote') return { data: quote(user, body.couponCode) };

  if (route === 'POST /orders') {
    const { etaMinutes, couponCode, distanceMeters, zoneName, ...amounts } = quote(user, body.couponCode);
    const address = user.addresses.find((a) => a.id === body.addressId);
    if (!address) throw new DemoError(422, 'Choose a delivery address');
    const items = priceCart(user).items;
    if (!items.length) throw new DemoError(422, 'Your cart is empty');
    const order: Order = {
      id: newId(),
      number: `MM-${1001 + user.orders.length}`,
      status: 'PLACED',
      contactName: address.contactName,
      contactPhone: address.contactPhone,
      deliveryAddress: { line1: address.line1, line2: address.line2, landmark: address.landmark, city: address.city, state: address.state, pincode: address.pincode },
      distanceMeters,
      notes: body.notes ?? null,
      amounts,
      couponCode,
      items,
      payment: { method: 'COD', status: 'PENDING', amountPaise: amounts.totalPaise, refundedPaise: 0, refunds: [] },
      estimatedDeliveryAt: new Date(Date.now() + etaMinutes * 60_000).toISOString(),
      paymentExpiresAt: null,
      closedReason: null,
      createdAt: new Date().toISOString(),
      deliveryOtp: String(Math.floor(1000 + Math.random() * 9000)),
    };
    user.orders.unshift(order);
    user.cart = [];
    save();
    return { data: { order, payment: null } };
  }

  if (seg[0] === 'orders') {
    if (seg.length === 1) return paginate(user.orders.map(view), params);
    const order = user.orders.find((o) => o.id === seg[1]);
    if (!order) throw new DemoError(404, 'Order not found');
    if (seg[2] === 'cancel') order.cancelledAt = new Date().toISOString();
    if (seg[2] === 'reviews') user.reviews.unshift({ id: newId(), orderId: order.id, productId: body.productId, rating: body.rating, comment: body.comment ?? null });
    save();
    return { data: view(order) };
  }

  if (path.startsWith('/delivery/track/')) {
    return {
      data: {
        rider: { name: 'Ravi (demo rider)', phone: cafe.phone, location: null },
        destination: { latitude: cafe.latitude, longitude: cafe.longitude },
      },
    };
  }

  if (seg[0] === 'me' && seg[1] === 'reviews') {
    if (method === 'DELETE') {
      user.reviews = user.reviews.filter((r) => r.id !== seg[2]);
      save();
    }
    return paginate(user.reviews, params);
  }

  if (seg[0] === 'notifications') {
    const list = notificationsFor(user);
    if (method === 'GET') return paginate(list, params);
    user.read.push(...(seg[1] === 'read-all' ? list.map((n) => n.id) : [seg[1]!]));
    save();
    return {};
  }

  throw new DemoError(404, 'Not available in the demo');
}
