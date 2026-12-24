const crypto = require('crypto');
const Session = require('../models/Session');
const jsonDb = require('./jsonDb');

const COOKIE_NAME = 'smart_pantry_session';
const SESSION_LENGTH_MS = 30 * 24 * 60 * 60 * 1000;

const isFallback = () => process.env.USE_JSON_DB !== 'false';

// Only a hash is stored, so a leaked database does not expose usable sessions
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production',
  path: '/'
});

const readToken = (req) => {
  const prefix = `${COOKIE_NAME}=`;
  const cookie = (req.headers.cookie || '').split(';').map(c => c.trim()).find(c => c.startsWith(prefix));
  return cookie ? cookie.slice(prefix.length) : null;
};

const startSession = async (res, userId) => {
  const token = crypto.randomBytes(32).toString('hex');
  const session = {
    tokenHash: hashToken(token),
    userId: String(userId),
    expiresAt: new Date(Date.now() + SESSION_LENGTH_MS)
  };
  if (isFallback()) {
    jsonDb.addSession(session);
  } else {
    await Session.create(session);
  }
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(), maxAge: SESSION_LENGTH_MS });
};

const getSessionUserId = async (req) => {
  const token = readToken(req);
  if (!token) return null;
  const tokenHash = hashToken(token);
  const session = isFallback() ? jsonDb.getSession(tokenHash) : await Session.findOne({ tokenHash });
  if (!session || new Date(session.expiresAt) <= new Date()) return null;
  return session.userId;
};

const endSession = async (req, res) => {
  const token = readToken(req);
  if (token) {
    const tokenHash = hashToken(token);
    if (isFallback()) {
      jsonDb.deleteSession(tokenHash);
    } else {
      await Session.deleteOne({ tokenHash });
    }
  }
  res.clearCookie(COOKIE_NAME, cookieOptions());
};

// Logs a user out everywhere
const endAllSessions = async (userId) => {
  if (isFallback()) {
    jsonDb.deleteUserSessions(String(userId));
  } else {
    await Session.deleteMany({ userId: String(userId) });
  }
};

module.exports = { startSession, getSessionUserId, endSession, endAllSessions };
