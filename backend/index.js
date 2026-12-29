import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from './src/config/database.js';
import app from './src/app.js';
import Gig from './src/models/Gig.js';
import Bid from './src/models/Bid.js';
import User from './src/models/User.js';
import Review from './src/models/Review.js';

if (process.env.NODE_ENV !== 'test' && process.env.NODE_ENV !== 'demo') dotenv.config();
const PORT = process.env.PORT || 8000;

async function main() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24) {
    throw new Error('JWT_SECRET must be configured with at least 24 characters');
  }
  await connectDB();
  await Promise.all([Gig.init(), Bid.init(), User.init(), Review.init()]);
  const server = app.listen(PORT, process.env.HOST || '0.0.0.0', () => console.log('GigFlow API listening on port ' + PORT));
  const stop = () => server.close(async () => { await mongoose.disconnect(); process.exitCode = 0; });
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}
main().catch(async error => {
  console.error('Startup failed:', error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
});
