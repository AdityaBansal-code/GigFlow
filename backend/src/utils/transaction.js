import mongoose from 'mongoose';

// MongoDB replica set (including a single-node replica set in development)
// is required. Never fall back to partial writes on standalone servers.
export async function withTransaction(work) {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => work(session), {
      readConcern: { level: 'snapshot' },
      writeConcern: { w: 'majority' },
      readPreference: 'primary',
    });
  } finally {
    await session.endSession();
  }
}
