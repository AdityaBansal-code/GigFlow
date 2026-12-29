import { body, validationResult } from 'express-validator';
import { BadRequestError } from '../utils/errors.js';

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new BadRequestError(errors.array().map(e => e.msg).join(', '));
  next();
};
const email = () => body('email').isString().bail().trim().isEmail().withMessage('Please provide a valid email')
  .normalizeEmail();
const password = () => body('password').isString().bail().custom(value => Buffer.byteLength(value, 'utf8') <= 72)
  .withMessage('Password must be at most 72 bytes');
export const validateRegister = [
  body('name').isString().bail().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  email(),
  password().isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  validate,
];
// Account-specific byte handling occurs in comparePassword; old hashes keep their historical behavior.
export const validateLogin = [email(), body('password').isString().bail().notEmpty().withMessage('Password is required'), validate];
