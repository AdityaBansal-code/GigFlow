import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { errorHandler } from './middleware/errorHandler.js';
import { sanitizeInput, apiLimiter } from './middleware/security.js';
import { ForbiddenError } from './utils/errors.js';
import routes from './routes/index.js';

if (!['test','demo'].includes(process.env.NODE_ENV)) dotenv.config();

const app = express();
app.set('trust proxy', process.env.NODE_ENV === 'production' ? 1 : false);
app.disable('x-powered-by');

const allowedOrigins = new Set(
  (process.env.FRONTEND_URL || 'http://localhost:5173')
    .split(',').map(value => value.trim().replace(/\/$/, '')).filter(Boolean)
);
const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

// CORS alone does not prevent a cross-site form from changing state.
// Require a trusted Origin or the explicit same-origin API client header.
app.use((req, res, next) => {
  const origin = req.get('Origin');
  if (origin && !allowedOrigins.has(origin)) {
    return next(new ForbiddenError('This origin is not allowed'));
  }
  if (!safeMethods.has(req.method) && !origin && req.get('X-Requested-With') !== 'GigFlow') {
    return next(new ForbiddenError('An authorized request origin is required'));
  }
  next();
});
app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.has(origin));
  },
  credentials: true,
  allowedHeaders: ['Content-Type', 'X-Requested-With'],
}));
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(express.json({ limit: '32kb' }));
app.use(express.urlencoded({ extended: false, limit: '32kb' }));
app.use(cookieParser());
app.use(sanitizeInput);
app.use('/api', apiLimiter);
app.use('/api', routes);

app.get('/health', async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) throw new Error('Database unavailable');
    await mongoose.connection.db.admin().command({ ping: 1 }, { timeoutMS: 2000 });
    res.json({ status: 'OK', database: 'ready' });
  } catch {
    res.status(503).json({ status: 'unavailable', database: 'unavailable' });
  }
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});
app.use(errorHandler);
export default app;
