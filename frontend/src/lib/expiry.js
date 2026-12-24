import { isProduce } from './shelfLife';

const DAY_MS = 24 * 60 * 60 * 1000;

const startOfDay = (date) => {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  return day;
};

// Whole calendar days from today; negative once expired
export const daysUntil = (date) => Math.round((startOfDay(date) - startOfDay(new Date())) / DAY_MS);

// Fresh produce has no expiry date, only a time it stays good
export const describeDays = (days, category) => {
  if (isProduce(category)) {
    if (days < 0) return 'Past its best';
    if (days === 0) return 'Use today';
    if (days === 1) return 'Use by tomorrow';
    return `Good for ${days} days`;
  }
  if (days < 0) return 'Expired';
  if (days === 0) return 'Expires today';
  if (days === 1) return 'Expires tomorrow';
  return `${days} days left`;
};

// Share of an item's shelf life still left, from 0 to 1
export const freshness = (item) => {
  const stocked = startOfDay(item.createdAt || new Date());
  const lifetime = Math.max(startOfDay(item.expirationDate) - stocked, DAY_MS);
  const left = startOfDay(item.expirationDate) - startOfDay(new Date());
  return Math.min(1, Math.max(0, left / lifetime));
};
