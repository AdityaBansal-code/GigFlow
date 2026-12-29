import { asyncHandler } from '../utils/asyncHandler.js';
import { successResponse } from '../utils/response.js';
import { ConflictError, UnauthorizedError } from '../utils/errors.js';
import { generateToken } from '../utils/jwt.js';
import User from '../models/User.js';

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.COOKIE_SAME_SITE || (process.env.NODE_ENV === 'production' ? 'none' : 'lax'),
    path: '/',
  };
}
function signIn(res, user) {
  res.cookie('token', generateToken(user._id), {
    ...cookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.set('Cache-Control', 'no-store');
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.exists({ email })) throw new ConflictError('Email already exists');
  const user = await User.create({ name, email, password, passwordMode: 'exact' });
  signIn(res, user);
  successResponse(res, 201, { user }, 'User registered successfully');
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password +passwordMode');
  if (!user || !await user.comparePassword(password)) {
    throw new UnauthorizedError('Invalid email or password');
  }
  signIn(res, user);
  user.password = undefined;
  successResponse(res, 200, { user }, 'Login successful');
});

export const getMe = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store');
  successResponse(res, 200, req.user);
});

export const logout = asyncHandler(async (req, res) => {
  // Preserve matching attributes so browsers actually remove the cookie.
  res.clearCookie('token', cookieOptions());
  res.set('Cache-Control', 'no-store');
  successResponse(res, 200, null, 'Logged out successfully');
});
