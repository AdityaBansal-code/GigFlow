import { asyncHandler } from '../utils/asyncHandler.js';
import { successResponse } from '../utils/response.js';
import { NotFoundError, ForbiddenError, ConflictError, BadRequestError } from '../utils/errors.js';
import { withTransaction } from '../utils/transaction.js';
import Review from '../models/Review.js';
import Bid from '../models/Bid.js';
import Gig from '../models/Gig.js';
import User from '../models/User.js';

export const submitReview = asyncHandler(async (req, res) => {
  const { gigId, bidId, rating, comment } = req.body;
  const reviewerId = req.user._id;
  const reviewId = await withTransaction(async session => {
    const gig = await Gig.findById(gigId).session(session);
    if (!gig) throw new NotFoundError('Gig not found');
    if (!gig.ownerId.equals(reviewerId)) throw new ForbiddenError('Only the gig owner can submit a review');
    const bid = await Bid.findById(bidId).session(session);
    if (!bid) throw new NotFoundError('Bid not found');
    if (bid.status !== 'hired' || !bid.gigId.equals(gig._id)) throw new BadRequestError('Review requires a hired bid for this gig');
    if (await Review.exists({ gigId, bidId, reviewerId }).session(session)) throw new ConflictError('You have already reviewed this bid');
    const [review] = await Review.create([{ gigId, bidId, reviewerId, revieweeId: bid.freelancerId, rating, comment: comment || '' }], { session });
    const [stats] = await Review.aggregate([
      { $match: { revieweeId: bid.freelancerId } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]).session(session);
    const updated = await User.updateOne({ _id: bid.freelancerId }, {
      $set: { avgRating: Math.round(stats.avg * 10) / 10, totalReviews: stats.count },
    }, { session });
    if (!updated.matchedCount) throw new NotFoundError('Freelancer not found');
    return review._id;
  });
  const review = await Review.findById(reviewId)
    .populate('reviewerId', 'name profilePhoto')
    .populate('revieweeId', 'name profilePhoto');
  successResponse(res, 201, review, 'Review submitted successfully');
});

export const getReviewsForUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  if (!await User.exists({ _id: userId })) throw new NotFoundError('User not found');
  const reviews = await Review.find({ revieweeId: userId })
    .populate('reviewerId', 'name profilePhoto').populate('gigId', 'title')
    .sort({ createdAt: -1 }).limit(50);
  successResponse(res, 200, reviews);
});

export const getReviewsForGig = asyncHandler(async (req, res) => {
  const { gigId } = req.params;
  if (!await Gig.exists({ _id: gigId })) throw new NotFoundError('Gig not found');
  const reviews = await Review.find({ gigId })
    .populate('reviewerId', 'name profilePhoto').populate('revieweeId', 'name profilePhoto')
    .sort({ createdAt: -1 }).limit(50);
  successResponse(res, 200, reviews);
});
