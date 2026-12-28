# Cafe ordering website

Frontend for `../cafe-backend`: the customer site and the staff area. React, TypeScript, Vite.

## Demo mode

The site currently runs on sample data with **no backend**: `src/lib/api.ts` answers requests from
`src/lib/demo/`, and accounts, carts and orders stay in the browser's localStorage. Any email and password
sign in as a customer. Orders move to delivered in about three minutes. The staff area is not available.

To go back to the real API, copy `src/lib/api.real.ts` over `src/lib/api.ts`.

Photos in `public/images/` are from [Unsplash](https://unsplash.com/license).

## Run it

Start the backend first (see its README), then:

```sh
npm install
npm run dev          # http://localhost:3000, proxies /api to http://localhost:4000
```

A new database has no menu. To add a sample one:

```sh
OWNER_EMAIL=you@example.com OWNER_PASSWORD=... npm run demo:menu
```

In PowerShell, set `$env:OWNER_EMAIL` and `$env:OWNER_PASSWORD` first.

## Pages

| Who | Pages |
|---|---|
| Visitors | Home, menu (search and filters), offers, sign in and sign up |
| Customers | Cart, checkout with coupons, online or cash payment, order tracking, reviews, account, addresses, notifications |
| Staff | `/staff`: dashboard, orders, rider deliveries, menu, stock, delivery, payments, coupons, reviews, customers, team, settings, activity log |

Staff see only the sections their role permits.

## Make it your cafe

Under **Staff > Settings**, set the name, logo, colour, home page photo, address, coordinates and hours.
Dishes show a drawing until you give them an image URL (https).

## Deploy

`npm run build` writes `dist/`. Serve it with every unknown path falling back to `index.html`, and either
forward `/api` to the backend or build with `VITE_API_URL` set and add the site to the backend's `CORS_ORIGINS`.
Set the backend's `APP_URL` to the site address so that emailed links open it.

If you add a Content-Security-Policy, allow `checkout.razorpay.com` for online payments.
