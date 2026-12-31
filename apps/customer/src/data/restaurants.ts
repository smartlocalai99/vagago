// Partner restaurants for the Food tab.
//
// SAMPLE DATA: these restaurants, dishes and prices are placeholders to design the Food tab with.
// Replace `restaurants` with rows from Supabase once partners are onboarded; the screens only
// depend on the types below. Photos are free-to-use images from Unsplash (unsplash.com/license).

export type FoodCategoryId = 'kerala-meals' | 'biryani' | 'dosa' | 'grill' | 'seafood' | 'desserts' | 'chai' | 'cakes';
export type FoodCategory = { id: FoodCategoryId; label: string; photo: string };

export type Dish = { name: string; description: string; price: number; veg: boolean; bestseller?: boolean; photo?: string };
export type MenuSection = { title: string; dishes: Dish[] };

export type Restaurant = {
  id: string;
  name: string;
  cuisine: string;
  categories: FoodCategoryId[];
  area: string;
  photo: string;
  rating: number;
  ratings: number;
  // Minutes until the food reaches your stay (or is ready for pick-up).
  prepMinutes: [number, number];
  // Rough road distance from the middle of Vagamon town.
  distanceKm: number;
  pureVeg: boolean;
  costForTwo: number;
  // 24-hour clock, Asia/Kolkata.
  opens: number;
  closes: number;
  menu: MenuSection[];
};

export type FoodBanner = { id: string; title: string; line: string; photo: string; category: FoodCategoryId };

