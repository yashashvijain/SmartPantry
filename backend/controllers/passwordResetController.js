const crypto = require('crypto');
const jsonDb = require('../utils/jsonDb');
const User = require('../models/User');
const PasswordReset = require('../models/PasswordReset');
const { hashPassword, verifyPassword } = require('../utils/passwords');
const { passwordProblem } = require('../utils/passwordRules');
const { normalizeIdentity, isEmail } = require('../utils/identity');
const { startSession, endAllSessions } = require('../utils/sessions');
const { isMailConfigured, sendResetCode } = require('../utils/mailer');
const { publicUser, isFilledString } = require('./userController');
const { withinLimit, clientIp } = require('../utils/rateLimit');

const CODE_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const RESEND_SECONDS = 60;
const MAX_CODES_PER_HOUR = 5;
const HOUR_MS = 60 * 60 * 1000;

const isFallback = () => process.env.USE_JSON_DB !== 'false';

const findUser = (emailOrPhone) =>
  isFallback() ? jsonDb.getUserByEmailOrPhone(emailOrPhone) : User.findOne({ emailOrPhone });

// Limits how often a code can be requested for one address. This caps both
// mailbox flooding and the number of guesses an attacker can buy with new codes.
// Unknown addresses count too, so the limit does not reveal who has an account.
const requestTimes = new Map();

const secondsUntilAllowed = (address) => {
  const now = Date.now();
  for (const [key, times] of requestTimes) {
    const recent = times.filter(time => now - time < HOUR_MS);
    if (recent.length > 0) requestTimes.set(key, recent);
    else requestTimes.delete(key);
  }
  const times = requestTimes.get(address) || [];
  if (times.length >= MAX_CODES_PER_HOUR) return Math.ceil((times[0] + HOUR_MS - now) / 1000);
  const last = times[times.length - 1];
  return last ? Math.max(0, Math.ceil((last + RESEND_SECONDS * 1000 - now) / 1000)) : 0;
};

// @desc    Email a one-time code for choosing a new password
// @route   POST /api/users/forgot-password
// @access  Public
exports.forgotPassword = async (req, res) => {
  const address = isFilledString(req.body.emailOrPhone) ? normalizeIdentity(req.body.emailOrPhone) : '';
  if (!isEmail(address)) {
    return res.status(400).json({ success: false, error: 'Enter the email address on your account. Codes cannot be sent to phone numbers.' });
  }

  const mailConfigured = isMailConfigured();
  if (!mailConfigured && process.env.NODE_ENV === 'production') {
    return res.status(503).json({ success: false, error: 'Email is not set up on this server, so codes cannot be sent.' });
  }

  const wait = secondsUntilAllowed(address);
  if (wait > 0) {
    const waitText = wait > 90 ? `${Math.ceil(wait / 60)} minutes` : `${wait} seconds`;
    return res.status(429).json({ success: false, error: `Please wait ${waitText} before asking for another code.` });
  }
  requestTimes.set(address, [...(requestTimes.get(address) || []), Date.now()]);

  try {
    // Shared between servers online, where the times above are only known to one of them
    const isAllowed = await withinLimit(`reset:${address}`, MAX_CODES_PER_HOUR, HOUR_MS)
      && await withinLimit(`reset-ip:${clientIp(req)}`, 20, HOUR_MS);
    if (!isAllowed) {
      return res.status(429).json({ success: false, error: 'Too many codes requested. Please try again in an hour.' });
    }

    const user = await findUser(address);
    if (user) {
      const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
      const reset = {
        userId: String(user._id),
        codeHash: await hashPassword(code),
        attempts: 0,
        expiresAt: new Date(Date.now() + CODE_MINUTES * 60 * 1000)
      };
      if (isFallback()) {
        jsonDb.saveReset(reset);
      } else {
        await PasswordReset.replaceOne({ userId: reset.userId }, reset, { upsert: true });
      }

      if (mailConfigured) {
        await sendResetCode(user.emailOrPhone, code, CODE_MINUTES);
      } else {
        // Development only: production without email is refused above
        console.log(`🔑 Email is not set up. One-time code for ${user.emailOrPhone}: ${code}`);
      }
    }

    res.status(200).json({ success: true, data: { emailed: mailConfigured, resendSeconds: RESEND_SECONDS } });
  } catch (error) {
    console.error('Forgot Password Error:', error.message);
    res.status(502).json({ success: false, error: 'The code could not be sent. Please try again in a minute.' });
  }
};

// Counts the attempt before checking it, so parallel guesses cannot get extra tries
const takeAttempt = (userId) => {
  if (isFallback()) return jsonDb.takeResetAttempt(userId, MAX_ATTEMPTS);
  return PasswordReset.findOneAndUpdate(
    { userId, attempts: { $lt: MAX_ATTEMPTS }, expiresAt: { $gt: new Date() } },
    { $inc: { attempts: 1 } }
  );
};

// True only for the one request that uses the code up
const consumeReset = async (userId, codeHash) => {
  if (isFallback()) return jsonDb.deleteReset(userId, codeHash);
  const { deletedCount } = await PasswordReset.deleteOne({ userId, codeHash });
  return deletedCount === 1;
};

// @desc    Set a new password with an emailed code, then log the user in
// @route   POST /api/users/reset-password
// @access  Public
exports.resetPassword = async (req, res) => {
  const { emailOrPhone, code, password } = req.body;
  if (![emailOrPhone, code, password].every(isFilledString)) {
    return res.status(400).json({ success: false, error: 'Please enter the code and a new password.' });
  }
  const problem = passwordProblem(password);
  if (problem) {
    return res.status(400).json({ success: false, error: problem });
  }

  try {
    const user = await findUser(normalizeIdentity(emailOrPhone));
    const reset = user && await takeAttempt(String(user._id));
    const isValid = reset
      && await verifyPassword(code.trim(), reset.codeHash)
      && await consumeReset(reset.userId, reset.codeHash);
    if (!isValid) {
      return res.status(400).json({ success: false, error: 'That code is wrong or has expired. Check it, or ask for a new one.' });
    }

    const passwordHash = await hashPassword(password);
    if (isFallback()) {
      jsonDb.updatePasswordHash(user._id, passwordHash);
    } else {
      await User.updateOne({ _id: user._id }, { passwordHash });
    }

    // Anyone still logged in with the old password is logged out
    await endAllSessions(user._id);
    await startSession(res, user._id);
    res.status(200).json({ success: true, data: publicUser(user) });
  } catch (error) {
    console.error('Reset Password Error:', error);
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};
