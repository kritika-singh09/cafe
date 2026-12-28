/** Sample content for the demo site. Names, prices, ratings and contact details are made up. */
import type { AddOnGroup, Cafe, Category, Coupon, FoodType } from '../types';

const img = (name: string) => `/images/${name}.jpg`;

export const cafe: Cafe = {
  name: 'मसाला मग कैफ़े',
  tagline: 'Wood-fired pizzas, juicy burgers and slow-cooked Indian favourites, delivered hot.',
  description: 'A neighbourhood café cooking everything to order, from the first chai to the last brownie.',
  logoUrl: null,
  coverImageUrl: img('margherita'),
  primaryColor: '#f4511e',
  secondaryColor: '#17120f',
  phone: '+91 90000 00000',
  email: 'hello@example.com',
  addressLine: '12, Demo Street',
  city: 'Jaipur',
  state: 'Rajasthan',
  pincode: '302001',
  latitude: 26.9124,
  longitude: 75.7873,
  gstin: null,
  fssaiLicense: null,
  socialLinks: {},
  timezone: 'Asia/Kolkata',
  acceptingOrders: true,
  pauseReason: null,
  codEnabled: true,
  codMaxPaise: 500000,
  onlinePaymentEnabled: false,
  isOpen: true,
  closesAt: null,
  opensAt: null,
  canOrderNow: true,
  businessHours: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({ dayOfWeek, openMinute: 600, closeMinute: 1380 })),
  upcomingSpecialDays: [],
};

const group = (id: string, name: string, maxSelect: number, addOns: [string, number][]): AddOnGroup => ({
  id,
  name,
  minSelect: 0,
  maxSelect,
  addOns: addOns.map(([n, rupees], i) => ({ id: `${id}-${i}`, name: n, pricePaise: rupees * 100, foodType: 'VEG', isAvailable: true })),
});

const burgerExtras = group('burger', 'Extras', 3, [['Extra cheese', 40], ['Peri peri dip', 25], ['Side of fries', 70]]);
const pizzaExtras = group('pizza', 'Toppings', 3, [['Extra cheese', 60], ['Olives', 40], ['Jalapeños', 40]]);
const drinkExtras = group('drink', 'Add something', 2, [['Ice cream scoop', 40], ['Extra shot', 30]]);

/** name, photo, food type, description, price in rupees (or sizes), rating, rating count, bestseller */
type Dish = [string, string, FoodType, string, number | [string, number][], number, number, boolean?];

const pizzaSizes = (regular: number): [string, number][] => [['Regular 8"', regular], ['Medium 10"', regular + 140], ['Large 12"', regular + 260]];

