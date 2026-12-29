import mongoose from 'mongoose';

export default async function connectDB() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required');
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
      const hello = await mongoose.connection.db.admin().command({ hello: 1 });
      if (!hello.setName && hello.msg !== 'isdbgrid') {
        await mongoose.disconnect();
        throw new Error('GigFlow requires MongoDB replica set or sharded cluster for transactions');
      }
      console.log('MongoDB ready (transaction-capable)');
      return;
    } catch (error) {
      if (String(error.message).includes('requires MongoDB replica')) throw error;
      if (attempt === 3) throw new Error('Unable to connect to MongoDB');
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
    }
  }
}
