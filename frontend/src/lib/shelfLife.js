export const PRODUCE_CATEGORY = 'Fruits & Vegetables';
export const LIQUID_CATEGORY = 'Milk, Juice & Liquids';

// Items saved before the category was renamed still say "Produce"
export const isProduce = (category) => category === PRODUCE_CATEGORY || category === 'Produce';

// Items saved before the category was renamed still say "Beverages"
export const isLiquid = (category) => category === LIQUID_CATEGORY || category === 'Beverages';

// Rough number of days whole, fresh produce keeps when stored the usual way.
// These are starting points for the form; the user can always change them.
const PRODUCE_KEEPS_FOR = {
  2: ['raspberry', 'blackberry', 'fig', 'anjeer'],
  3: ['strawberry', 'okra', 'bhindi', 'lady finger', 'corn', 'methi', 'fenugreek'],
  4: ['banana', 'kela', 'spinach', 'palak', 'peach', 'apricot', 'avocado', 'guava', 'amrud', 'pineapple', 'chikoo', 'sapota', 'pea', 'matar', 'asparagus', 'karela', 'bitter gourd'],
  5: ['mango', 'aam', 'papaya', 'melon', 'plum', 'cherry', 'lychee', 'litchi', 'jackfruit', 'kale', 'coriander', 'dhania', 'mint', 'pudina', 'parsley', 'basil', 'broccoli', 'mushroom', 'brinjal', 'baingan', 'eggplant', 'aubergine', 'zucchini', 'courgette'],
  6: ['tomato', 'tamatar', 'lettuce', 'bean'],
  7: ['blueberry', 'grape', 'angoor', 'kiwi', 'pear', 'watermelon', 'cucumber', 'kheera', 'cauliflower', 'gobi', 'spring onion', 'gourd', 'lauki'],
  10: ['capsicum', 'bell pepper', 'shimla mirch', 'chilli', 'chili', 'mirchi', 'radish', 'mooli', 'leek', 'curry leaf', 'curry leaves'],
  14: ['mandarin', 'tangerine', 'clementine', 'beetroot', 'beet', 'celery', 'sweet potato', 'coconut'],
  21: ['orange', 'mosambi', 'lemon', 'nimbu', 'lime', 'grapefruit', 'carrot', 'gajar', 'potato', 'aloo', 'ginger', 'adrak'],
  28: ['apple', 'seb'],
  30: ['onion', 'pyaz', 'cabbage', 'patta gobi', 'pumpkin', 'kaddu', 'pomegranate', 'anar'],
  60: ['garlic', 'lehsun']
};

// The same for liquids, once opened or when homemade, kept in the fridge
const LIQUID_KEEPS_FOR = {
  1: ['smoothie', 'sugarcane juice', 'ganne ka ras'],
  2: ['buttermilk', 'chaas', 'chhaas', 'chaach', 'mattha', 'lassi', 'milkshake', 'shake', 'coconut water', 'nariyal pani', 'lemonade', 'nimbu pani', 'shikanji', 'jaljeera', 'aam panna'],
  3: ['milk', 'doodh', 'juice', 'soup', 'stock', 'broth', 'iced tea', 'cold coffee', 'soda', 'cola', 'soft drink', 'coconut milk'],
  5: ['cream', 'soy milk', 'soya milk', 'almond milk', 'oat milk'],
  30: ['syrup', 'sharbat', 'squash'],
  90: ['oil', 'ghee', 'soy sauce', 'soya sauce'],
  180: ['honey', 'shahad'],
  365: ['vinegar', 'sirka']
};

// Longest names first, so "sweet potato" wins over "potato"
const buildMatchers = (keepsFor) => Object.entries(keepsFor)
  .flatMap(([days, names]) => names.map((name) => ({ name, days: Number(days) })))
  .sort((a, b) => b.name.length - a.name.length)
  .map(({ name, days }) => {
    const stem = name.endsWith('y') ? `${name.slice(0, -1)}(y|ies)` : `${name}(s|es)?`;
    return { days, pattern: new RegExp(`\\b${stem}\\b`, 'i') };
  });

const PRODUCE = { matchers: buildMatchers(PRODUCE_KEEPS_FOR), defaultDays: 5 };
const LIQUIDS = { matchers: buildMatchers(LIQUID_KEEPS_FOR), defaultDays: 3 };

export const suggestDays = (name, category) => {
  const { matchers, defaultDays } = isLiquid(category) ? LIQUIDS : PRODUCE;
  const match = matchers.find(({ pattern }) => pattern.test(name));
  return { days: match ? match.days : defaultDays, isKnown: Boolean(match) };
};

export const dateAfterDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

// The same yyyy-mm-dd text a date input gives, in local time
export const toDateInputValue = (date) =>
  [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
