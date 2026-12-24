// Keep in step with frontend/src/lib/passwordRules.js, which shows these rules to the user
const PASSWORD_RULES = [
  { label: 'at least 8 characters', test: (password) => password.length >= 8 },
  { label: 'a capital letter', test: (password) => /\p{Lu}/u.test(password) },
  { label: 'a small letter', test: (password) => /\p{Ll}/u.test(password) },
  { label: 'a number', test: (password) => /\d/.test(password) },
  { label: 'a special symbol', test: (password) => /[^\p{L}\p{N}\s]/u.test(password) }
];

// Returns a message naming everything that is missing, or null if the password is fine
const passwordProblem = (password) => {
  const missing = PASSWORD_RULES.filter(rule => !rule.test(password)).map(rule => rule.label);
  return missing.length > 0 ? `Password still needs: ${missing.join(', ')}.` : null;
};

module.exports = { passwordProblem };
