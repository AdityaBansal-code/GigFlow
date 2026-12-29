import mongoose from 'mongoose';

const bidSchema = new mongoose.Schema({
  gigId: { type: mongoose.Schema.Types.ObjectId, ref: 'Gig', required: true },
  freelancerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  message: { type: String, required: true, trim: true, maxlength: 3000 },
  price: { type: Number, required: true, min: 1, max: 1000000 },
  status: { type: String, enum: ['pending', 'hired', 'rejected', 'withdrawn'], default: 'pending' },
}, { timestamps: true });

bidSchema.index({ gigId: 1, freelancerId: 1 }, { unique: true });
bidSchema.index({ gigId: 1 });
bidSchema.index({ status: 1 });
// Database-level invariant even if another writer accidentally bypasses hiring service.
bidSchema.index({ gigId: 1, status: 1 }, {
  unique: true, partialFilterExpression: { status: 'hired' }, name: 'one_hired_bid_per_gig',
});
bidSchema.index({ freelancerId: 1, createdAt: -1 });
export default mongoose.model('Bid', bidSchema);
