import { asyncHandler } from '../utils/asyncHandler.js';
import { successResponse } from '../utils/response.js';
import { NotFoundError, ForbiddenError, ConflictError } from '../utils/errors.js';
import { withTransaction } from '../utils/transaction.js';
import Bid from '../models/Bid.js';
import Gig from '../models/Gig.js';

export const createBid = asyncHandler(async (req, res) => {
  const { gigId, message, price } = req.body;
  const freelancerId = req.user._id;

  const bidId = await withTransaction(async session => {
    const gig = await Gig.findById(gigId).session(session);
    if (!gig) throw new NotFoundError('Gig not found');
    if (gig.status !== 'open' || (gig.deadline && gig.deadline <= new Date())) throw new ConflictError('Cannot bid on a gig that is not open');
    if (gig.ownerId.equals(freelancerId)) throw new ForbiddenError('You cannot bid on your own gig');
    if (await Bid.exists({ gigId, freelancerId }).session(session)) {
      throw new ConflictError('You have already placed a bid on this gig');
    }
    // Claim a revision on the gig inside the transaction; a concurrent hire/cancel
    // cannot race between the open-state check and insertion of this bid.
    const open = await Gig.findOneAndUpdate(
      { _id: gigId, status: 'open' },
      { $inc: { revision: 1 } },
      { session, returnDocument: 'after' }
    );
    if (!open) throw new ConflictError('Cannot bid on a gig that is not open');
    const [bid] = await Bid.create([{ gigId, freelancerId, message, price, status: 'pending' }], { session });
    return bid._id;
  });
  const bid = await Bid.findById(bidId).populate('freelancerId', 'name profilePhoto avgRating');
  successResponse(res, 201, bid, 'Bid created successfully');
});

export const getBidsByGig = asyncHandler(async (req, res) => {
  const gig = await Gig.findById(req.params.gigId);
  if (!gig) throw new NotFoundError('Gig not found');
  if (!gig.ownerId.equals(req.user._id)) throw new ForbiddenError('You are not authorized to view bids for this gig');
  const bids = await Bid.find({ gigId: gig._id })
    .populate('freelancerId', 'name profilePhoto avgRating')
    .sort({ createdAt: -1 });
  successResponse(res, 200, bids);
});

export const withdrawBid = asyncHandler(async (req, res) => {
  const { bidId } = req.params;
  const freelancerId = req.user._id;
  const bid = await Bid.findById(bidId);
  if (!bid) throw new NotFoundError('Bid not found');
  if (!bid.freelancerId.equals(freelancerId)) throw new ForbiddenError('You are not authorized to withdraw this bid');
  const withdrawn = await Bid.findOneAndUpdate(
    { _id: bidId, freelancerId, status: 'pending' },
    { $set: { status: 'withdrawn' } },
    { returnDocument: 'after' }
  ).populate('freelancerId', 'name profilePhoto avgRating');
  if (!withdrawn) throw new ConflictError('Only a pending bid can be withdrawn');
  successResponse(res, 200, withdrawn, 'Bid withdrawn successfully');
});

export const getMyBid = asyncHandler(async (req, res) => {
  const bid = await Bid.findOne({ gigId: req.params.gigId, freelancerId: req.user._id });
  successResponse(res, 200, bid);
});
