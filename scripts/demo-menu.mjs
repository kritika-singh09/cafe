// Adds a sample menu and a coupon through the admin API, for trying the site locally.
// Usage: OWNER_EMAIL=... OWNER_PASSWORD=... npm run demo:menu
const API = `${process.env.API_URL ?? 'http://localhost:4000'}/api/v1`;
const { OWNER_EMAIL, OWNER_PASSWORD } = process.env;
if (!OWNER_EMAIL || !OWNER_PASSWORD) throw new Error('Set OWNER_EMAIL and OWNER_PASSWORD');

let token;
async function call(path, body, method = 'POST') {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body && JSON.stringify(body),
  });
  const json = res.status === 204 ? {} : await res.json();
  if (!res.ok) throw new Error(`${method} ${path}: ${json.error?.message}`);
  return json.data;
}

token = (await call('/auth/login', { email: OWNER_EMAIL, password: OWNER_PASSWORD })).accessToken;
if ((await call('/admin/categories', undefined, 'GET')).length) {
  console.log('A menu already exists; nothing added.');
  process.exit(0);
}

const extras = await call('/admin/add-on-groups', {
  name: 'Extras', minSelect: 0, maxSelect: 2,
  addOns: [{ name: 'Extra cheese', pricePaise: 4000 }, { name: 'Peri peri dip', pricePaise: 2500 }],
});

const menu = {
  Burgers: [['Classic Veg Burger', 'VEG', 12900, 'Crisp vegetable patty, lettuce and house sauce', true], ['Zesty Chicken Burger', 'NON_VEG', 17900, 'Crispy chicken, cheese and pickles', true]],
  Pizza: [['Margherita Pizza', 'VEG', 24900, 'Tomato, mozzarella and basil', true], ['Veggie Supreme Pizza', 'VEG', 32900, 'Peppers, olives, onion and corn', false]],
  Indian: [['Paneer Butter Masala', 'VEG', 25900, 'Served with two butter naan', true], ['Chicken Biryani', 'NON_VEG', 27900, 'Long grain rice, slow cooked', true]],
  Desserts: [['Chocolate Lava Cake', 'EGG', 14900, 'Warm, with a molten centre', false]],
  Drinks: [['Cold Coffee', 'VEG', 11900, 'Thick and chilled', false]],
};
let sortOrder = 0;
for (const [name, dishes] of Object.entries(menu)) {
  const category = await call('/admin/categories', { name, sortOrder: sortOrder++ });
  for (const [dish, foodType, pricePaise, description, isFeatured] of dishes) {
    await call('/admin/products', {
      categoryId: category.id, name: dish, foodType, description, isFeatured, taxRateBps: 500,
      variants: [{ name: 'Regular', pricePaise }],
      ...(name === 'Burgers' || name === 'Pizza' ? { addOnGroupIds: [extras.id] } : {}),
    });
  }
}

await call('/admin/coupons', {
  code: 'TASTY30', type: 'PERCENT', value: 3000, maxDiscountPaise: 15000, minOrderPaise: 19900, firstOrderOnly: true,
  description: 'Flat 30% off your first order', startsAt: new Date().toISOString(), endsAt: new Date(Date.now() + 60 * 86_400_000).toISOString(),
});
console.log('Sample menu and coupon TASTY30 added.');
