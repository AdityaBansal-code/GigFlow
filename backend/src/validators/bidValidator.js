import { body, param, validationResult } from 'express-validator';
import { BadRequestError } from '../utils/errors.js';

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new BadRequestError(errors.array().map(e => e.msg).join(', '));
  next();
};
export const validateCreateBid = [
  body('gigId').isString().bail().isMongoId().withMessage('Invalid Gig ID format'),
  body('message').isString().bail().trim().isLength({ min: 1, max: 3000 })
    .withMessage('Message must be 1-3000 characters'),
  body('price').custom(v => (typeof v === 'string' || typeof v === 'number') && v !== '' && Number.isFinite(Number(v)))
    .withMessage('Price must be a number').bail().isFloat({ min: 1, max: 1000000 }).toFloat()
    .withMessage('Price must be between 1 and 1000000'),
  validate,
];
export const validateGigIdParam = [param('gigId').isMongoId().withMessage('Invalid Gig ID format'), validate];
export const validateBidIdParam = [param('bidId').isMongoId().withMessage('Invalid Bid ID format'), validate];
