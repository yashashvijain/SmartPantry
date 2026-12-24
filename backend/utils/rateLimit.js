const RateLimit = require('../models/RateLimit');

const localCounts = new Map();

// Counts one use of `key` and returns false once it passes `max` in the time window.
// MongoDB holds the counts online, where each request may reach a different server.
const withinLimit = async (key, max, windowMs) => {
  const window = Math.floor(Date.now() / windowMs);
  const windowKey = `${key}:${window}`;
  const expiresAt = new Date((window + 1) * windowMs);

  if (process.env.USE_JSON_DB !== 'false') {
    for (const [name, entry] of localCounts) {
      if (entry.expiresAt <= new Date()) localCounts.delete(name);
    }
    const count = (localCounts.get(windowKey)?.count || 0) + 1;
    localCounts.set(windowKey, { count, expiresAt });
    return count <= max;
  }

  const countUse = () => RateLimit.findOneAndUpdate(
    { key: windowKey },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
    { upsert: true, returnDocument: 'after' }
  );
  let entry;
  try {
    entry = await countUse();
  } catch (error) {
    if (error.code !== 11000) throw error;
    entry = await countUse(); // Another request created it at the same moment
  }
  return entry.count <= max;
};

// Vercel sets x-real-ip itself; anywhere else a visitor could make the header up
const clientIp = (req) => (process.env.VERCEL && req.headers['x-real-ip']) || req.socket.remoteAddress;

module.exports = { withinLimit, clientIp };
