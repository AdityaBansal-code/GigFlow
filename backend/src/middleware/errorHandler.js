import { errorResponse } from '../utils/response.js';

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.code === 11000) return errorResponse(res, 409, 'This record or action already exists');
  if (err.name === 'CastError') return errorResponse(res, 400, 'Invalid resource identifier');
  if (err.name === 'ValidationError') return errorResponse(res, 400, Object.values(err.errors).map(e => e.message).join(', '));
  if (err.type === 'entity.too.large') return errorResponse(res, 413, 'Request payload is too large');
  if (err.type === 'entity.parse.failed') return errorResponse(res, 400, 'Invalid request body');
  if (err.isOperational) return errorResponse(res, err.statusCode, err.message);
  // Unexpected DB/internal errors must not leak database internals to clients.
  if (process.env.NODE_ENV !== 'test') console.error('Request failed:', err.name, err.message);
  errorResponse(res, 500, 'Something went wrong. Please try again.');
};
