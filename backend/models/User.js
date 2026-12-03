import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const { ObjectId } = mongoose.Schema.Types;

// creators from YouTube that the user subscribed to
const ytSubSchema = new mongoose.Schema({ key: String, name: String }, { _id: false });

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, enum: ['viewer', 'creator', 'admin'], default: 'viewer' },
    refreshToken: { type: String },
    watchLater: [{ type: ObjectId, ref: 'Video' }],
    subscriptions: [{ type: ObjectId, ref: 'Channel' }],
    ytSubscriptions: [ytSubSchema],
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

export default mongoose.model('User', userSchema);