import { body, param, validationResult } from 'express-validator';
import { BadRequestError } from '../utils/errors.js';

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new BadRequestError(errors.array().map(e => e.msg).join(', '));
  next();
};

const fields = (optional = false) => [
  body('title')[optional ? 'optional' : 'exists']().bail().isString().bail().trim()
    .isLength({ min: 3, max: 120 }).withMessage('Title must be 3-120 characters'),
  body('description')[optional ? 'optional' : 'exists']().bail().isString().bail().trim()
    .isLength({ min: 10, max: 3000 }).withMessage('Description must be 10-3000 characters'),
  body('budget')[optional ? 'optional' : 'exists']().bail()
    .custom(v => (typeof v === 'string' || typeof v === 'number') && v !== '' && Number.isFinite(Number(v)))
    .withMessage('Budget must be a number').bail().isFloat({ min: 1, max: 1000000 })
    .withMessage('Budget must be between 1 and 1000000').toFloat(),
  body('category').optional().isString().bail()
    .isIn(['Web Dev','Design','Writing','Marketing','Data','Other']).withMessage('Invalid category'),
  body('difficulty').optional().isString().bail()
    .isIn(['Basic','Intermediate','Advanced']).withMessage('Invalid difficulty'),
  body('deadline').optional({ values: 'null' }).isString().bail().isISO8601({ strict: true })
    .withMessage('Deadline must be a valid ISO date').bail()
    .custom(value => new Date(value) > new Date()).withMessage('Deadline must be in the future'),
  validate,
];
export const validateCreateGig = fields();
export const validateUpdateGig = fields(true);
export const validateGigId = [param('id').isMongoId().withMessage('Invalid Gig ID format'), validate];
