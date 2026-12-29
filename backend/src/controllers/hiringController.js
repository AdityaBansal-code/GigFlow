import { asyncHandler } from '../utils/asyncHandler.js';
import { successResponse } from '../utils/response.js';
import { NotFoundError, ForbiddenError, ConflictError } from '../utils/errors.js';
import { withTransaction } from '../utils/transaction.js';
import Bid from '../models/Bid.js';
import Gig from '../models/Gig.js';

export const hireFreelancer = asyncHandler(async (req, res) => {
  const { bidId } = req.params;
  const selected = await withTransaction(async session => {
    const bid = await Bid.findById(bidId).session(session);
    if (!bid) throw new NotFoundError('Bid not found');
    const gig = await Gig.findById(bid.gigId).session(session);
    if (!gig) throw new NotFoundError('Gig not found');
    if (!gig.ownerId.equals(req.user._id)) throw new ForbiddenError('You are not authorized to hire for this gig');
    if (gig.status !== 'open' || bid.status !== 'pending' || (gig.deadline && gig.deadline <= new Date())) {
      throw new ConflictError('This gig or bid is no longer available');
    }

    // The gig is the serialization point shared by bidding, editing and cancellation.
    // A competing transaction retries against the newly committed state.
    const claimed = await Gig.findOneAndUpdate(
      { _id: gig._id, ownerId: req.user._id, status: 'open' },
      { $set: { status: 'assigned' }, $inc: { revision: 1 } },
      { returnDocument: 'after', session }
    );
    if (!claimed) throw new ConflictError('This gig has already changed');
    const hired = await Bid.findOneAndUpdate(
      { _id: bid._id, gigId: gig._id, status: 'pending' },
      { $set: { status: 'hired' } },
      { returnDocument: 'after', session }
    );
    if (!hired) throw new ConflictError('This bid is no longer pending');
    await Bid.updateMany(
      { gigId: gig._id, _id: { $ne: bid._id }, status: 'pending' },
      { $set: { status: 'rejected' } },
      { session }
    );
    return { bidId: hired._id, gigId: claimed._id };
  });
  const bid = await Bid.findById(selected.bidId)
    .populate('freelancerId', 'name profilePhoto avgRating')
    .populate('gigId');
  successResponse(res, 200, { bid, gig: bid.gigId }, 'Freelancer hired successfully');
});
