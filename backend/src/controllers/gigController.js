import { asyncHandler } from '../utils/asyncHandler.js';
import { successResponse } from '../utils/response.js';
import { NotFoundError, ForbiddenError, ConflictError, BadRequestError } from '../utils/errors.js';
import { withTransaction } from '../utils/transaction.js';
import Gig from '../models/Gig.js';
import Bid from '../models/Bid.js';

const categories = ['Web Dev', 'Design', 'Writing', 'Marketing', 'Data', 'Other'];
const difficulties = ['Basic', 'Intermediate', 'Advanced'];
const sorts = { latest: { createdAt: -1, _id: -1 }, budgetAsc: { budget: 1, _id: 1 }, budgetDesc: { budget: -1, _id: -1 }, deadlineAsc: { deadline: 1, _id: 1 } };
const publicOwner = 'name profilePhoto avgRating totalReviews';
const escapeRegex = value => value.replace(/[.*+?^$(){}|\[\]\\]/g, '\\$&');
const dateExpired = gig => gig.deadline && gig.deadline <= new Date();

function boundedInt(value, fallback, max, label) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value) || +value < 1 || +value > max) {
    throw new BadRequestError(label + ' must be an integer between 1 and ' + max);
  }
  return +value;
}
function optionalEnum(value, values, label) {
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string' || !values.includes(value)) throw new BadRequestError('Invalid ' + label);
  return value;
}

export const getAllGigs = asyncHandler(async (req, res) => {
  const { search, category, difficulty, sortBy } = req.query;
  const page = boundedInt(req.query.page, 1, 1000, 'Page');
  const limit = boundedInt(req.query.limit, 12, 50, 'Limit');
  if (search !== undefined && (typeof search !== 'string' || search.length > 100)) {
    throw new BadRequestError('Search must be text of at most 100 characters');
  }
  const filter = { status: 'open', $or: [{ deadline: null }, { deadline: { $gt: new Date() } }] };
  if (search?.trim()) filter.title = { $regex: escapeRegex(search.trim()), $options: 'i' };
  const cat = optionalEnum(category, categories, 'category');
  const diff = optionalEnum(difficulty, difficulties, 'difficulty');
  const key = optionalEnum(sortBy, Object.keys(sorts), 'sort');
  if (cat) filter.category = cat;
  if (diff) filter.difficulty = diff;
  const offset = (page - 1) * limit;
  const list = key === 'deadlineAsc'
    ? Gig.aggregate([
      { $match: filter },
      { $addFields: { _sortDeadline: { $ifNull: ['$deadline', new Date('9999-12-31T00:00:00Z')] } } },
      { $sort: { _sortDeadline: 1, _id: 1 } },
      { $skip: offset }, { $limit: limit },
      { $project: { _sortDeadline: 0, revision: 0 } },
    ]).then(rows => Gig.populate(rows, { path: 'ownerId', select: publicOwner }))
    : Gig.find(filter).populate('ownerId', publicOwner).sort(sorts[key || 'latest']).skip(offset).limit(limit);
  const [gigs, total] = await Promise.all([list, Gig.countDocuments(filter)]);
  res.json({ success: true, data: gigs, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } });
});

function gigFields(body) {
  const fields = {};
  for (const key of ['title', 'description', 'budget', 'category', 'deadline', 'difficulty']) {
    if (body[key] !== undefined) fields[key] = body[key];
  }
  return fields;
}

export const createGig = asyncHandler(async (req, res) => {
  const gig = await Gig.create({ ...gigFields(req.body), ownerId: req.user._id });
  await gig.populate('ownerId', publicOwner);
  successResponse(res, 201, gig, 'Gig created successfully');
});

export const getGigById = asyncHandler(async (req, res) => {
  const gig = await Gig.findById(req.params.id).populate('ownerId', publicOwner);
  if (!gig) throw new NotFoundError('Gig not found');
  const data = gig.toObject();
  data.acceptingBids = gig.status === 'open' && !dateExpired(gig);
  successResponse(res, 200, data);
});

export const updateGig = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const gig = await Gig.findById(id);
  if (!gig) throw new NotFoundError('Gig not found');
  if (!gig.ownerId.equals(req.user._id)) throw new ForbiddenError('You are not authorized to update this gig');
  const fields = gigFields(req.body);
  if (!Object.keys(fields).length) throw new BadRequestError('No changes provided');
  const updated = await Gig.findOneAndUpdate(
    { _id: id, ownerId: req.user._id, status: 'open' },
    { $set: fields, $inc: { revision: 1 } },
    { returnDocument: 'after', runValidators: true }
  ).populate('ownerId', publicOwner);
  if (!updated) throw new ConflictError('This gig is no longer open');
  successResponse(res, 200, updated, 'Gig updated successfully');
});

export const deleteGig = asyncHandler(async (req, res) => {
  const { id } = req.params;
  await withTransaction(async session => {
    const gig = await Gig.findById(id).session(session);
    if (!gig) throw new NotFoundError('Gig not found');
    if (!gig.ownerId.equals(req.user._id)) throw new ForbiddenError('You are not authorized to cancel this gig');
    const updated = await Gig.findOneAndUpdate(
      { _id: id, ownerId: req.user._id, status: 'open' },
      { $set: { status: 'cancelled' }, $inc: { revision: 1 } },
      { session, returnDocument: 'after' }
    );
    if (!updated) throw new ConflictError('Only open gigs can be cancelled');
    // Retain history (including withdrawn proposals) rather than orphaning bids.
    await Bid.updateMany({ gigId: id, status: 'pending' }, { $set: { status: 'rejected' } }, { session });
  });
  successResponse(res, 200, null, 'Gig cancelled successfully');
});
