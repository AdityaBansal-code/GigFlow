import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a name'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please provide an email'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    // Missing on legacy records: earlier request middleware trimmed passwords.
    // New registrations explicitly select exact byte semantics.
    passwordMode: {
      type: String,
      enum: ['exact'],
      select: false,
    },
    // Profile fields (optional, for freelancer/client profiles)
    bio: {
      type: String,
      default: '',
      maxlength: [500, 'Bio cannot exceed 500 characters'],
      trim: true,
    },
    skills: {
      type: [String],
      default: [],
      trim: true,
    },
    profilePhoto: {
      type: String, // URL to image
      default: null,
    },
    portfolio: {
      type: String, // URL to portfolio website
      default: null,
    },
    avgRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  if (typeof candidatePassword !== 'string') return false;
  if (this.passwordMode === 'exact') {
    // bcrypt ignores bytes past 72. Reject them for exact-mode accounts.
    if (Buffer.byteLength(candidatePassword, 'utf8') > 72) return false;
    return bcrypt.compare(candidatePassword, this.password);
  }
  // Preserve the old middleware's trimming semantics ONLY for pre-existing users.
  // No fallback on new exact-mode accounts; no password/hash migration or writes.
  return bcrypt.compare(candidatePassword.trim(), this.password);
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.passwordMode;
  return obj;
};

const User = mongoose.model('User', userSchema);

export default User;
