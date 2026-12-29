import { UnauthorizedError } from '../utils/errors.js';
import { verifyToken } from '../utils/jwt.js';
import User from '../models/User.js';

export const authenticate = async (req, res, next) => {
  const token = req.cookies.token;
  if (!token) return next(new UnauthorizedError('Authentication required. Please login.'));
  let decoded;
  try { decoded = verifyToken(token); }
  catch { return next(new UnauthorizedError('Invalid or expired session. Please login again.')); }
  try {
    const user = await User.findById(decoded.userId).select('-password');
    if (!user) return next(new UnauthorizedError('User not found. Please login again.'));
    req.user = user;
    next();
  } catch (error) { next(error); }
};