const MENU: [string, string, string, AddOnGroup[], Dish[]][] = [
  ['burgers', 'Burgers', 'crispy-chicken-burger', [burgerExtras], [
    ['Classic Veg Burger', 'classic-veg-burger', 'VEG', 'Crisp veg patty, lettuce, tomato and house sauce in a sesame bun.', 129, 4.5, 212, true],
    ['Crispy Chicken Burger', 'crispy-chicken-burger', 'NON_VEG', 'Crunchy fried chicken, tangy slaw and smoky mayo.', 179, 4.7, 340, true],
    ['Double Cheese Smash', 'double-cheese-burger', 'NON_VEG', 'Two seared patties, double cheddar, pickles and onion.', 229, 4.6, 187],
    ['Tower Burger & Fries', 'tower-burger-fries', 'NON_VEG', 'Stacked burger served with a tin of golden fries.', 269, 4.4, 96],
  ]],
  ['pizza', 'Pizza', 'margherita', [pizzaExtras], [
    ['Margherita', 'margherita', 'VEG', 'San Marzano style tomato, mozzarella and fresh basil.', pizzaSizes(229), 4.6, 298, true],
    ['Cheese Burst Four', 'four-cheese', 'VEG', 'Four cheeses, rosemary and a golden blistered crust.', pizzaSizes(299), 4.5, 151],
    ['Tandoori Chicken Pizza', 'bbq-chicken-pizza', 'NON_VEG', 'Tandoori chicken, red onion, coriander and a smoky glaze.', pizzaSizes(329), 4.7, 263, true],
    ['Loaded Supreme', 'supreme-pizza', 'NON_VEG', 'Chicken sausage, olives, capsicum, onion and extra cheese.', pizzaSizes(349), 4.3, 88],
  ]],
  ['indian', 'Indian Mains', 'paneer-butter-masala', [], [
    ['Paneer Butter Masala', 'paneer-butter-masala', 'VEG', 'Soft paneer in a rich tomato and butter gravy.', 249, 4.8, 412, true],
    ['Butter Chicken & Naan', 'butter-chicken', 'NON_VEG', 'Slow-cooked chicken curry served with two naan.', 319, 4.8, 385, true],
    ['Chicken Dum Biryani', 'chicken-biryani', 'NON_VEG', 'Long-grain rice and spiced chicken, sealed and slow cooked.', [['Half', 199], ['Full', 329]], 4.7, 506, true],
    ['Veg Biryani', 'veg-biryani', 'VEG', 'Fragrant rice with seasonal vegetables and saffron.', [['Half', 159], ['Full', 259]], 4.3, 134],
    ['Mumbai Pav Bhaji', 'pav-bhaji', 'VEG', 'Buttery mashed vegetable bhaji with soft toasted pav.', 169, 4.6, 221],
    ['Mixed Veg Curry', 'veg-curry', 'VEG', 'Home-style curry with steamed rice on the side.', 219, 4.2, 67],
  ]],
  ['starters', 'Starters', 'momos', [], [
    ['Steamed Momos', 'momos', 'VEG', 'Juicy dumplings with a fiery red chutney.', [['6 pieces', 119], ['12 pieces', 209]], 4.5, 274, true],
    ['Paneer Tikka', 'paneer-tikka', 'VEG', 'Charred paneer and peppers, served on a sizzler.', 239, 4.6, 190],
    ['Chicken Tikka Skewers', 'chicken-tikka', 'NON_VEG', 'Charcoal-grilled chicken with mint chutney.', 279, 4.7, 143],
    ['Punjabi Samosa (3 pc)', 'samosa', 'VEG', 'Crisp pastry with spiced potato and peas.', 69, 4.4, 318],
    ['Cheesy Loaded Fries', 'loaded-fries', 'VEG', 'Fries tossed with parmesan, herbs and garlic.', 149, 4.3, 122],
  ]],
  ['pasta', 'Pasta', 'white-pasta', [], [
    ['Creamy White Sauce Penne', 'white-pasta', 'VEG', 'Penne in a garlic cream sauce with peppers.', 219, 4.4, 109],
    ['Arrabbiata Penne', 'red-pasta', 'VEG', 'Spicy tomato sauce finished with parmesan.', 209, 4.2, 74],
    ['Basil Pesto Farfalle', 'pesto-pasta', 'VEG', 'Bow-tie pasta, basil pesto and cherry tomatoes.', 249, 4.5, 58],
  ]],
  ['desserts', 'Desserts', 'brownie', [], [
    ['Sizzling Brownie Sundae', 'brownie', 'EGG', 'Warm brownie, vanilla scoops and hot chocolate sauce.', 189, 4.9, 367, true],
    ['Chocolate Fudge Slice', 'fudge-cake', 'EGG', 'Dense, moist and drizzled with ganache.', 139, 4.5, 91],
    ['Truffle Cake (500 g)', 'truffle-cake', 'EGG', 'Layered chocolate truffle cake for sharing.', 549, 4.7, 45],
    ['Choco Mousse Cup', 'choco-sundae', 'VEG', 'Chocolate mousse, cream and cookie crumble.', 159, 4.4, 83],
  ]],
  ['drinks', 'Drinks', 'iced-latte', [drinkExtras], [
    ['Classic Cold Coffee', 'cold-coffee', 'VEG', 'Thick, chilled and just sweet enough.', 119, 4.6, 254, true],
    ['Iced Latte', 'iced-latte', 'VEG', 'Fresh espresso poured over cold milk.', 149, 4.4, 102],
    ['Oreo Shake', 'oreo-shake', 'VEG', 'Cookies and cream with chocolate drizzle.', 169, 4.7, 196],
    ['Mango Cooler', 'mango-cooler', 'VEG', 'Ripe mango, lime and lots of ice.', 129, 4.5, 143],
    ['Virgin Mojito', 'mojito', 'VEG', 'Mint, lemon and soda.', 109, 4.3, 118],
  ]],
];

export const menu: Category[] = MENU.map(([id, name, photo, addOnGroups, dishes]) => ({
  id,
  name,
  slug: id,
  description: null,
  imageUrl: img(photo),
  products: dishes.map(([dish, file, foodType, description, price, average, count, isFeatured]) => ({
    id: file,
    categoryId: id,
    name: dish,
    slug: file,
    description,
    imageUrl: img(file),
    foodType,
    tags: [name],
    isFeatured: !!isFeatured,
    rating: { average, count },
    variants: (typeof price === 'number' ? [['Regular', price] as [string, number]] : price).map(([size, rupees], i) => ({
      id: `${file}:${i}`,
      name: size,
      pricePaise: rupees * 100,
      isDefault: i === 0,
      inStock: true,
    })),
    addOnGroups,
  })),
}));

const ENDS = new Date(Date.now() + 60 * 86_400_000).toISOString();

export const coupons: Coupon[] = [
  { code: 'TASTY30', description: 'Flat 30% off your first order', type: 'PERCENT', value: 3000, maxDiscountPaise: 15000, minOrderPaise: 19900, endsAt: ENDS, firstOrderOnly: true },
  { code: 'FEAST100', description: '₹100 off when you order for the whole table', type: 'FLAT', value: 10000, maxDiscountPaise: null, minOrderPaise: 59900, endsAt: ENDS, firstOrderOnly: false },
  { code: 'FREEDEL', description: 'Free delivery on orders above ₹299', type: 'FREE_DELIVERY', value: 0, maxDiscountPaise: null, minOrderPaise: 29900, endsAt: ENDS, firstOrderOnly: false },
];
