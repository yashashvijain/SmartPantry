const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);

const COST = 2 ** 17;
const BLOCK_SIZE = 8;
const KEY_LENGTH = 32;
const MAX_MEMORY = 256 * 1024 * 1024;

const derive = (password, salt, cost) =>
  scrypt(password, salt, KEY_LENGTH, { N: cost, r: BLOCK_SIZE, p: 1, maxmem: MAX_MEMORY });

// Stored as scrypt$cost$salt$hash
const hashPassword = async (password) => {
  const salt = crypto.randomBytes(16);
  const hash = await derive(password, salt, COST);
  return ['scrypt', COST, salt.toString('hex'), hash.toString('hex')].join('$');
};

// Accounts created before scrypt was added hold a bare SHA-256 hash
const isLegacyHash = (stored) => !stored.startsWith('scrypt$');

const verifyPassword = async (password, stored) => {
  let expected;
  let actual;
  if (isLegacyHash(stored)) {
    expected = Buffer.from(stored, 'hex');
    actual = crypto.createHash('sha256').update(password).digest();
  } else {
    const [, cost, salt, hash] = stored.split('$');
    expected = Buffer.from(hash, 'hex');
    actual = await derive(password, Buffer.from(salt, 'hex'), Number(cost));
  }
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
};

module.exports = { hashPassword, verifyPassword, isLegacyHash };
