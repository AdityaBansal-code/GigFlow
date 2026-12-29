import { rateLimit } from 'express-rate-limit';

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 100,
  message: { success: false, message: 'Too many requests. Please try again later.' },
  standardHeaders: true, legacyHeaders: false,
});
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 5,
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' },
  skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false,
});
export const sanitizeInput = (req, res, next) => {
  // Never silently change passwords. Field validators handle type/range rules.
  for (const key of Object.keys(req.body || {})) {
    if (key !== 'password' && typeof req.body[key] === 'string') req.body[key] = req.body[key].trim();
  }
  for (const key of Object.keys(req.query || {})) {
    if (typeof req.query[key] === 'string') req.query[key] = req.query[key].trim();
  }
  next();
};
