// One spelling per account, so "You@Mail.com " and "you@mail.com" are the same user
const normalizeIdentity = (value) => {
  const text = value.trim().toLowerCase();
  return text.includes('@') ? text : text.replace(/[\s()-]/g, '');
};

const isEmail = (identity) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identity);
const isPhone = (identity) => /^\+?\d{7,15}$/.test(identity);

module.exports = { normalizeIdentity, isEmail, isPhone };
