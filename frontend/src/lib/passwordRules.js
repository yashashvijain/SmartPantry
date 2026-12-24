// Keep in step with backend/utils/passwordRules.js, which enforces these rules
export const PASSWORD_RULES = [
  { label: 'At least 8 characters', test: (password) => password.length >= 8 },
  { label: 'A capital letter (A-Z)', test: (password) => /\p{Lu}/u.test(password) },
  { label: 'A small letter (a-z)', test: (password) => /\p{Ll}/u.test(password) },
  { label: 'A number (0-9)', test: (password) => /\d/.test(password) },
  { label: 'A special symbol (! @ # $ % &)', test: (password) => /[^\p{L}\p{N}\s]/u.test(password) }
];

export const isStrongPassword = (password) => PASSWORD_RULES.every(rule => rule.test(password));
