import mongoose from 'mongoose';

const gigSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
  description: { type: String, required: true, minlength: 10, maxlength: 3000 },
  budget: { type: Number, required: true, min: 1, max: 1000000 },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['open', 'assigned', 'cancelled'], default: 'open' },
  category: { type: String, enum: ['Web Dev', 'Design', 'Writing', 'Marketing', 'Data', 'Other'], default: 'Other' },
  deadline: { type: Date, default: null },
  difficulty: { type: String, enum: ['Basic', 'Intermediate', 'Advanced'], default: 'Intermediate' },
  // All mutations that introduce work or change the gig lifecycle write this
  // document; revision makes a bid insertion a real conflicting write.
  revision: { type: Number, default: 0, select: false },
}, { timestamps: true });

gigSchema.index({ status: 1 });
gigSchema.index({ title: 'text' });
gigSchema.index({ category: 1, status: 1 });
gigSchema.index({ difficulty: 1 });
gigSchema.index({ status: 1, createdAt: -1, _id: -1 });
gigSchema.index({ ownerId: 1, createdAt: -1 });
gigSchema.virtual('isOpen').get(function () { return this.status === 'open'; });
export default mongoose.model('Gig', gigSchema);