const photo = (id: string, width = 800) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=70`;

const photos = {
  sadya: '1625398407796-82650a8c135f',
  biryani: '1589302168068-964664d93dc0',
  dosa: '1668236543090-82eba5ee5976',
  fishMeal: '1786227905994-235e1799292e',
  fishCurry: '1761314036698-a7a6e8514905',
  chai: '1761483281417-778013dc0177',
  skewers: '1705359573325-f2006d5e459f',
  chicken: '1567529854970-ce2c4207e242',
  cake: '1626263468007-a9e0cf83f1ac',
  halwa: '1794125342522-c49409ed54c9',
  idli: '1741376509166-cbd74b608f5a',
};

export const foodCategories: FoodCategory[] = [
  { id: 'kerala-meals', label: 'Kerala meals', photo: photo(photos.sadya, 200) },
  { id: 'biryani', label: 'Biryani', photo: photo(photos.biryani, 200) },
  { id: 'dosa', label: 'Dosa & idli', photo: photo(photos.dosa, 200) },
  { id: 'grill', label: 'Grill', photo: photo(photos.skewers, 200) },
  { id: 'seafood', label: 'Seafood', photo: photo(photos.fishCurry, 200) },
  { id: 'desserts', label: 'Desserts', photo: photo(photos.halwa, 200) },
  { id: 'chai', label: 'Tea & snacks', photo: photo(photos.chai, 200) },
  { id: 'cakes', label: 'Cakes', photo: photo(photos.cake, 200) },
];

export const foodBanners: FoodBanner[] = [
  { id: 'sadya', title: 'Kerala meals on a banana leaf', line: 'Rice, sambar, avial and payasam, cooked fresh at lunch', photo: photo(photos.sadya), category: 'kerala-meals' },
  { id: 'grill', title: 'Grill night at your stay', line: 'Skewers and tandoori, ready for the campfire', photo: photo(photos.skewers), category: 'grill' },
  { id: 'chai', title: 'Chai for the misty evenings', line: 'Tea, coffee and hot snacks from the hill', photo: photo(photos.chai), category: 'chai' },
];

export const restaurants: Restaurant[] = [
  {
    id: 'hill-leaf-kitchen', name: 'Hill Leaf Kitchen', cuisine: 'Kerala · Home-style meals', categories: ['kerala-meals', 'seafood'], area: 'Vagamon town',
    photo: photo(photos.sadya), rating: 4.6, ratings: 412, prepMinutes: [30, 40], distanceKm: 1.2, pureVeg: false, costForTwo: 450, opens: 8, closes: 22,
    menu: [
      { title: 'Meals', dishes: [
        { name: 'Kerala meals', description: 'Matta rice, sambar, avial, thoran, pickle, papadam and payasam', price: 160, veg: true, bestseller: true, photo: photo(photos.sadya, 300) },
        { name: 'Fish meals', description: 'Kerala meals with a fried karimeen or mackerel', price: 240, veg: false, photo: photo(photos.fishMeal, 300) },
      ] },
      { title: 'Curries', dishes: [
        { name: 'Kerala fish curry', description: 'Tangy kudampuli curry, best with appam or rice', price: 220, veg: false, bestseller: true, photo: photo(photos.fishCurry, 300) },
        { name: 'Vegetable stew', description: 'Coconut milk stew with potato and carrot', price: 140, veg: true },
      ] },
    ],
  },
  {
    id: 'pine-valley-biryani', name: 'Pine Valley Biryani', cuisine: 'Biryani · Mughlai', categories: ['biryani', 'grill'], area: 'Pine forest road',
    photo: photo(photos.biryani), rating: 4.4, ratings: 268, prepMinutes: [35, 45], distanceKm: 2.8, pureVeg: false, costForTwo: 500, opens: 11, closes: 23,
    menu: [
      { title: 'Biryani', dishes: [
        { name: 'Thalassery chicken biryani', description: 'Short-grain kaima rice, fried onions and cashew', price: 220, veg: false, bestseller: true, photo: photo(photos.biryani, 300) },
        { name: 'Mutton biryani', description: 'Slow-cooked mutton, served with raita and pickle', price: 320, veg: false },
        { name: 'Vegetable biryani', description: 'Seasonal vegetables and whole spices', price: 170, veg: true },
      ] },
      { title: 'From the tandoor', dishes: [
        { name: 'Tandoori chicken (half)', description: 'Charred in the tandoor, with mint chutney', price: 280, veg: false, photo: photo(photos.chicken, 300) },
      ] },
    ],
  },
  {
    id: 'meadow-dosa-house', name: 'Meadow Dosa House', cuisine: 'South Indian · Breakfast', categories: ['dosa', 'chai'], area: 'Vagamon meadows',
    photo: photo(photos.dosa), rating: 4.7, ratings: 535, prepMinutes: [20, 30], distanceKm: 1.9, pureVeg: true, costForTwo: 250, opens: 7, closes: 21,
    menu: [
      { title: 'Dosa', dishes: [
        { name: 'Masala dosa', description: 'Crisp dosa, potato masala, sambar and three chutneys', price: 90, veg: true, bestseller: true, photo: photo(photos.dosa, 300) },
        { name: 'Ghee roast', description: 'Paper-thin dosa roasted in ghee', price: 110, veg: true },
      ] },
      { title: 'Breakfast', dishes: [
        { name: 'Idli (3) with sambar', description: 'Soft steamed idli, coconut chutney', price: 70, veg: true, photo: photo(photos.idli, 300) },
        { name: 'Filter coffee', description: 'Strong, frothy and sweet', price: 40, veg: true },
      ] },
    ],
  },
  {
    id: 'campfire-grill', name: 'Campfire Grill', cuisine: 'Grill · Barbecue', categories: ['grill'], area: 'Kurisumala road',
    photo: photo(photos.skewers), rating: 4.3, ratings: 187, prepMinutes: [40, 55], distanceKm: 3.6, pureVeg: false, costForTwo: 700, opens: 16, closes: 23,
    menu: [
      { title: 'Grill', dishes: [
        { name: 'Chicken skewers (8)', description: 'Marinated in yogurt and Kashmiri chilli', price: 320, veg: false, bestseller: true, photo: photo(photos.skewers, 300) },
        { name: 'Paneer tikka', description: 'Paneer, peppers and onion off the grill', price: 260, veg: true },
        { name: 'Grilled chicken legs (2)', description: 'With green chutney and onion salad', price: 290, veg: false, photo: photo(photos.chicken, 300) },
      ] },
    ],
  },
  {
    id: 'lakeside-seafood', name: 'Lakeside Seafood', cuisine: 'Seafood · Kerala', categories: ['seafood', 'kerala-meals'], area: 'Near Vagamon lake',
    photo: photo(photos.fishMeal), rating: 4.5, ratings: 302, prepMinutes: [35, 50], distanceKm: 2.4, pureVeg: false, costForTwo: 650, opens: 12, closes: 22,
    menu: [
      { title: 'Seafood', dishes: [
        { name: 'Fish thali', description: 'Fried fish, fish curry, rice, thoran and papadam', price: 280, veg: false, bestseller: true, photo: photo(photos.fishMeal, 300) },
        { name: 'Prawn roast', description: 'Dry roast with curry leaves and coconut slivers', price: 340, veg: false },
      ] },
    ],
  },
  {
    id: 'mist-bakes', name: 'Mist Bakes & Sweets', cuisine: 'Bakery · Desserts', categories: ['cakes', 'desserts', 'chai'], area: 'Vagamon town',
    photo: photo(photos.cake), rating: 4.8, ratings: 221, prepMinutes: [20, 35], distanceKm: 0.8, pureVeg: true, costForTwo: 300, opens: 9, closes: 21,
    menu: [
      { title: 'Cakes', dishes: [
        { name: 'Chocolate truffle cake (500 g)', description: 'For birthdays and anniversaries at your stay', price: 650, veg: true, bestseller: true, photo: photo(photos.cake, 300) },
      ] },
      { title: 'Sweets', dishes: [
        { name: 'Carrot halwa', description: 'Slow-cooked with ghee, cashew and raisins', price: 90, veg: true, photo: photo(photos.halwa, 300) },
        { name: 'Masala chai', description: 'Ginger and cardamom tea', price: 30, veg: true, photo: photo(photos.chai, 300) },
      ] },
    ],
  },
];

export const restaurantById = (id: string) => restaurants.find((item) => item.id === id) ?? null;

// Open now, by the clock in Vagamon.
export function openState(restaurant: Restaurant, now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }).format(now)) % 24;
  const open = hour >= restaurant.opens && hour < restaurant.closes;
  const at = (value: number) => `${value % 12 || 12} ${value < 12 || value === 24 ? 'am' : 'pm'}`;
  return { open, label: open ? `Open till ${at(restaurant.closes)}` : `Opens at ${at(restaurant.opens)}` };
}

// Matches a restaurant by its name, cuisine or any dish on its menu.
export function matchesSearch(restaurant: Restaurant, query: string) {
  const text = query.trim().toLowerCase();
  if (!text) return true;
  if (`${restaurant.name} ${restaurant.cuisine} ${restaurant.area}`.toLowerCase().includes(text)) return true;
  return restaurant.menu.some((section) => section.dishes.some((dish) => dish.name.toLowerCase().includes(text)));
}
