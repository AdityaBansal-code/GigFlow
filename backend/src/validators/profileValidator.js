import { body, param, validationResult } from 'express-validator';
import { BadRequestError } from '../utils/errors.js';
const validate = (req,res,next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) throw new BadRequestError(errors.array().map(e=>e.msg).join(', '));
  next();
};
const optionalUrl = key => body(key).optional({ values:'null' }).isString().bail()
  .custom(value => value === '' || (/^https?:\/\//i.test(value) && value.length <= 1000))
  .withMessage('Use a valid HTTP or HTTPS URL').bail()
  .custom(value => { if(value === '') return true; try { const url=new URL(value); return !!url.hostname && !url.username && !url.password; } catch { return false; } })
  .withMessage('Use a valid HTTP or HTTPS URL');
export const validateUpdateProfile = [
  body('bio').optional().isString().bail().trim().isLength({ max:500 }).withMessage('Bio cannot exceed 500 characters'),
  body('skills').optional().isArray({ max:20 }).bail()
    .custom(skills=>skills.every(s=>typeof s==='string' && s.trim().length>0 && s.length<=50)).withMessage('Provide up to 20 skills of at most 50 characters'),
  optionalUrl('portfolio'), optionalUrl('profilePhoto'), validate,
];
export const validateUserIdParam = [param('userId').isMongoId().withMessage('Invalid User ID format'), validate];
