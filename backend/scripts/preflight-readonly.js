import mongoose from 'mongoose';

// Native driver only: importing models or application startup could create indexes.
// No dotenv, no logging URI/account/user data, no writes.
const uri = process.env.GIGFLOW_PREFLIGHT_URI;
const remoteConfirmed = process.argv.includes('--allow-remote-read-only');
if (!uri || (!uri.startsWith('mongodb://127.0.0.1:27019/') && !remoteConfirmed)) {
  console.error('Set GIGFLOW_PREFLIGHT_URI explicitly. Remote checks require --allow-remote-read-only and a read-only database account.');
  process.exit(2);
}
const client = new mongoose.mongo.MongoClient(uri, {
  serverSelectionTimeoutMS: 7000, connectTimeoutMS: 7000,
  appName: 'gigflow-readonly-preflight',
});
try {
  await client.connect();
  const db = client.db();
  if (!db.databaseName || db.databaseName === 'test' || ['admin','local','config'].includes(db.databaseName)) {
    throw new Error('Explicit application database required');
  }
  const hello = await db.admin().command({ hello: 1 });
  const options = { maxTimeMS: 15000 };
  const bids = db.collection('bids');
  const gigs = db.collection('gigs');
  const count = async (collection, pipeline) =>
    (await collection.aggregate([...pipeline, { $count: 'n' }], options).toArray())[0]?.n ?? 0;
  const duplicates = await count(bids, [
    { $match: { status: 'hired' } }, { $group: { _id: '$gigId', n: { $sum: 1 } } },
    { $match: { n: { $gt: 1 } } },
  ]);
  const assignedWithoutHire = await count(gigs, [
    { $match: { status: 'assigned' } },
    { $lookup: { from: 'bids', localField: '_id', foreignField: 'gigId', as: 'bids' } },
    { $match: { 'bids.status': { $ne: 'hired' } } },
  ]);
  const hiredOnUnassigned = await count(bids, [
    { $match: { status: 'hired' } },
    { $lookup: { from: 'gigs', localField: 'gigId', foreignField: '_id', as: 'gig' } },
    { $match: { 'gig.status': { $ne: 'assigned' } } },
  ]);
  const pendingOnClosed = await count(bids, [
    { $match: { status: 'pending' } },
    { $lookup: { from: 'gigs', localField: 'gigId', foreignField: '_id', as: 'gig' } },
    { $match: { 'gig.status': { $in: ['assigned','cancelled'] } } },
  ]);
  const orphanBids = await count(bids, [
    { $lookup: { from: 'gigs', localField: 'gigId', foreignField: '_id', as: 'gig' } },
    { $match: { gig: { $size: 0 } } },
  ]);
  let indexes = [];
  try { indexes = await bids.listIndexes(options).toArray(); }
  catch (error) { if (error.code !== 26) throw error; }
  const expectedIndex = indexes.find(index => index.name === 'one_hired_bid_per_gig');
  const namedIndexMatches = !expectedIndex || (
    expectedIndex.unique === true && expectedIndex.key.gigId === 1 &&
    expectedIndex.key.status === 1 && expectedIndex.partialFilterExpression?.status === 'hired'
  );
  const transactionCapable = Boolean(hello.setName || hello.msg === 'isdbgrid') &&
    Number.isInteger(hello.logicalSessionTimeoutMinutes);
  const report = {
    transactionCapable, duplicateHiredGigGroups: duplicates,
    assignedWithoutHire, hiredOnUnassigned, pendingOnClosed, orphanBids,
    oneHiredIndex: expectedIndex ? (namedIndexMatches ? 'present-expected-shape' : 'present-conflicting-shape') : 'not-created-yet',
  };
  console.log(JSON.stringify(report, null, 2));
  if (!transactionCapable || duplicates || assignedWithoutHire || hiredOnUnassigned ||
      pendingOnClosed || orphanBids || !namedIndexMatches) process.exitCode = 2;
} catch {
  console.error('Preflight could not be completed; check explicit database, read-only permissions and connectivity. No write performed.');
  process.exitCode = 1;
} finally {
  await client.close();
}
